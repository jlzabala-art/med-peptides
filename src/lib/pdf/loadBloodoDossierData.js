/**
 * loadBloodoDossierData.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single Source of Truth loader for Bloodo™ DBS kits (including Bloodo™ NAD Level Test)
 * shared between the web catalog/monograph and GET /pricing/bloodo/pdf.
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { FX_RATES_FROM_EUR, convertCurrency } from '@/constants/fxRates';

export async function loadBloodoDossierData({ currency = 'EUR', skuFilter = '' } = {}) {
  const targetCurrency = ['EUR', 'USD', 'AED', 'QAR'].includes(String(currency).toUpperCase())
    ? String(currency).toUpperCase()
    : 'EUR';

  if (!adminDb) return [];

  const snap = await adminDb
    .collection('products')
    .where('priceScheduleIds', 'array-contains', 'bloodo')
    .limit(50)
    .get();

  const items = [];
  const filterNorm = String(skuFilter || '').trim().toLowerCase();

  for (const doc of snap.docs) {
    const data = doc.data() || {};
    if (['draft', 'archived', 'disabled'].includes(String(data.status || '').toLowerCase())) {
      continue;
    }

    const slug = String(data.slug || doc.id);
    const sku = String(data.sku || doc.id).toUpperCase();
    if (
      filterNorm &&
      slug.toLowerCase() !== filterNorm &&
      doc.id.toLowerCase() !== filterNorm &&
      sku.toLowerCase() !== filterNorm
    ) {
      continue;
    }

    const p = data.pricing || {};
    const srcCur = String(p.currency || data.currency || 'EUR').toUpperCase();
    const rawWholesale = Number(p.wholesalePrice || 0);
    const rawClinic = Number(p.clinicPrice || 0);

    const wholesaleConverted =
      rawWholesale > 0 ? convertCurrency(rawWholesale, srcCur, targetCurrency) : 0;
    const clinicConverted =
      rawClinic > 0
        ? convertCurrency(rawClinic, srcCur, targetCurrency)
        : wholesaleConverted > 0
          ? Number((wholesaleConverted * 1.15).toFixed(2))
          : 0;

    items.push({
      id: doc.id,
      slug,
      sku,
      name: data.canonicalName || data.name || doc.id,
      biomarker: data.biomarker || data.keyActives || 'Capillary Biomarker',
      methodology: data.methodology || 'ISO 15189 Capillary DBS · LC-MS/MS',
      turnaround: data.turnaround || '48–72h',
      description: data.description || data.aiDescription || '',
      wholesalePrice: wholesaleConverted,
      clinicPrice: clinicConverted,
      currency: targetCurrency,
      eurRate: FX_RATES_FROM_EUR[targetCurrency] || 1,
    });
  }

  return items.sort((a, b) => a.name.localeCompare(b.name));
}
