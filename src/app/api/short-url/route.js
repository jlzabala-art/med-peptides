/**
 * src/app/api/short-url/route.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Generates individualized, secure, trackable short URLs for clinical datasheets.
 * Guarantees a UNIQUE URL for every share transaction (even for the same variant).
 * Binds recipient (wholeseller / doctor), variant parameters, and audit records.
 * Maps: /d/[code] -> /p/[slug]?format=...&dose=...
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

/**
 * Generates an 8-character unique cryptographic token.
 * Prefix reflects recipient type for instant identification (e.g. wh-3f9b2a1c).
 */
function generateUniqueCode(recipientType = 'wholesaler') {
  const t = String(recipientType).toLowerCase();
  const prefix = t.includes('whole')
    ? 'wh' 
    : t.includes('doc') || t.includes('clinic')
    ? 'dr' 
    : t.includes('patient') || t.includes('client')
    ? 'pt'
    : t.includes('gen') || t.includes('public')
    ? 'gen'
    : 'ds';
  const rand = crypto.randomBytes(4).toString('hex');
  return `${prefix}-${rand}`;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      targetUrl,
      slug,
      dose,
      format,
      supplier,
      batch,
      lang,
      recipient = {},
      variant = {},
      sharedBy = {},
      deliveryChannel = 'link',
      notes = '',
      productName = '',
    } = body || {};

    if (!targetUrl && !slug) {
      return NextResponse.json({ error: 'targetUrl or slug is required' }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

    // Build canonical target URL with clean query parameters
    let cleanTargetUrl = targetUrl;
    if (!cleanTargetUrl && slug) {
      const qParams = new URLSearchParams();
      if (format && format !== 'all') qParams.set('format', format);
      if (dose && dose !== 'all') qParams.set('dose', dose);
      if (supplier && supplier !== 'all') qParams.set('supplier', supplier);
      if (batch) qParams.set('batch', batch);
      if (lang && lang !== 'en') qParams.set('lang', lang);
      const qStr = qParams.toString();
      cleanTargetUrl = `${appUrl}/p/${encodeURIComponent(slug)}${qStr ? `?${qStr}` : ''}`;
    }

    // Resolve normalized language from explicit body param or targetUrl query
    let resolvedLang = String(lang || '').toLowerCase().startsWith('es') ? 'es' : '';
    if (!resolvedLang && cleanTargetUrl) {
      try {
        const parsedTarget = new URL(cleanTargetUrl, appUrl);
        if (String(parsedTarget.searchParams.get('lang') || '').toLowerCase().startsWith('es')) {
          resolvedLang = 'es';
        }
      } catch {
        if (/[?&]lang=es\b/i.test(cleanTargetUrl)) resolvedLang = 'es';
      }
    }
    if (!resolvedLang) resolvedLang = 'en';

    // Distinguish between Doctor Portals, Prescriptions, and Product Monographs
    const isDoctorTarget = cleanTargetUrl.includes('/dr/') || cleanTargetUrl.includes('/doctor/') || body.assetType === 'doctor_portal' || Boolean(body.doctorName);
    const isRxTarget = cleanTargetUrl.includes('/rx/') || body.assetType === 'prescription';
    const resolvedAssetType = isDoctorTarget ? 'doctor_portal' : isRxTarget ? 'prescription' : (body.assetType || 'variant_datasheet');

    // Determine recipient type
    const recipientType = isDoctorTarget ? 'doctor' : isRxTarget ? 'patient' : (recipient.type || 'wholesaler');
    const isPublicMonograph = !isDoctorTarget && !isRxTarget && !recipient?.id && !recipient?.email && 
      (recipientType === 'wholesaler' || recipientType === 'general' || recipientType === 'public');

    let code;
    if (isDoctorTarget && cleanTargetUrl) {
      const hash = crypto.createHash('sha256').update(cleanTargetUrl).digest('hex').slice(0, 8);
      code = `dr-${hash}`;
    } else if (isPublicMonograph && cleanTargetUrl) {
      const hash = crypto.createHash('sha256').update(cleanTargetUrl).digest('hex').slice(0, 8);
      code = `ms-${hash}`;
    } else {
      code = generateUniqueCode(recipientType);
    }

    const shortUrl = `${appUrl}/d/${code}`;
    const now = new Date().toISOString();

    const recipientData = {
      id: recipient.id || null,
      name: recipient.name || (isDoctorTarget ? (body.doctorName || 'Doctor') : recipientType === 'wholesaler' ? 'Wholesale Partner' : 'Healthcare Practitioner'),
      company: recipient.company || recipient.clinic || body.clinicName || '',
      email: recipient.email || '',
      phone: recipient.phone || '',
      type: recipientType,
    };

    const variantData = isDoctorTarget ? {
      productId: '',
      productName: body.doctorName ? `${body.doctorName} Practice Portal` : 'Doctor Portal',
      variantId: null,
      dose: '',
      format: '',
      supplier: '',
      batch: '',
    } : {
      productId: variant.productId || slug || '',
      productName: productName || variant.productName || slug || 'Peptide Compound',
      variantId: variant.id || variant.variantId || null,
      dose: dose || variant.dose || variant.dosage || '',
      format: format || variant.format || variant.presentation || '',
      supplier: supplier || variant.supplier || '',
      batch: batch || variant.batch || '',
    };

    const sharedByData = {
      uid: sharedBy.uid || null,
      name: sharedBy.name || 'Atlas Health Team',
      email: sharedBy.email || '',
      role: sharedBy.role || 'admin',
    };

    if (adminDb) {
      const docPayload = {
        code,
        shortUrl,
        targetUrl: cleanTargetUrl,
        assetType: resolvedAssetType,
        doctorName: body.doctorName || '',
        clinicName: body.clinicName || body.clinic || '',
        specialty: body.specialty || '',
        clinicLogo: body.clinicLogo || body.logoUrl || '',
        slug: slug || '',
        dose: dose || '',
        format: format || '',
        supplier: supplier || '',
        batch: batch || '',
        lang: resolvedLang,
        recipient: recipientData,
        variant: variantData,
        sharedBy: sharedByData,
        deliveryChannel,
        notes: notes || '',
        status: 'active', // 'active' | 'revoked'
        readStatus: 'unread', // 'unread' | 'read'
        hits: 0,
        viewCount: 0,
        firstViewedAt: null,
        lastViewedAt: null,
        views: [],
        createdAt: now,
      };

      // 1. Primary datasheet lookup record (preserve metrics if already exists)
      const existingSnap = await adminDb.collection('datasheet_short_links').doc(code).get().catch(() => null);
      if (existingSnap && existingSnap.exists) {
        await adminDb.collection('datasheet_short_links').doc(code).set({
          targetUrl: cleanTargetUrl,
          assetType: resolvedAssetType,
          doctorName: body.doctorName || '',
          clinicName: body.clinicName || body.clinic || '',
          specialty: body.specialty || '',
          clinicLogo: body.clinicLogo || body.logoUrl || '',
          slug: slug || '',
          dose: dose || '',
          format: format || '',
          supplier: supplier || '',
          batch: batch || '',
          variant: variantData,
          updatedAt: now
        }, { merge: true });
      } else {
        await adminDb.collection('datasheet_short_links').doc(code).set(docPayload);
      }

      // 2. Central cross-platform audit record (for CRM and User360Drawer tracking)
      try {
        const recordTitle = isDoctorTarget
          ? `${body.doctorName || 'Doctor'} · Clinical Practice Portal`
          : isRxTarget
          ? `Medical Prescription · Patient Treatment Dossier`
          : `${variantData.productName} ${variantData.dose} ${variantData.format} — Technical Datasheet`.trim();

        await adminDb.collection('shared_records').doc(code).set({
          shareCode: code,
          shortUrl,
          assetType: resolvedAssetType,
          assetTitle: recordTitle,
          doctorName: body.doctorName || '',
          clinicName: body.clinicName || body.clinic || '',
          assetMeta: {
            slug: slug || '',
            dose: dose || '',
            format: format || '',
            supplier: supplier || '',
            batch: batch || '',
            targetUrl: cleanTargetUrl,
          },
          recipient: recipientData,
          sharedBy: sharedByData,
          deliveryChannel,
          notes: notes || '',
          status: 'sent',
          readStatus: 'unread',
          viewCount: 0,
          firstViewedAt: null,
          lastViewedAt: null,
          views: [],
          createdAt: now,
        });
      } catch (mirrorErr) {
        console.warn('[POST /api/short-url] Could not mirror to shared_records:', mirrorErr.message);
      }

      // 3. Mirror into shared_catalog_links for User360Drawer & recipient profile tracking
      if (recipientData.id || recipientData.phone || recipientData.email) {
        try {
          await adminDb.collection('shared_catalog_links').doc(code).set({
            catalogId: code,
            catalogCode: code,
            catalogType: 'variant_datasheet',
            assetType: 'variant_datasheet',
            recipientUserId: recipientData.id || null,
            recipientName: recipientData.name || 'Valued Partner',
            recipientEmail: recipientData.email || null,
            recipientPhone: recipientData.phone || null,
            recipientType: recipientData.type || 'wholesaler',
            productName: variantData.productName,
            dose: variantData.dose,
            format: variantData.format,
            supplier: variantData.supplier,
            targetUrl: cleanTargetUrl,
            shortUrl,
            channel: deliveryChannel,
            status: 'sent',
            readStatus: 'unread',
            visitsCount: 0,
            viewCount: 0,
            createdAt: now,
          });
        } catch (linkErr) {
          console.warn('[POST /api/short-url] Could not mirror to shared_catalog_links:', linkErr.message);
        }
      }

      // 4. Save directly into user profile subcollection users/{userId}/shared_datasheets
      if (recipientData.id) {
        try {
          await adminDb.collection('users').doc(recipientData.id).collection('shared_datasheets').doc(code).set({
            code,
            shortUrl,
            targetUrl: cleanTargetUrl,
            slug: slug || '',
            productName: variantData.productName,
            dose: variantData.dose,
            format: variantData.format,
            supplier: variantData.supplier,
            batch: variantData.batch,
            deliveryChannel,
            status: 'sent',
            readStatus: 'unread',
            viewCount: 0,
            firstViewedAt: null,
            lastViewedAt: null,
            inquirySubmitted: false,
            newsletterSubscribed: false,
            sharedBy: sharedByData,
            createdAt: now,
          });

          await adminDb.collection('users').doc(recipientData.id).set({
            lastDatasheetSentAt: now,
            lastDatasheetCode: code,
            lastDatasheetProduct: variantData.productName,
          }, { merge: true });
        } catch (userErr) {
          console.warn('[POST /api/short-url] Could not write to user shared_datasheets:', userErr.message);
        }
      }

      // 5. Index in recipient_public_pages for dedicated recipient public dossier querying
      if (recipientData.id || recipientData.email || recipientData.name) {
        try {
          const recipientKey = recipientData.id || (recipientData.email ? recipientData.email.replace(/[^a-zA-Z0-9]/g, '_') : 'guest');
          await adminDb.collection('recipient_public_pages').doc(`${recipientKey}_${code}`).set({
            recipientId: recipientData.id || null,
            recipientEmail: recipientData.email || null,
            recipientName: recipientData.name || 'Valued Partner',
            recipientType: recipientData.type || 'wholesaler',
            code,
            shortUrl,
            targetUrl: cleanTargetUrl,
            slug: slug || '',
            productName: variantData.productName,
            dose: variantData.dose,
            format: variantData.format,
            supplier: variantData.supplier,
            channel: deliveryChannel,
            status: 'active',
            createdAt: now,
          });
        } catch (rErr) {
          console.warn('[POST /api/short-url] Could not write to recipient_public_pages:', rErr.message);
        }
      }
    }

    return NextResponse.json({
      success: true,
      code,
      shortUrl,
      targetUrl: cleanTargetUrl,
      recipient: recipientData,
      variant: variantData,
      readStatus: 'unread',
      createdAt: now,
    });
  } catch (err) {
    console.error('[POST /api/short-url] Error generating tracked short URL:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const recipientId = searchParams.get('recipientId');

    if (!code && !recipientId) {
      return NextResponse.json({ error: 'code or recipientId query param is required' }, { status: 400 });
    }

    if (code) {
      if (!adminDb) {
        return NextResponse.json({ error: 'Firestore Admin not initialized' }, { status: 500 });
      }
      const snap = await adminDb.collection('datasheet_short_links').doc(code).get();
      if (!snap.exists) {
        return NextResponse.json({ error: 'Short link not found' }, { status: 404 });
      }
      const data = snap.data();
      return NextResponse.json({
        code,
        readStatus: data.readStatus || (data.viewCount > 0 ? 'read' : 'unread'),
        viewCount: data.viewCount || 0,
        lastViewedAt: data.lastViewedAt || null,
        targetUrl: data.targetUrl,
        shortUrl: data.shortUrl,
        variant: data.variant || null,
        recipient: data.recipient || null,
      });
    }

    if (recipientId && adminDb) {
      const snap = await adminDb
        .collection('datasheet_short_links')
        .where('recipient.id', '==', recipientId)
        .limit(30)
        .get();

      const links = snap.docs.map(d => ({ code: d.id, ...d.data() }));
      return NextResponse.json({ links });
    }

    return NextResponse.json({ links: [] });
  } catch (err) {
    console.error('[GET /api/short-url] Error querying short link status:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
