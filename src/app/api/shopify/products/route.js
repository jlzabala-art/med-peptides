import { NextResponse } from 'next/server';
import { evaluateProductCompliance } from '@/services/shopify/shopifySafetyGate';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const GET = withApiHandler(
  async ({ searchParams, db }) => {
    const filter = searchParams.get('filter') || 'all';
    const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 200);

    const snapshot = await db.collection('products').limit(limit).get();
    const items = [];

    snapshot.forEach((doc) => {
      const data = { id: doc.id, ...doc.data() };
      const compliance = evaluateProductCompliance(data);
      const shopifyMeta = data.shopify || {
        syncStatus: 'unlinked',
        status: null,
        productId: null,
        shopifyPriceAed: null,
      };

      if (filter === 'retail' && !compliance.isAllowedOnShopify) return;
      if (filter === 'synced' && shopifyMeta.syncStatus !== 'synced') return;
      if (filter === 'restricted' && compliance.isAllowedOnShopify) return;

      items.push({
        id: data.id,
        name: data.name || data.title || 'Untitled Product',
        sku: data.sku || `MLX-${data.id.slice(0, 6).toUpperCase()}`,
        category: data.category || 'Nutraceutical',
        form: data.form || data.deliveryMethod || 'Oral',
        priceEur: data.price || 0,
        shopifyPriceAed: shopifyMeta.shopifyPriceAed || (data.price ? Number((data.price * 4.0).toFixed(2)) : 195.0),
        compliance,
        shopify: shopifyMeta,
        updatedAt: data.updatedAt || null,
      });
    });

    return NextResponse.json({
      success: true,
      count: items.length,
      items,
    });
  },
  { requireDb: true }
);

