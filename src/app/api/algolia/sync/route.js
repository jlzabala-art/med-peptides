import { NextResponse } from 'next/server';
import { algoliasearch } from 'algoliasearch';
import { deriveCanonicalIdentity } from '@/utils/canonicalProductRegistry';
import { getFdaPeptideStatus } from '@/data/fdaPeptidesRegistry';
import { getServerSessionUser, isAdminServerSession } from '@/lib/serverAdminAuth';

const APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
const ADMIN_KEY = process.env.ALGOLIA_ADMIN_KEY;

const INDEX_ALIASES = {
  suppliers: 'atlas_suppliers',
  patients: 'atlas_patients',
  users: 'atlas_users',
  clinics: 'atlas_clinics',
  physicians: 'atlas_physicians',
  rfqs: 'atlas_rfqs',
  leads: 'atlas_leads',
};

const ALLOWED_INDICES = new Set([
  'products',
  'protocols',
  'prescriptions',
  'atlas_patients',
  'atlas_users',
  'orders',
  'atlas_suppliers',
  'atlas_clinics',
  'atlas_physicians',
  'atlas_rfqs',
  'atlas_leads',
  'clinical_studies',
]);

function getTimestamp(val) {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (val.toDate && typeof val.toDate === 'function') return val.toDate().getTime();
  if (val._seconds) return val._seconds * 1000;
  if (val instanceof Date) return val.getTime();
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function slugifyKey(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * POST /api/algolia/sync
 * ─────────────────────────────────────────────────────────────────────────────
 * Authenticated incremental synchronization endpoint from Firestore to Algolia.
 * Enforces strict server-side authentication & canonical allow-list schemas
 * (never leaking financial costs/margins and never stripping `isActive`/`slug`).
 */
export async function POST(request) {
  if (!ADMIN_KEY) {
    return NextResponse.json(
      { error: 'ALGOLIA_ADMIN_KEY is not configured on server' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const { action = 'upsert', indexName: rawIndexName, record, objectID } = body;

    if (!rawIndexName) {
      return NextResponse.json({ error: 'Missing indexName' }, { status: 400 });
    }

    const indexName = INDEX_ALIASES[rawIndexName] || rawIndexName;
    if (!ALLOWED_INDICES.has(indexName)) {
      return NextResponse.json({ error: `Unsupported indexName: ${rawIndexName}` }, { status: 400 });
    }

    // ── Auth Guard ────────────────────────────────────────────────────────────
    const isAdmin = await isAdminServerSession();
    if (!isAdmin) {
      // Allow authenticated clinical staff (doctor / clinic / pharmacist) to upsert prescriptions or patients only
      const user = await getServerSessionUser();
      const role = String(user?.role || '').toLowerCase();
      const canClinicalUpsert =
        Boolean(user) &&
        action === 'upsert' &&
        (indexName === 'prescriptions' || indexName === 'atlas_patients') &&
        ['doctor', 'physician', 'clinic', 'pharmacist', 'staff'].includes(role);

      if (!canClinicalUpsert) {
        return NextResponse.json({ error: 'Unauthorized: admin or clinical session required' }, { status: 403 });
      }
    }

    const client = algoliasearch(APP_ID, ADMIN_KEY);

    if (action === 'delete') {
      const targetId = objectID || record?.objectID || record?.id;
      if (!targetId) {
        return NextResponse.json({ error: 'Missing objectID for deletion' }, { status: 400 });
      }

      await client.deleteObject({
        indexName,
        objectID: String(targetId),
      });

      return NextResponse.json({ success: true, action: 'delete', indexName, objectID: targetId });
    }

    // Upsert
    if (!record || (!record.objectID && !record.id)) {
      return NextResponse.json({ error: 'Missing record or valid ID' }, { status: 400 });
    }

    const targetId = String(record.objectID || record.id);
    let formattedRecord = { objectID: targetId, id: targetId };

    if (indexName === 'products') {
      const allGoals = [
        ...(record.goals || []),
        ...(record.canonicalGoals || []),
        ...(record.tags || []),
        record.category,
      ]
        .filter(Boolean)
        .map((g) => String(g).toLowerCase().replace(/_/g, '-'));

      const canonicalIdentity = deriveCanonicalIdentity(record);
      const variantsList = Array.isArray(record.variants) ? record.variants : [];
      const fdaStatus = getFdaPeptideStatus(record.name || record.title || record.canonicalName || '');

      const dosages = new Set();
      const formats = new Set();
      const prices = [];
      let variantStock = 0;
      let hasCoa = Boolean(record.hasCoa || record.coaUrl);
      let hasGmp = Boolean(record.hasGmp);

      variantsList.forEach((v) => {
        if (!v || v.isArchived || v.status === 'archived') return;
        if (v.dosage || v.dose || v.strength) dosages.add(String(v.dosage || v.dose || v.strength).trim());
        if (v.format || v.presentation || v.form) formats.add(String(v.format || v.presentation || v.form).trim());
        const p = Number(v.priceUSD || v.price || v.pricePatient || 0);
        if (p > 0) prices.push(p);
        const s = Number(v.stock ?? v.inventory ?? 0);
        if (s > 0) variantStock += s;
        if (v.hasCoa || v.coaUrl) hasCoa = true;
        if (v.hasGmp) hasGmp = true;
      });

      const resolvedName = record.name || record.title || canonicalIdentity.canonicalName || '';
      const resolvedCanonicalName = record.canonicalName || canonicalIdentity.canonicalName || resolvedName;
      const resolvedSlug = record.slug || canonicalIdentity.canonicalKey || slugifyKey(resolvedCanonicalName || targetId);
      const rawStatus = String(record.status || (record.isActive === false ? 'hidden' : 'published')).toLowerCase().trim();
      const isPublished = record.isPublished !== undefined
        ? Boolean(record.isPublished)
        : !['draft', 'archived', 'hidden', 'inactive', 'deleted'].includes(rawStatus);
      const isActive = record.isActive !== undefined
        ? Boolean(record.isActive)
        : !['archived', 'inactive', 'deleted', 'hidden'].includes(rawStatus);

      const stock = variantStock > 0 ? variantStock : Number(record.stock ?? record.inventory ?? 0);
      const minPrice = prices.length > 0 ? Math.min(...prices) : Number(record.price || record.priceUSD || 0);
      const maxPrice = prices.length > 0 ? Math.max(...prices) : minPrice;
      const primaryImage = record.image || record.imageUrl || record.thumbnail || (Array.isArray(record.images) ? record.images[0] : '') || '';

      formattedRecord = {
        objectID: targetId,
        id: targetId,
        slug: resolvedSlug,
        name: resolvedName,
        title: resolvedName,
        canonicalKey: record.canonicalKey || canonicalIdentity.canonicalKey,
        canonicalName: resolvedCanonicalName,
        subtitle: record.subtitle ? String(record.subtitle).substring(0, 220) : '',
        image: typeof primaryImage === 'string' ? primaryImage : '',
        category: record.category || '',
        categoryId: record.categoryId || slugifyKey(record.category || ''),
        description: record.description ? String(record.description).substring(0, 600) : '',
        goals: record.goals || [],
        canonicalGoals: record.canonicalGoals || [],
        tags: record.tags || [],
        searchableGoals: [...new Set(allGoals)],
        brand: record.brand || record.manufacturer || '',
        vendor: record.vendor || '',
        supplier: record.supplier || record.supplierName || '',
        supplierName: record.supplierName || record.supplier || '',
        dosages: Array.from(dosages).slice(0, 15),
        formats: Array.from(formats).slice(0, 10),
        stock,
        inStock: stock > 0 || rawStatus === 'published',
        price: minPrice,
        priceMin: minPrice,
        priceMax: maxPrice,
        variantsCount: Number(record.variantsCount ?? variantsList.length ?? 1),
        hasCoa,
        hasGmp,
        productType: record.productType || record.type || 'peptide',
        sku: record.sku || '',
        status: rawStatus,
        isActive,
        isPublished,
        isFeatured: Boolean(record.isFeatured || record.featured),
        protocolCount: Number(record.protocolCount || 0),
        prescriptionCount: Number(record.prescriptionCount || record.usageCount || 0),
        fdaStatus: fdaStatus.status,
        fdaStatusLabel: fdaStatus.badgeLabel,
        isFda503aRecommended: Boolean(fdaStatus.is503aRecommended),
        isFdaApproved: Boolean(fdaStatus.isFdaApproved),
        fdaCategory: fdaStatus.category || '',
        updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt),
      };
    } else if (indexName === 'prescriptions') {
      const rawLines = Array.isArray(record.items) && record.items.length > 0
        ? record.items
        : (Array.isArray(record.prescriptionLines) ? record.prescriptionLines : []);
      const productNames = rawLines.map((i) => i.name || i.productName || i.title || i.activeIngredient).filter(Boolean);
      const slimItems = rawLines.slice(0, 30).map((i) => ({
        name: String(i.name || i.productName || i.title || '').substring(0, 80),
        dosage: String(i.dosage || i.dose || '').substring(0, 40),
        quantity: Number(i.quantity || 1),
        partTitle: i.partTitle ? String(i.partTitle).substring(0, 60) : undefined,
        activeIngredient: i.activeIngredient ? String(i.activeIngredient).substring(0, 100) : undefined,
        formulationIndex: i.formulationIndex != null ? Number(i.formulationIndex) : undefined,
        isVehicleOrBase: i.isVehicleOrBase != null ? Boolean(i.isVehicleOrBase) : undefined,
        formulationBlock: i.formulationBlock ? String(i.formulationBlock).substring(0, 60) : undefined,
      }));
      const rawParts = Array.isArray(record.parts) ? record.parts : [];
      const slimParts = rawParts.slice(0, 10).map((p) => ({
        partTitle: p.partTitle ? String(p.partTitle).substring(0, 60) : undefined,
        phaseNumber: p.phaseNumber != null ? Number(p.phaseNumber) : undefined,
        volume: p.volume ? String(p.volume).substring(0, 30) : undefined,
        dosageForm: p.dosageForm ? String(p.dosageForm).substring(0, 60) : undefined,
        routeTag: p.routeTag ? String(p.routeTag).substring(0, 40) : undefined,
      }));

      const rawDate = record.date || record.dateIssued;
      let formattedDate = record.dateFormatted || '';
      if (!formattedDate) {
        if (rawDate && typeof rawDate === 'string') {
          const dmy = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
          if (dmy) {
            const dt = new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
            formattedDate = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          } else {
            const dt = new Date(rawDate);
            if (!Number.isNaN(dt.getTime())) formattedDate = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          }
        }
        if (!formattedDate && record.createdAt) {
          const ts = getTimestamp(record.createdAt);
          formattedDate = new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
      }

      formattedRecord = {
        objectID: targetId,
        id: targetId,
        code: record.code || record.prescriptionCode || `RX-${targetId.slice(0, 6).toUpperCase()}`,
        prescriptionCode: record.prescriptionCode || record.code || `RX-${targetId.slice(0, 6).toUpperCase()}`,
        patientName: record.patientName || record.patient?.name || '',
        patientId: record.patientId || record.patient?.id || '',
        doctorName: record.doctorName || record.doctor?.name || '',
        doctorId: record.doctorId || record.doctor?.id || '',
        clinicName: record.clinicName || record.clinic?.name || (typeof record.clinic === 'string' ? record.clinic : ''),
        status: (record.status || 'pending').toLowerCase(),
        date: record.date || rawDate || formattedDate,
        dateIssued: record.dateIssued || rawDate || '',
        dateFormatted: formattedDate,
        rxGroupId: record.rxGroupId || record.sessionId || '',
        sessionId: record.sessionId || record.rxGroupId || '',
        partNumber: record.partNumber || null,
        totalParts: record.totalParts || null,
        items: slimItems,
        parts: slimParts.length > 0 ? slimParts : undefined,
        searchableItems: productNames.slice(0, 30),
        itemCount: rawLines.length,
        total: Number(record.total || record.amount || 0),
        source: record.source || 'portal',
        createdAt_ts: getTimestamp(record.createdAt || record.dateIssued),
        updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt),
      };
    } else if (indexName === 'atlas_patients') {
      const doctorIds = new Set(record.doctorIds || []);
      if (record.physicianId) doctorIds.add(record.physicianId);
      if (record.doctorId) doctorIds.add(record.doctorId);

      const resolvedName = (record.name || `${record.firstName || ''} ${record.lastName || ''}`).trim() || 'Patient';
      formattedRecord = {
        objectID: targetId,
        id: targetId,
        name: resolvedName,
        fullName: resolvedName,
        email: record.email || '',
        phone: record.phone || record.phoneNumber || '',
        status: (record.status || 'active').toLowerCase(),
        country: record.country || 'AE',
        physicianId: record.physicianId || record.doctorId || Array.from(doctorIds)[0] || '',
        doctorId: record.physicianId || record.doctorId || Array.from(doctorIds)[0] || '',
        doctorIds: Array.from(doctorIds),
        clinicIds: record.clinicIds || (record.clinicId ? [record.clinicId] : []),
        prescribedProductCategories: record.prescribedProductCategories || [],
        prescribingDoctorNames: record.prescribingDoctorNames || [],
        createdAt_ts: getTimestamp(record.createdAt),
        lastActivityDate: getTimestamp(record.lastActivityDate || record.updatedAt || record.createdAt),
      };
    } else if (indexName === 'atlas_users') {
      const role = record.role || (Array.isArray(record.roles) && record.roles[0]) || 'user';
      const isApproved = record.approved === true || (record.approved !== false && (record.status === 'active' || record.professionalStatus === 'approved'));
      const resolvedChannel = record.pricingChannel || record.priceTier || record.pricingTier || (role === 'wholesaler' || role === 'wholeseller' ? 'wholesale' : role === 'doctor' || role === 'clinic' ? 'clinic' : 'retail');
      formattedRecord = {
        objectID: targetId,
        id: targetId,
        name: (record.name || record.fullName || record.displayName || `${record.firstName || ''} ${record.lastName || ''}`).trim() || 'User',
        displayName: record.displayName || record.fullName || record.name || '',
        email: record.email || '',
        phone: record.phone || record.mobile || record.phoneNumber || '',
        role,
        roles: Array.isArray(record.roles) && record.roles.length > 0 ? record.roles : [role],
        status: (record.status || (isApproved ? 'active' : 'pending')).toLowerCase(),
        approved: isApproved,
        companyName: record.companyName || record.institution || '',
        institution: record.institution || record.companyName || '',
        country: record.country || record.shippingCountry || '',
        city: record.city || record.shippingCity || '',
        pricingChannel: resolvedChannel,
        priceTier: resolvedChannel,
        pricingTier: resolvedChannel,
        zohoContactId: record.zohoContactId || '',
        clinicId: record.clinicId || '',
        clinicIds: record.clinicIds || (record.clinicId ? [record.clinicId] : []),
        createdAt_ts: getTimestamp(record.createdAt || record.updatedAt),
      };
    } else if (indexName === 'protocols') {
      const items = Array.isArray(record.items) ? record.items : [];
      formattedRecord = {
        objectID: targetId,
        id: targetId,
        slug: record.slug || slugifyKey(record.title || record.name || targetId),
        title: record.title || record.name || '',
        name: record.title || record.name || '',
        subtitle: record.subtitle ? String(record.subtitle).substring(0, 220) : '',
        description: record.description ? String(record.description).substring(0, 600) : '',
        category: record.category || record.category_main || 'longevity',
        categoryId: record.categoryId || record.category || record.category_main || 'longevity',
        primary_goal: record.primary_goal || record.primaryGoal || '',
        goals: Array.isArray(record.goals) ? record.goals : [],
        tags: record.tags || [],
        evidence_level: record.evidence_level || record.evidenceLevel || 'clinical',
        itemNames: items.map((i) => i?.name || i?.productName).filter(Boolean).slice(0, 20),
        itemCount: items.length,
        status: (record.status || 'active').toLowerCase(),
        isCustomTemplate: Boolean(record.isCustomTemplate),
        isFeatured: Boolean(record.isFeatured),
        updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt),
      };
    } else if (indexName === 'atlas_suppliers') {
      formattedRecord = {
        objectID: targetId,
        id: targetId,
        name: record.name || record.companyName || '',
        companyName: record.companyName || record.name || '',
        displayName: record.displayName || record.name || record.companyName || '',
        country: record.country || record.originCountry || '',
        category: record.category || (Array.isArray(record.categories) && record.categories[0]) || '',
        status: (record.status || record.statusB2B || 'active').toLowerCase(),
        statusB2B: (record.statusB2B || record.status || 'active').toLowerCase(),
        email: record.email || '',
        website: record.website || '',
        productsSupplied: Number(record.productsSupplied || 0),
        variantsSupplied: Number(record.variantsSupplied || 0),
        updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt),
      };
    } else if (indexName === 'orders') {
      const items = Array.isArray(record.items) ? record.items : [];
      formattedRecord = {
        objectID: targetId,
        id: targetId,
        orderId: String(record.orderId || record.code || targetId),
        code: String(record.code || record.orderId || `ORD-${targetId.slice(0, 6).toUpperCase()}`),
        customerName: record.customerName || record.clientName || record.patientName || '',
        customerEmail: record.customerEmail || '',
        doctorId: record.doctorId || record.supervisingPhysicianId || '',
        status: String(record.status || 'processing').toLowerCase(),
        currency: String(record.currency || 'USD').toUpperCase(),
        total: Number(record.grandTotal || record.total || record.amount || 0),
        itemCount: items.length,
        itemNames: items.map((i) => i.productName || i.name).filter(Boolean).slice(0, 25),
        createdAt_ts: getTimestamp(record.createdAt),
        updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt),
      };
    } else {
      formattedRecord = { ...record, objectID: targetId, id: targetId, updatedAt_ts: getTimestamp(record.updatedAt || record.createdAt) };
    }

    await client.saveObjects({
      indexName,
      objects: [formattedRecord],
    });

    return NextResponse.json({
      success: true,
      action: 'upsert',
      indexName,
      objectID: targetId,
    });
  } catch (err) {
    console.error('[/api/algolia/sync] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
