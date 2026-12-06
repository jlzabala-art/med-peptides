/**
 * functions/src/scheduled/algoliaMasterReconcile.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Nightly Zero-Drift Master Reconciliation Cron (03:00 AM Asia/Dubai).
 *
 * Reconciles ALL canonical Algolia indices atomically from Firestore using
 * `replaceAllObjects` (zero search downtime, automatically removes orphans
 * and deleted records), and persists a health report to `_meta/algolia_sync_health`.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onSchedule } = require('firebase-functions/v2/scheduler');
const { getFirestore } = require('firebase-admin/firestore');
const {
  CANONICAL_INDICES,
  getAlgoliaAdminClient,
  serializeProduct,
  serializeProtocol,
  serializePrescription,
  serializePatient,
  serializeUser,
  serializeOrder,
  serializeSupplier,
  serializeClinic,
  serializePhysician,
  serializeRfq,
  serializeLead,
  serializeClinicalStudy,
} = require('../lib/algoliaSerializers');

async function asyncPool(limit, items, iteratorFn) {
  const ret = [];
  const executing = [];
  for (const item of items) {
    const p = Promise.resolve().then(() => iteratorFn(item));
    ret.push(p);
    if (limit <= items.length) {
      const e = p.then(() => executing.splice(executing.indexOf(e), 1));
      executing.push(e);
      if (executing.length >= limit) {
        await Promise.race(executing);
      }
    }
  }
  return Promise.all(ret);
}

async function replaceIndexSafely(client, indexName, objects) {
  if (!Array.isArray(objects)) return { indexName, count: 0, status: 'skipped' };
  if (objects.length === 0) {
    // Keep empty index cleanly cleared without throwing
    try {
      await client.clearObjects({ indexName });
    } catch {
      // Index may not exist yet — safe to ignore
    }
    return { indexName, count: 0, status: 'cleared' };
  }
  await client.replaceAllObjects({ indexName, objects });
  return { indexName, count: objects.length, status: 'synced' };
}

/**
 * Core reconciliation routine (reusable by both scheduled cron & CLI/API trigger)
 */
