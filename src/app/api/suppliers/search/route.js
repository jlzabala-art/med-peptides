import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const GET = withApiHandler(
  async ({ searchParams, db }) => {
    const query = searchParams.get('q') || '';

    if (!query || query.length < 2) {
      return NextResponse.json({ suppliers: [] });
    }

    const searchTerm = query.toLowerCase().trim();
    const productsRef = db.collection('products');
    const snapshot = await productsRef.limit(2000).get();

    const supplierIds = new Set();

    snapshot.forEach((doc) => {
      const product = doc.data();
      const canonicalName = (product.canonicalName || product.name || '').toLowerCase();
      const category = (product.category || '').toLowerCase();

      if (canonicalName.includes(searchTerm) || category.includes(searchTerm)) {
        const suppName = product.supplierName || product.supplier || '';
        const resolvedSupplierId = product.supplierId || suppName.toLowerCase().replace(/\s+/g, '-');
        if (resolvedSupplierId && resolvedSupplierId !== '') {
          supplierIds.add(resolvedSupplierId);
        }
      }
    });

    if (supplierIds.size === 0) {
      return NextResponse.json({ suppliers: [] });
    }

    const suppliers = [];
    const suppliersRef = db.collection('wholesellers');
    const suppSnapshot = await suppliersRef.get();

    suppSnapshot.forEach((doc) => {
      const data = doc.data();

      if (supplierIds.has(doc.id)) {
        suppliers.push({
          id: doc.id,
          ...data,
        });
      }
    });

    return NextResponse.json({ suppliers });
  },
  { requireDb: true }
);
