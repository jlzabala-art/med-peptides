import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const GET = withApiHandler(
  async ({ db }) => {
    const productsSnap = await db.collection('products').limit(500).get();

    let total = 0;
    const missing = [];

    productsSnap.forEach((doc) => {
      const data = doc.data();
      if (data.status === 'inactive' || data.status === 'archived' || data.isActive === false) return;
      total++;
      if (!data.dosage && !data.dose) {
        const name = data.canonicalName || data.name || '';
        const match = name.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|g|iu)/i);
        const extracted = match ? match[0] : null;

        missing.push({
          id: doc.id,
          name,
          supplierName: data.supplierName,
          price: data.price,
          extracted_dosage: extracted,
        });
      }
    });

    return NextResponse.json({ total, missingCount: missing.length, missing });
  },
  { auth: 'admin', requireDb: true }
);