async function runMasterAlgoliaReconciliation(db, client, { onlyIndices = null } = {}) {
  const startedAt = Date.now();
  const shouldRun = (idx) => !onlyIndices || onlyIndices.includes(idx);
  const summary = {};

  // 1. Products (with variants subcollection)
  if (shouldRun(CANONICAL_INDICES.products)) {
    const prodSnap = await db.collection('products').get();
    const productRecords = [];
    await asyncPool(20, prodSnap.docs, async (doc) => {
      const data = doc.data();
      if (data.deleted === true || data.isDeleted === true) return;
      let subVariants = [];
      try {
        const vSnap = await doc.ref.collection('variants').get();
        subVariants = vSnap.docs.map((v) => ({ id: v.id, ...v.data() }));
      } catch {
        subVariants = [];
      }
      productRecords.push(serializeProduct(doc.id, data, subVariants));
    });
    summary[CANONICAL_INDICES.products] = await replaceIndexSafely(client, CANONICAL_INDICES.products, productRecords);
  }

  // 2. Protocols
  if (shouldRun(CANONICAL_INDICES.protocols)) {
    const protoSnap = await db.collection('protocols').get();
    const protoRecords = protoSnap.docs
      .filter((d) => !d.data().deleted && !d.data().isDeleted)
      .map((d) => serializeProtocol(d.id, d.data()));
    summary[CANONICAL_INDICES.protocols] = await replaceIndexSafely(client, CANONICAL_INDICES.protocols, protoRecords);
  }

  // 3. Prescriptions (also reused to enrich patients)
  let allPrescriptions = null;
  if (shouldRun(CANONICAL_INDICES.prescriptions) || shouldRun(CANONICAL_INDICES.patients)) {
    const rxSnap = await db.collection('prescriptions').get();
    allPrescriptions = rxSnap.docs.filter((d) => !d.data().deleted && !d.data().isDeleted);

    if (shouldRun(CANONICAL_INDICES.prescriptions)) {
      const rxRecords = allPrescriptions.map((d) => serializePrescription(d.id, d.data()));
      summary[CANONICAL_INDICES.prescriptions] = await replaceIndexSafely(client, CANONICAL_INDICES.prescriptions, rxRecords);
    }
  }

  // 4. Users + Physicians + Patients
  let allUsersDocs = null;
  if (
    shouldRun(CANONICAL_INDICES.users)
    || shouldRun(CANONICAL_INDICES.physicians)
    || shouldRun(CANONICAL_INDICES.patients)
  ) {
    const usersSnap = await db.collection('users').get();
    allUsersDocs = usersSnap.docs.filter((d) => !d.data().deleted && !d.data().isDeleted);

    if (shouldRun(CANONICAL_INDICES.users)) {
      const userRecords = allUsersDocs.map((d) => serializeUser(d.id, d.data()));
      summary[CANONICAL_INDICES.users] = await replaceIndexSafely(client, CANONICAL_INDICES.users, userRecords);
    }

    if (shouldRun(CANONICAL_INDICES.physicians)) {
      const physicianMap = new Map();
      allUsersDocs.forEach((d) => {
        const data = d.data();
        const role = String(data.role || '').toLowerCase();
        const roles = Array.isArray(data.roles) ? data.roles.map((r) => String(r).toLowerCase()) : [role];
        if (role === 'doctor' || role === 'physician' || roles.includes('doctor')) {
          physicianMap.set(d.id, serializePhysician(d.id, data));
        }
      });
      try {
        const physSnap = await db.collection('physicians').get();
        physSnap.docs.forEach((d) => {
          const data = d.data();
          if (!data.deleted) physicianMap.set(d.id, serializePhysician(d.id, data));
        });
      } catch { /* collection may not exist */ }
      summary[CANONICAL_INDICES.physicians] = await replaceIndexSafely(
        client,
        CANONICAL_INDICES.physicians,
        Array.from(physicianMap.values())
      );
    }

    if (shouldRun(CANONICAL_INDICES.patients)) {
      const doctorMap = new Map();
      const patientMap = new Map();

      allUsersDocs.forEach((d) => {
        const data = d.data();
        const role = String(data.role || '').toLowerCase();
        if (role === 'doctor' || role === 'physician') {
          doctorMap.set(d.id, {
            name: data.name || data.displayName || 'Doctor',
            clinicName: data.clinicName || data.clinic || '',
            clinicId: data.clinicId || '',
          });
        } else if (role === 'patient') {
          patientMap.set(d.id, { id: d.id, ...data });
        }
      });

      const patientsSnap = await db.collection('patients').get();
      patientsSnap.docs.forEach((d) => {
        const data = d.data();
        if (data.deleted || data.isDeleted) return;
        const existing = patientMap.get(d.id) || {};
        patientMap.set(d.id, { ...existing, ...data, id: d.id });
      });

      const rxByPatient = new Map();
      const rxByName = new Map();
      (allPrescriptions || []).forEach((d) => {
        const rx = d.data();
        if (rx.patientId) {
          if (!rxByPatient.has(rx.patientId)) rxByPatient.set(rx.patientId, []);
          rxByPatient.get(rx.patientId).push(rx);
        }
        const cleanName = String(rx.patientName || rx.patient?.name || '').trim().toLowerCase();
        if (cleanName) {
          if (!rxByName.has(cleanName)) rxByName.set(cleanName, []);
          rxByName.get(cleanName).push(rx);
        }
      });

      const patientRecords = [];
      for (const [id, p] of patientMap.entries()) {
        const cleanName = String(p.name || p.fullName || `${p.firstName || ''} ${p.lastName || ''}`).trim().toLowerCase();
        const rxList = rxByPatient.get(id) || rxByName.get(cleanName) || [];
        const doctorIds = [];
        const doctorNames = [];
        const categories = [];
        rxList.forEach((rx) => {
          if (rx.doctorId) doctorIds.push(rx.doctorId);
          if (rx.doctorName) doctorNames.push(rx.doctorName);
          if (Array.isArray(rx.items)) {
            rx.items.forEach((it) => { if (it.category) categories.push(it.category); });
          }
        });
        const primaryDoc = doctorMap.get(p.physicianId || p.doctorId || doctorIds[0] || '');
        patientRecords.push(serializePatient(id, p, {
          doctorIds,
          doctorNames,
          categories,
          prescriptionCount: rxList.length || Number(p.prescriptionCount || 0),
          doctorName: rxList[0]?.doctorName || primaryDoc?.name || '',
          clinicName: rxList[0]?.clinicName || rxList[0]?.clinic || primaryDoc?.clinicName || '',
          clinicId: rxList[0]?.clinicId || primaryDoc?.clinicId || '',
        }));
      }
      summary[CANONICAL_INDICES.patients] = await replaceIndexSafely(client, CANONICAL_INDICES.patients, patientRecords);
    }
  }

  // 5. Orders
  if (shouldRun(CANONICAL_INDICES.orders)) {
    const snap = await db.collection('orders').get();
    const records = snap.docs
      .filter((d) => !d.data().deleted && !d.data().isDeleted)
      .map((d) => serializeOrder(d.id, d.data()));
    summary[CANONICAL_INDICES.orders] = await replaceIndexSafely(client, CANONICAL_INDICES.orders, records);
  }

  // 6. Suppliers -> atlas_suppliers
  if (shouldRun(CANONICAL_INDICES.suppliers)) {
    const snap = await db.collection('suppliers').get();
    const records = snap.docs
      .filter((d) => !d.data().deleted && !d.data().isDeleted)
      .map((d) => serializeSupplier(d.id, d.data()));
    summary[CANONICAL_INDICES.suppliers] = await replaceIndexSafely(client, CANONICAL_INDICES.suppliers, records);
  }

  // 7. Clinics -> atlas_clinics
  if (shouldRun(CANONICAL_INDICES.clinics)) {
    const snap = await db.collection('clinics').get();
    const records = snap.docs
      .filter((d) => !d.data().deleted && !d.data().isDeleted)
      .map((d) => serializeClinic(d.id, d.data()));
    summary[CANONICAL_INDICES.clinics] = await replaceIndexSafely(client, CANONICAL_INDICES.clinics, records);
  }

  // 8. RFQs / Quotations -> atlas_rfqs
  if (shouldRun(CANONICAL_INDICES.rfqs)) {
    const [qSnap, sqSnap] = await Promise.all([
      db.collection('quotations').get().catch(() => ({ docs: [] })),
      db.collection('supplier_quotations').get().catch(() => ({ docs: [] })),
    ]);
    const records = [
      ...qSnap.docs.filter((d) => !d.data().deleted).map((d) => serializeRfq(d.id, d.data(), 'quotations')),
      ...sqSnap.docs.filter((d) => !d.data().deleted).map((d) => serializeRfq(`sq_${d.id}`, d.data(), 'supplier_quotations')),
    ];
    summary[CANONICAL_INDICES.rfqs] = await replaceIndexSafely(client, CANONICAL_INDICES.rfqs, records);
  }

  // 9. Leads / Inquiries -> atlas_leads
  if (shouldRun(CANONICAL_INDICES.leads)) {
    const [instSnap, inqSnap] = await Promise.all([
      db.collection('institutional_inquiries').get().catch(() => ({ docs: [] })),
      db.collection('inquiries').get().catch(() => ({ docs: [] })),
    ]);
    const records = [
      ...instSnap.docs.filter((d) => !d.data().deleted).map((d) => serializeLead(d.id, d.data(), 'institutional_inquiries')),
      ...inqSnap.docs.filter((d) => !d.data().deleted).map((d) => serializeLead(`inq_${d.id}`, d.data(), 'inquiries')),
    ];
    summary[CANONICAL_INDICES.leads] = await replaceIndexSafely(client, CANONICAL_INDICES.leads, records);
  }

  // 10. Clinical Studies (PubMed Cache) -> clinical_studies
  if (shouldRun(CANONICAL_INDICES.studies)) {
    const pubSnap = await db.collection('pubmed_cache').get().catch(() => ({ docs: [] }));
    const records = [];
    pubSnap.docs.forEach((d) => {
      const data = d.data();
      if (Array.isArray(data.articles)) {
        data.articles.slice(0, 15).forEach((art, idx) => {
          records.push(serializeClinicalStudy(art.pmid || `${d.id}_${idx}`, {
            ...art,
            peptide: data.query || data.peptide || d.id,
            updatedAt: data.updatedAt || data.cachedAt,
          }));
        });
      } else if (data.title) {
        records.push(serializeClinicalStudy(d.id, data));
      }
    });
    summary[CANONICAL_INDICES.studies] = await replaceIndexSafely(client, CANONICAL_INDICES.studies, records);
  }

  // 11. Public Web Content, Clinical Guides & Full Monograph Knowledge -> atlas_web_content
  if (shouldRun(CANONICAL_INDICES.webContent)) {
    const webRecords = await buildPublicWebContentRecords(db);
    summary[CANONICAL_INDICES.webContent] = await replaceIndexSafely(client, CANONICAL_INDICES.webContent, webRecords);
  }

  const durationMs = Date.now() - startedAt;
  const totalRecords = Object.values(summary).reduce((acc, s) => acc + (s?.count || 0), 0);

  // Persist sync health report to _meta/algolia_sync_health
  try {
    await db.collection('_meta').doc('algolia_sync_health').set({
      lastRunAt: new Date(),
      lastRunIso: new Date().toISOString(),
      status: 'healthy',
      durationMs,
      totalRecords,
      indices: summary,
    }, { merge: true });
  } catch (metaErr) {
    console.warn('[algoliaMasterReconcile] Could not write _meta/algolia_sync_health:', metaErr.message);
  }

  return { durationMs, totalRecords, indices: summary };
}

