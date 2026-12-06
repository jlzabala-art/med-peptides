import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
const SAFE_SCAN_ID_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

/**
 * /api/genomics/saved-scans
 * ─────────────────────────────────────────────────────────────────────────────
 * Cross-device Firestore persistence for DNA Nutrition Scanner saved verdicts:
 *   genomic_reports/{sampleCode}/food_scans/{scanId}
 *
 * Follows Golden Rules #1 (always limit(40)) and #2 (Firestore as source of truth).
 * Never stores base64 images — only lightweight clinical verdicts & metadata.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const sampleCode = String(searchParams.get('sampleCode') || '').trim();

  if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
    return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
  }

  if (!adminDb) {
    return NextResponse.json({ ok: true, scans: [], source: 'offline' });
  }

  try {
    const snap = await adminDb
      .collection('genomic_reports')
      .doc(sampleCode)
      .collection('food_scans')
      .orderBy('scannedAtTs', 'desc')
      .limit(40)
      .get();

    const scans = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        scannedAt: data.scannedAt || new Date(data.scannedAtTs || Date.now()).toISOString(),
        verdict: data.verdict || null,
        chefShareText: data.chefShareText || null,
        source: data.source || 'scanner',
      };
    });

    return NextResponse.json({ ok: true, scans, source: 'firestore' });
  } catch (err) {
    console.warn('[/api/genomics/saved-scans] GET warning:', err.message);
    return NextResponse.json({ ok: true, scans: [], source: 'fallback' });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const sampleCode = String(body?.sampleCode || '').trim();
    const verdict = body?.verdict;

    if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
      return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
    }
    if (!verdict || typeof verdict !== 'object') {
      return NextResponse.json({ ok: false, error: 'Valid verdict payload is required' }, { status: 400 });
    }

    const nowMs = Date.now();
    const scanId =
      body?.id && SAFE_SCAN_ID_PATTERN.test(String(body.id))
        ? String(body.id)
        : `scan_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;

    const record = {
      id: scanId,
      scannedAt: body?.scannedAt || new Date(nowMs).toISOString(),
      scannedAtTs: nowMs,
      source: String(body?.source || verdict.mode || 'scanner').slice(0, 40),
      chefShareText: body?.chefShareText ? String(body.chefShareText).slice(0, 1200) : null,
      verdict: {
        mode: String(verdict.mode || 'auto').slice(0, 32),
        itemTitle: String(verdict.itemTitle || '').slice(0, 160),
        verdict: ['GREEN', 'AMBER', 'RED'].includes(verdict.verdict) ? verdict.verdict : 'AMBER',
        suitabilityScore: Number(verdict.suitabilityScore ?? 50),
        headline: String(verdict.headline || '').slice(0, 260),
        flaggedTriggers: Array.isArray(verdict.flaggedTriggers) ? verdict.flaggedTriggers.slice(0, 12).map(String) : [],
        detectedItems: Array.isArray(verdict.detectedItems) ? verdict.detectedItems.slice(0, 20) : [],
        plateOrderTip: verdict.plateOrderTip ? String(verdict.plateOrderTip).slice(0, 300) : null,
        timingNote: verdict.timingNote ? String(verdict.timingNote).slice(0, 300) : null,
        betterSwaps: Array.isArray(verdict.betterSwaps) ? verdict.betterSwaps.slice(0, 8).map(String) : [],
      },
    };

    if (adminDb) {
      await adminDb
        .collection('genomic_reports')
        .doc(sampleCode)
        .collection('food_scans')
        .doc(scanId)
        .set(record, { merge: true });
    }

    return NextResponse.json({ ok: true, scan: record });
  } catch (err) {
    console.warn('[/api/genomics/saved-scans] POST warning:', err.message);
    return NextResponse.json({ ok: false, error: 'Unable to save scan' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const sampleCode = String(searchParams.get('sampleCode') || '').trim();
  const scanId = String(searchParams.get('scanId') || '').trim();
  const clearAll = searchParams.get('clearAll') === 'true';

  if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
    return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
  }
  if (!adminDb) {
    return NextResponse.json({ ok: true });
  }

  try {
    const colRef = adminDb.collection('genomic_reports').doc(sampleCode).collection('food_scans');
    if (clearAll) {
      const snap = await colRef.limit(50).get();
      const batch = adminDb.batch();
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      return NextResponse.json({ ok: true, deleted: snap.size });
    }
    if (scanId && SAFE_SCAN_ID_PATTERN.test(scanId)) {
      await colRef.doc(scanId).delete();
      return NextResponse.json({ ok: true, deleted: 1 });
    }
    return NextResponse.json({ ok: false, error: 'Missing scanId or clearAll=true' }, { status: 400 });
  } catch (err) {
    console.warn('[/api/genomics/saved-scans] DELETE warning:', err.message);
    return NextResponse.json({ ok: false, error: 'Delete failed' }, { status: 500 });
  }
}
