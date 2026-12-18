import { NextResponse } from 'next/server';
import { getPrescriptionData, invalidateRxCache } from '@/lib/prescriptionFetcher';
import { getPharmapolisLabelsForPrescription, PHARMAPOLIS_LABELS_REGISTRY } from '@/data/pharmapolisLabelsMap';
import { isAdminServerSession } from '@/lib/serverAdminAuth';

export const dynamic = 'force-dynamic';

function noStoreJson(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' },
  });
}

/**
 * GET /api/labels/load?code=51812
 * ─────────────────────────────────────────────────────────────────────────────
 * Fetches prescription details and derives EU GMP compounding labels for the
 * public standalone Compounding Label Studio.
 */
export async function GET(request) {
  if (!(await isAdminServerSession())) {
    return noStoreJson({ error: 'Forbidden: Admin access required' }, 403);
  }
  try {
    const { searchParams } = new URL(request.url);
    const code = (searchParams.get('code') || searchParams.get('rx') || '').trim().replace(/^#+/, '');

    if (!code) {
      return noStoreJson({ success: false, error: 'Missing code parameter' }, 400);
    }

    if (searchParams.get('fresh') === '1') {
      invalidateRxCache(code);
    }

    // 1. Fetch prescription from Firestore / cache
    let rx = await getPrescriptionData(code);

    // 2. Fallback to static registry if not in Firestore
    if (!rx) {
      const codeLower = code.toLowerCase();
      const registryMatch = PHARMAPOLIS_LABELS_REGISTRY.find(item => {
        const fileNo = (item.fileNumber || '').toLowerCase();
        const pMatches = (item.prescriptionMatches || []).map(m => String(m).toLowerCase());
        const patMatches = (item.patientMatches || []).map(m => String(m).toLowerCase());
        return fileNo === codeLower || pMatches.includes(codeLower) || patMatches.includes(codeLower);
      });

      if (registryMatch) {
        rx = {
          id: registryMatch.fileNumber || registryMatch.id || code,
          fileNumber: registryMatch.fileNumber || code,
          code: registryMatch.fileNumber || code,
          patientName: registryMatch.patientName || 'Patient',
          patient: { name: registryMatch.patientName || 'Patient' },
          doctorName: registryMatch.doctorName || 'Treating Physician',
          clinicName: registryMatch.clinicName || 'Atlas Partner Clinic',
          treatmentTitle: registryMatch.productTitle || registryMatch.productName || 'Compounded Pharmaceutical Protocol',
          status: 'approved',
          source: 'registry'
        };
      }
    }

    if (!rx) {
      return noStoreJson({ success: false, error: `Prescription #${code} not found` }, 404);
    }

    // 3. Derive labels
    const labels = getPharmapolisLabelsForPrescription(rx);

    return noStoreJson({
      success: true,
      rx,
      labels: labels || []
    });
  } catch (error) {
    console.error('[api/labels/load] Error:', error);
    return noStoreJson({ success: false, error: error.message }, 500);
  }
}
