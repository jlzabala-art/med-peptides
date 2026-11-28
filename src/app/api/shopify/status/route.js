import { NextResponse } from 'next/server';
import { shopifyClient } from '@/services/shopify/ShopifyClient';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const GET = withApiHandler(
  async ({ db }) => {
    const ping = await shopifyClient.ping();
    const productsSnap = await db.collection('products').limit(300).get();
    let totalAtlasProducts = 0;
    let retailEligible = 0;
    let syncedOnShopify = 0;
    let syncErrors = 0;

    productsSnap.forEach((doc) => {
      totalAtlasProducts++;
      const data = doc.data();
      const shopifyData = data.shopify;

      if (shopifyData?.syncStatus === 'synced') {
        syncedOnShopify++;
      } else if (shopifyData?.syncStatus === 'error') {
        syncErrors++;
      }

      const cat = String(data.category || '').toLowerCase();
      const isSupplement = cat.includes('supplement') || cat.includes('nutra') || cat.includes('topical');
      if (isSupplement) retailEligible++;
    });

    return NextResponse.json({
      success: true,
      ping,
      kpis: {
        totalAtlasProducts,
        retailEligible,
        syncedOnShopify,
        syncErrors,
        storeDomain: ping.storeDomain,
        publicDomain: ping.publicDomain,
        currency: ping.currency,
      },
    });
  },
  { requireDb: true }
);

