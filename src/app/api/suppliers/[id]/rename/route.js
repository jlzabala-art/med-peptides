/**
 * POST /api/suppliers/[id]/rename
 *
 * Server-side cascade for supplier name changes.
 * Uses Firebase Admin SDK (server-side) so we don't download thousands of
 * variant docs to the client.
 *
 * Body: { name: string }  — the new canonical display name
 *
 * Steps:
 *  1. Update the supplier doc: name, companyName, displayName
 *  2. collectionGroup('variants').where('supplierId', '==', id)
 *     → batch-update supplierName on every variant (Phase 7 schema)
 *  3. Invalidate _meta/supplier_coverage so KPI tile re-computes
 */
import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

const BATCH_LIMIT = 450; // Firestore batch cap is 500 — leave headroom

export const POST = withApiHandler(
  async ({ params, body, db }) => {
    const { id } = params || {};
    if (!id) return NextResponse.json({ error: 'Missing supplier id' }, { status: 400 });

    const newName = (body?.name || '').trim();
    if (!newName) return NextResponse.json({ error: 'name is required' }, { status: 400 });

    const now = new Date().toISOString();

    await db.collection('suppliers').doc(id).update({
      name: newName,
      companyName: newName,
      displayName: newName,
      updatedAt: now,
    });

    const variantsQuery = db.collectionGroup('variants').where('supplierId', '==', id);
    const variantsSnap = await variantsQuery.get();

    let batch = db.batch();
    let opCount = 0;
    let totalCascaded = 0;

    for (const varDoc of variantsSnap.docs) {
      batch.update(varDoc.ref, { supplierName: newName, updatedAt: now });
      opCount++;
      totalCascaded++;
      if (opCount >= BATCH_LIMIT) {
        await batch.commit();
        batch = db.batch();
        opCount = 0;
      }
    }
    if (opCount > 0) await batch.commit();

    try {
      await db.collection('_meta').doc('supplier_coverage').update({
        lastInvalidatedAt: now,
        invalidatedBy: `rename:${id}`,
      });
    } catch {
      // Non-fatal — _meta doc may not exist yet
    }

    return NextResponse.json({
      success: true,
      supplierId: id,
      newName,
      variantsCascaded: totalCascaded,
    });
  },
  { requireDb: true }
);
