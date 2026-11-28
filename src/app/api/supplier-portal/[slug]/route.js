import { NextResponse } from 'next/server';
import admin from 'firebase-admin';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const PATCH = withApiHandler(
  async ({ params, body, db }) => {
    const { slug } = params || {};
    if (!slug) {
      return NextResponse.json({ error: 'Invalid portal slug' }, { status: 400 });
    }

    const { checklist, activeStageIndex, batchCode, status } = body || {};

    const ref = db.collection('supplier_portals').doc(String(slug));
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'Portal not found' }, { status: 404 });
    }

    const current = snap.data() || {};
    const nextActiveOrder = {
      ...(current.activeOrder || {}),
      ...(Array.isArray(checklist) ? { checklist } : {}),
      ...(typeof activeStageIndex === 'number' ? { activeStageIndex } : {}),
      ...(typeof batchCode === 'string' ? { batchCode } : {}),
      ...(typeof status === 'string' ? { status } : {}),
    };

    await ref.set(
      {
        activeOrder: nextActiveOrder,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, activeOrder: nextActiveOrder });
  },
  { auth: 'admin', requireDb: true }
);
