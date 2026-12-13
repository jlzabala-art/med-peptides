/**
 * loadCompendiumDatasets.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared server-side loader for all 3 Atlas Clinical Formulary volumes
 * (Vol. I Peptides 10R, Vol. II U-100 Pens, Vol. III EU GMP Hormone Pellets)
 * used by:
 *   - GET /api/public/clinical-compendium-data
 *   - GET /pricing/compendium/pdf (Direct Shareable PDF Route)
 *   - /pricing/compendium (Unified 3-in-1 Web Portal SSR)
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { fetchCollectionProductsAction } from '@/actions/vialsCatalogActions';
import { getAllPharmapolisPellets } from '@/data/pharmapolisPelletsRegistry';
import { loadBioniqPens } from '@/lib/pdf/loadBioniqPens';
import { toProductViewModel } from '@/utils/productViewModel';
import { sanitizePublicProductForViewer, filterActivePublicPellets, isNpLabsExclusiveRecord } from '@/lib/supplierSanitizer';
import { enrichAndSortPeptideVials } from '@/constants/peptideCategories';
import { enrichAndOrderPellets } from '@/lib/pdf/hormonePelletClinicalResolver';

export const COMPENDIUM_TROCAR_KITS = [
  {
    id: 'trocar-kit-3-2mm',
    slug: 'trocar-kit-3-2mm',
    sku: 'ATL-TK-32',
    name: 'Disposable Trocar Implantation Kit 3.2 mm',
    category: 'Trocar Kits',
    hormoneType: 'instrument',
    strength: '3.2 mm cannula',
    targetGender: 'unisex',
    trocarSize: '3.2 mm',
    duration: 'Single Use Sterile',
    targetSerum: 'N/A',
    itemNumber: 'TK-01',
    pricing: { wholesalePriceEur: 39.01, pack10PriceEur: 351.09, currency: 'EUR' },
  },
  {
    id: 'trocar-kit-4-5mm',
    slug: 'trocar-kit-4-5mm',
    sku: 'ATL-TK-45',
    name: 'Disposable Trocar Implantation Kit 4.5 mm',
    category: 'Trocar Kits',
    hormoneType: 'instrument',
    strength: '4.5 mm cannula',
    targetGender: 'unisex',
    trocarSize: '4.5 mm',
    duration: 'Single Use Sterile',
    targetSerum: 'N/A',
    itemNumber: 'TK-02',
    pricing: { wholesalePriceEur: 45.63, pack10PriceEur: 410.67, currency: 'EUR' },
  },
];

export async function loadCompendiumDatasets({ currency = 'EUR', isEs = false } = {}) {
  const validCurrency = ['USD', 'EUR', 'AED'].includes(String(currency).toUpperCase())
    ? String(currency).toUpperCase()
    : 'EUR';

  // 1. Vol. I Peptides (Firestore via canonical Wholeseller +15%+15% action)
  const rawPeptides = await fetchCollectionProductsAction('vials', 'CAT-RX-7482').catch(() => []);
  const sanitizedPeptides = Array.isArray(rawPeptides)
    ? rawPeptides.slice(0, 250).map((p) => sanitizePublicProductForViewer(p, { isAdmin: false }))
    : [];
  const peptides = enrichAndSortPeptideVials(sanitizedPeptides, { isEs });

  // 2. Vol. II Pre-Filled 3 mL Pens & Bundles (Firestore SSOT with Wholeseller 15%+15% tariff in EUR)
  const pens = await loadBioniqPens({
    currency: validCurrency,
    isAdmin: false,
    isEs,
  }).catch(() => []);

  // 3. Vol. III EU GMP Pellets (Firestore SSOT + registry fallback)
  const staticPellets = getAllPharmapolisPellets();
  const staticByKey = new Map();
  for (const sp of staticPellets) {
    if (sp.slug) staticByKey.set(String(sp.slug).toLowerCase(), sp);
    if (sp.id) staticByKey.set(String(sp.id).toLowerCase(), sp);
  }

  let mergedPellets = [];
  if (adminDb) {
    try {
      const snap = await adminDb.collection('products').where('type', '==', 'pellet').limit(100).get();
      if (!snap.empty) {
        const seen = new Set();
        const fsPellets = [];
        for (const doc of snap.docs) {
          const data = doc.data() || {};
          if (data.status === 'archived' || data.status === 'hidden') continue;
          if (isNpLabsExclusiveRecord({ ...data, id: doc.id })) continue;
          const key = String(data.slug || doc.id).toLowerCase();
          const fallback = staticByKey.get(key) || staticByKey.get(String(doc.id).toLowerCase()) || {};
          const merged = {
            ...fallback,
            ...data,
            id: doc.id,
            slug: data.slug || fallback.slug || doc.id,
            pricing: { ...(fallback.pricing || {}), ...(data.pricing || {}) },
          };
          seen.add(String(merged.slug).toLowerCase());
          fsPellets.push(merged);
        }
        const remaining = staticPellets.filter((sp) => !seen.has(String(sp.slug || sp.id || '').toLowerCase()));
        mergedPellets = [...fsPellets, ...remaining];
      }
    } catch {
      // Fallback to static registry below
    }
  }
  if (mergedPellets.length === 0) mergedPellets = staticPellets;
  mergedPellets = filterActivePublicPellets(mergedPellets);

  const rawPellets = [...mergedPellets, ...COMPENDIUM_TROCAR_KITS].map((item, idx) => {
    const sanitized = sanitizePublicProductForViewer(
      {
        ...item,
        itemNumber: item.itemNumber || `ATL-V3-${String(idx + 1).padStart(3, '0')}`,
      },
      { isAdmin: false }
    );
    return toProductViewModel(sanitized, { tier: 'wholesale', targetCurrency: validCurrency });
  });

  const pellets = enrichAndOrderPellets(rawPellets, { isEs }).map((vm) => ({
    ...vm,
    hormoneType: vm.hormoneFamily,
  }));

  return {
    currency: validCurrency,
    peptides,
    pens,
    pellets,
  };
}