async function buildPublicWebContentRecords(db) {
  const BASE_URL = 'https://www.atlashealth-services.com';
  const records = [];
  const seenIds = new Set();

  const slugify = (s = '') =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70);

  const stripHtml = (html = '') =>
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();

  // A. Ingest authoritative /api/llms-full markdown sections
  try {
    const kbRes = await fetch(`${BASE_URL}/api/llms-full`, { signal: AbortSignal.timeout(10000) });
    if (kbRes.ok) {
      const md = await kbRes.text();
      const sections = md.split(/\n(?=##\s+)/);
      sections.forEach((rawSec, idx) => {
        const lines = rawSec.trim().split('\n');
        const heading = (lines[0] || '').replace(/^#+\s*/, '').trim();
        const body = lines.slice(1).join('\n').trim();
        if (!heading || body.length < 40) return;
        const oid = `web-kb-${slugify(heading) || idx}`;
        if (seenIds.has(oid)) return;
        seenIds.add(oid);
        records.push({
          objectID: oid,
          type: 'knowledge_guide',
          section: heading.slice(0, 120),
          title: heading.slice(0, 160),
          url: '/api/llms-full',
          content: body.slice(0, 3500),
          headings: [heading.slice(0, 120)],
          updatedAt_ts: Date.now(),
        });
      });
    }
  } catch (err) {
    console.warn('[buildPublicWebContentRecords] llms-full fetch warning:', err.message);
  }

  // B. Crawl public editorial, guide, FAQ, regulatory & collection URLs from sitemap.xml
  const priorityPaths = [
    '/guides/peptide-reconstitution-dosing',
    '/guides/peptide-protocols-comparison',
    '/guides/hormone-pellets-implantation',
    '/what-are-peptides',
    '/regulatory',
    '/compounding',
    '/faq',
    '/about',
    '/calculator',
    '/protocol-finder',
  ];

  const urlsToCrawl = new Set(priorityPaths.map((p) => `${BASE_URL}${p}`));
  try {
    const smRes = await fetch(`${BASE_URL}/sitemap.xml`, { signal: AbortSignal.timeout(10000) });
    if (smRes.ok) {
      const xml = await smRes.text();
      const locMatches = [...xml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((m) => m[1].trim());
      locMatches.forEach((loc) => {
        if (
          urlsToCrawl.size < 45 &&
          /^https:\/\/www\.atlashealth-services\.com\/(guides|blog|faq|collection|what-are-peptides|regulatory|compounding|about|tools|pricing\/)/.test(loc)
        ) {
          urlsToCrawl.add(loc);
        }
      });
    }
  } catch { /* non-fatal */ }

  await asyncPool(6, Array.from(urlsToCrawl), async (url) => {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'AtlasHealthIndexer/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('text/html')) return;
      const html = await res.text();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
      const hMatches = [...html.matchAll(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi)]
        .map((m) => stripHtml(m[1]))
        .filter((h) => h.length > 2 && h.length < 140)
        .slice(0, 8);

      const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
      const text = stripHtml(mainMatch ? mainMatch[1] : html).slice(0, 3200);
      if (text.length < 100) return;

      const pathname = url.replace(BASE_URL, '') || '/';
      const oid = `web-page-${slugify(pathname) || 'home'}`;
      if (seenIds.has(oid)) return;
      seenIds.add(oid);

      const section = pathname.split('/').filter(Boolean)[0] || 'general';
      records.push({
        objectID: oid,
        type: 'web_page',
        section,
        title: stripHtml(titleMatch?.[1] || hMatches[0] || pathname).slice(0, 160),
        description: stripHtml(descMatch?.[1] || '').slice(0, 300),
        url: pathname,
        headings: hMatches,
        content: text,
        updatedAt_ts: Date.now(),
      });
    } catch { /* skip slow/unreachable page */ }
  });

  // C. Index rich clinical monograph knowledge directly from published Firestore products
  try {
    const prodSnap = await db.collection('products').limit(600).get();
    prodSnap.docs.forEach((d) => {
      const p = d.data();
      const status = String(p.status || 'published').toLowerCase();
      if (p.deleted || p.isDeleted || ['draft', 'archived', 'hidden', 'inactive'].includes(status)) return;

      const clinicalParts = [
        p.clinicalOverview,
        p.mechanismOfAction || p.mechanism,
        p.dosingProtocol || p.dosageProtocol || p.dosing,
        p.reconstitution || p.reconstitutionGuide,
        p.storage || p.storageConditions,
        p.benefits && Array.isArray(p.benefits) ? p.benefits.join('. ') : p.benefits,
        p.description,
      ]
        .filter((x) => typeof x === 'string' && x.trim().length > 15)
        .join(' · ');

      if (clinicalParts.length < 80) return;
      const slug = p.slug || slugify(p.canonicalName || p.name || d.id);
      const oid = `web-mono-${d.id}`;
      if (seenIds.has(oid)) return;
      seenIds.add(oid);

      records.push({
        objectID: oid,
        type: 'monograph',
        section: String(p.category || 'monograph'),
        title: String(p.canonicalName || p.name || slug).slice(0, 160),
        description: String(p.subtitle || '').slice(0, 260),
        url: `/p/${encodeURIComponent(slug)}`,
        headings: [p.canonicalName || p.name, p.category].filter(Boolean),
        content: clinicalParts.slice(0, 3200),
        updatedAt_ts: Date.now(),
      });
    });
  } catch (err) {
    console.warn('[buildPublicWebContentRecords] monograph extract warning:', err.message);
  }

  return records;
}

exports.nightlyAlgoliaMasterReconcile = onSchedule(
  {
    schedule: '0 3 * * *',
    timeZone: 'Asia/Dubai',
    region: 'europe-west1',
    timeoutSeconds: 540,
    memory: '1GiB',
  },
  async () => {
    console.log('[nightlyAlgoliaMasterReconcile] Starting full Zero-Drift reconciliation...');
    const client = getAlgoliaAdminClient();
    if (!client) {
      console.error('[nightlyAlgoliaMasterReconcile] Aborted: missing ALGOLIA_ADMIN_KEY.');
      return;
    }
    const db = getFirestore();
    const result = await runMasterAlgoliaReconciliation(db, client);
    console.log(`✅ [nightlyAlgoliaMasterReconcile] Completed in ${result.durationMs}ms · ${result.totalRecords} total records reconciled.`);
  }
);

exports.runMasterAlgoliaReconciliation = runMasterAlgoliaReconciliation;
