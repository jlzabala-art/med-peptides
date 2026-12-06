import { NextResponse } from 'next/server';
import { algoliasearch } from 'algoliasearch';
import { getServerSessionUser, isAdminServerSession } from '@/lib/serverAdminAuth';
import { adminDb } from '@/lib/firebaseAdmin';

const APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
const SEARCH_KEY = process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY || '';

const PUBLIC_INDICES = ['products', 'protocols', 'clinical_studies', 'atlas_web_content', 'products_query_suggestions'];
const ADMIN_INDICES = [
  ...PUBLIC_INDICES,
  'products_price_asc',
  'products_price_desc',
  'products_popular',
  'prescriptions',
  'atlas_patients',
  'atlas_users',
  'orders',
  'atlas_suppliers',
  'atlas_clinics',
  'atlas_physicians',
  'atlas_rfqs',
  'atlas_leads',
];

/**
 * GET /api/algolia/scoped-key
 * ─────────────────────────────────────────────────────────────────────────────
 * Issues a time-limited (1h) Algolia Secured API Key strictly scoped to the
 * authenticated user's role & tenant (doctorId / clinicId / patientId).
 */
export async function GET() {
  if (!APP_ID || !SEARCH_KEY) {
    return NextResponse.json({ error: 'Algolia search credentials not configured' }, { status: 500 });
  }

  try {
    const client = algoliasearch(APP_ID, SEARCH_KEY);
    const validUntil = Math.floor(Date.now() / 1000) + 3600; // 1 hour TTL

    const isAdmin = await isAdminServerSession();
    if (isAdmin) {
      const securedApiKey = client.generateSecuredApiKey({
        parentApiKey: SEARCH_KEY,
        restrictions: {
          restrictIndices: ADMIN_INDICES,
          validUntil,
        },
      });
      return NextResponse.json({
        appId: APP_ID,
        apiKey: securedApiKey,
        role: 'admin',
        validUntil,
        indices: ADMIN_INDICES,
      });
    }

    const user = await getServerSessionUser();
    if (!user?.uid) {
      const securedApiKey = client.generateSecuredApiKey({
        parentApiKey: SEARCH_KEY,
        restrictions: {
          restrictIndices: PUBLIC_INDICES,
          validUntil,
        },
      });
      return NextResponse.json({
        appId: APP_ID,
        apiKey: securedApiKey,
        role: 'guest',
        validUntil,
        indices: PUBLIC_INDICES,
      });
    }

    let role = String(user.role || 'patient').toLowerCase();
    let clinicId = user.clinicId || '';
    if (adminDb) {
      const uDoc = await adminDb.collection('users').doc(user.uid).get().catch(() => null);
      if (uDoc?.exists) {
        const d = uDoc.data();
        role = String(d.role || role).toLowerCase();
        clinicId = d.clinicId || clinicId;
      }
    }

    if (role === 'doctor' || role === 'physician' || role === 'clinic') {
      const tenantFilter = clinicId
        ? `(doctorId:"${user.uid}" OR physicianId:"${user.uid}" OR doctorIds:"${user.uid}" OR clinicId:"${clinicId}" OR clinicIds:"${clinicId}")`
        : `(doctorId:"${user.uid}" OR physicianId:"${user.uid}" OR doctorIds:"${user.uid}")`;

      const clinicalKey = client.generateSecuredApiKey({
        parentApiKey: SEARCH_KEY,
        restrictions: {
          restrictIndices: ['atlas_patients', 'prescriptions', 'orders'],
          filters: tenantFilter,
          validUntil,
        },
      });

      const catalogKey = client.generateSecuredApiKey({
        parentApiKey: SEARCH_KEY,
        restrictions: {
          restrictIndices: [...PUBLIC_INDICES, 'products_price_asc', 'products_price_desc', 'products_popular'],
          validUntil,
        },
      });

      return NextResponse.json({
        appId: APP_ID,
        apiKey: catalogKey,
        clinicalApiKey: clinicalKey,
        role,
        validUntil,
        indices: [...PUBLIC_INDICES, 'atlas_patients', 'prescriptions', 'orders'],
      });
    }

    // Patient / Wholesaler: public catalog + own prescriptions/orders only
    const selfFilter = `patientId:"${user.uid}"`;
    const selfKey = client.generateSecuredApiKey({
      parentApiKey: SEARCH_KEY,
      restrictions: {
        restrictIndices: ['prescriptions', 'orders'],
        filters: selfFilter,
        validUntil,
      },
    });
    const catalogKey = client.generateSecuredApiKey({
      parentApiKey: SEARCH_KEY,
      restrictions: {
        restrictIndices: [...PUBLIC_INDICES, 'products_price_asc', 'products_price_desc', 'products_popular'],
        validUntil,
      },
    });

    return NextResponse.json({
      appId: APP_ID,
      apiKey: catalogKey,
      clinicalApiKey: selfKey,
      role,
      validUntil,
      indices: [...PUBLIC_INDICES, 'prescriptions', 'orders'],
    });
  } catch (err) {
    console.error('[/api/algolia/scoped-key] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
