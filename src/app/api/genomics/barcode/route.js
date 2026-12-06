import { NextResponse } from 'next/server';

const BARCODE_PATTERN = /^\d{8,14}$/;

/**
 * GET /api/genomics/barcode?code=8410076472106
 * ─────────────────────────────────────────────────────────────────────────────
 * Fast (<300ms) barcode lookup via Open Food Facts API v2.
 * Returns official product name, brand, ingredient list, allergens & nutriments
 * for instant DNA Traffic-Light evaluation without needing blurry label photos.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = String(searchParams.get('code') || '').replace(/\s+/g, '').trim();

  if (!BARCODE_PATTERN.test(code)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid barcode format (expected 8-14 digits EAN/UPC)' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_en,product_name_es,brands,ingredients_text,ingredients_text_en,ingredients_text_es,allergens,nova_group,nutriments,image_front_small_url`,
      {
        headers: {
          'User-Agent': 'AtlasHealthDnaScanner/1.0 (https://www.atlashealth-services.com)',
        },
        signal: AbortSignal.timeout(6500),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ ok: true, found: false, barcode: code });
    }

    const data = await res.json().catch(() => null);
    if (!data || data.status !== 1 || !data.product) {
      return NextResponse.json({ ok: true, found: false, barcode: code });
    }

    const p = data.product;
    const productName = p.product_name || p.product_name_en || p.product_name_es || 'Packaged Product';
    const ingredientsText = p.ingredients_text || p.ingredients_text_en || p.ingredients_text_es || '';
    const nut = p.nutriments || {};

    return NextResponse.json({
      ok: true,
      found: true,
      barcode: code,
      product: {
        barcode: code,
        productName: String(productName).trim().slice(0, 140),
        brand: String(p.brands || '').trim().slice(0, 80),
        ingredientsText: String(ingredientsText).trim().slice(0, 1800),
        allergens: String(p.allergens || '').replace(/en:/g, '').trim().slice(0, 200),
        novaGroup: p.nova_group || null,
        imageUrl: p.image_front_small_url || null,
        nutriments: {
          sugars100g: nut.sugars_100g ?? null,
          carbs100g: nut.carbohydrates_100g ?? null,
          proteins100g: nut.proteins_100g ?? null,
          fat100g: nut.fat_100g ?? null,
          saturatedFat100g: nut['saturated-fat_100g'] ?? null,
          fiber100g: nut.fiber_100g ?? null,
          salt100g: nut.salt_100g ?? null,
        },
      },
    });
  } catch (err) {
    console.warn('[/api/genomics/barcode] Lookup warning:', err.message);
    return NextResponse.json({ ok: true, found: false, barcode: code });
  }
}
