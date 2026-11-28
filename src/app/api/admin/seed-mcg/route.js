import { NextResponse } from 'next/server';
import { seedMcgSupplierAndProduct, MCG_SUPPLIER_DOC } from '@/scripts/seedMcgSupplierAndProduct.mjs';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const GET = withApiHandler(async () => {
  await seedMcgSupplierAndProduct();
  return NextResponse.json({
    success: true,
    message: 'MCG Cosmetics supplier and Kapigen 5% Procapil product seeded successfully.',
    supplier: MCG_SUPPLIER_DOC.id,
    productId: 'mcg-kapigen-5-procapil-anti-hair-loss-spray-2-pack',
  });
});

export const POST = GET;
