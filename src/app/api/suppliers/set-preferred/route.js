import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

/**
 * POST /api/suppliers/set-preferred
 * Persists `preferredSupplierId` across all Firestore product documents
 * sharing the given `canonicalKey` (or explicit `docIds`).
 */
export const POST = withApiHandler(
  async ({ body, db }) => {
    const canonicalKey = String(body?.canonicalKey || '').trim();
    const supplierId = String(body?.supplierId || '').trim();
    const docIds = Array.isArray(body?.docIds) ? body.docIds.filter(Boolean) : [];

    if (!supplierId || (!canonicalKey && docIds.length === 0)) {
      return NextResponse.json(
        { ok: false, error: 'supplierId and canonicalKey (or docIds) are required' },
        { status: 400 }
      );
    }

    const targets = new Set(docIds);
    if (canonicalKey) {
      const snap = await db
        .collection('products')
        .where('canonicalKey', '==', canonicalKey)
        .limit(20)
        .get();
      snap.forEach((d) => targets.add(d.id));
    }

    if (targets.size === 0) {
      return NextResponse.json(
        { ok: false, error: 'No matching products found in Firestore' },
        { status: 404 }
      );
    }

    const batch = db.batch();
    const now = new Date().toISOString();
    for (const id of targets) {
      batch.set(
        db.collection('products').doc(id),
        { preferredSupplierId: supplierId, updatedAt: now },
        { merge: true }
      );
    }
    await batch.commit();

    return NextResponse.json({
      ok: true,
      canonicalKey,
      preferredSupplierId: supplierId,
      updatedCount: targets.size,
    });
  },
  { requireDb: true }
);
