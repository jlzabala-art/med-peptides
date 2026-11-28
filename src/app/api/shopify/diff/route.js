import { NextResponse } from 'next/server';
import { generateProductDiff } from '@/services/shopify/shopifySyncEngine';
import { shopifyClient } from '@/services/shopify/ShopifyClient';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { productId } = body || {};

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required' }, { status: 400 });
    }

    const doc = await db.collection('products').doc(productId).get();
    if (!doc.exists) {
      return NextResponse.json({ success: false, error: 'Product not found in Atlas' }, { status: 404 });
    }

    const atlasProduct = { id: doc.id, ...doc.data() };

    let existingShopifyProduct = null;
    if (atlasProduct.shopify?.productId && shopifyClient.isConfigured()) {
      const res = await shopifyClient.getProducts({ queryStr: `id:${atlasProduct.shopify.productId}` });
      existingShopifyProduct = res.products?.[0] || null;
    }

    const diff = generateProductDiff(atlasProduct, existingShopifyProduct);

    return NextResponse.json({
      success: true,
      diff,
    });
  },
  { requireDb: true }
);

