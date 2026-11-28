import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { catalogId, reason = 'Revoked by commercial manager' } = body || {};

    if (!catalogId) {
      return NextResponse.json({ error: 'catalogId is required' }, { status: 400 });
    }

    const docRef = db.collection('shared_catalog_links').doc(catalogId);
    const snap = await docRef.get();

    if (!snap.exists) {
      return NextResponse.json({ error: 'Catalog link not found' }, { status: 404 });
    }

    await docRef.set(
      {
        status: 'revoked',
        revokedAt: new Date().toISOString(),
        revocationReason: reason,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return NextResponse.json({
      success: true,
      catalogId,
      status: 'revoked',
      message: 'Catalog link access successfully revoked',
    });
  },
  { requireDb: true }
);
