'use client';

import React, { useMemo } from 'react';
import ModularPriceSchedule from '@/components/pricing/shared/ModularPriceSchedule';
import { extractCost } from '@/lib/pricing/pricingCore';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';

/**
 * FillersPriceListClient
 * ─────────────────────────────────────────────────────────────────────────────
 * Converged onto canonical ModularPriceSchedule (Pillar 2) with full 40-SKU
 * CE-marked aesthetic injectables pricing (Cost + 15% + 15% = ×1.3225).
 */
export default function FillersPriceListClient({
  initialProducts = [],
  initialCurrency = 'EUR',
}) {
  const normalizedProducts = useMemo(() => {
    return (initialProducts || []).map((p) => {
      const hasLanded = p.landedCostAed != null && Number(p.landedCostAed) > 0;
      const costEur = Number(extractCost(p) || p.costPriceEur || p.cost || 0);
      const landedAed = hasLanded
        ? Number(p.landedCostAed)
        : costEur > 0
          ? Number((costEur * FX_RATES_FROM_EUR.AED).toFixed(2))
          : 0;
      const clinicEur = Number(
        p.pricing?.clinic?.perUnit ??
        p.clinicPriceEur ??
        (costEur > 0 ? Number((costEur * 1.3225 * 1.15).toFixed(2)) : 0)
      );
      const retailEur = Number(
        p.pricing?.retail?.perUnit ??
        p.retailPriceEur ??
        (clinicEur > 0 ? Number((clinicEur * 1.3).toFixed(2)) : 0)
      );

      return {
        ...p,
        id: p.id,
        slug: p.slug || p.id,
        sku: p.atlas_product_code || p.sku || String(p.id || '').toUpperCase(),
        name: p.name || p.product_name || p.id,
        subtitle: p.subcategory || 'CE-Marked Aesthetic Injectable',
        category: p.brand || p.subcategory || 'Dermal Fillers',
        volume: p.packSize || p.volume || '1–2 Syringes',
        presentation: p.subcategory || 'Sterile Prefilled Syringe',
        keyActives: p.technology || p.indication || '',
        clinicalFocus: p.description || '',
        ...(landedAed > 0
          ? {
              landedCostAed: Number(landedAed),
              distributorPriceAed: p.distributorPriceAed ?? Number((landedAed * 1.15).toFixed(2)),
              wholesalePriceAed: p.wholesalePriceAed ?? Number((landedAed * 1.3225).toFixed(2)),
            }
          : {
              wholesalePriceAed: Number(p.wholesalePriceAed || 0),
            }),
        clinicPriceAed: p.clinicPriceAed ?? (clinicEur > 0 ? Number((clinicEur * FX_RATES_FROM_EUR.AED).toFixed(2)) : 0),
        retailPriceAed: p.retailPriceAed ?? (retailEur > 0 ? Number((retailEur * FX_RATES_FROM_EUR.AED).toFixed(2)) : 0),
        stockStatus: p.stockStatus || 'In Stock (Dubai · Express Dispatch)',
      };
    });
  }, [initialProducts]);

  return (
    <ModularPriceSchedule
      initialProducts={normalizedProducts}
      initialCategory="all"
      config={{
        switcherFormat: 'fillers',
        sectionLabel: 'Aesthetic Injectables',
        navCurrentLabel: 'Dermal Fillers & Boosters',
        loginRedirect: '/pricing/fillers',
        brandLeft: 'ATLAS HEALTH',
        brandRight: 'AESTHETIC INJECTABLES DIRECT',
        documentTitle: 'DERMAL FILLERS, BIOSTIMULATORS & SKIN BOOSTERS SCHEDULE',
        documentSubtitle: 'Official B2B Wholesale Schedule · Juvéderm, Restylane, Teoxane, Belotero, Sculptra, Radiesse, PhilArt & Aqualyx',
        documentRef: 'DOC-AESTHETICS-FILLERS-2026',
        defaultCurrency: ['EUR', 'USD', 'AED'].includes(initialCurrency) ? initialCurrency : 'EUR',
        availableCurrencies: ['EUR', 'USD', 'AED'],
        defaultMarkupPct: 32.25,
        skuPrefixPattern: /^SKU-FILLER-/i,
        searchPlaceholder: 'Search fillers by brand (Juvéderm, Teoxane, Sculptra...), SKU, or cross-linking tech...',
        storageNamespace: 'fillers_aesthetics_pricing',
        exportBrandTitle: 'Atlas Aesthetic Injectables',
        exportFilePrefix: 'Aesthetic_Injectables_B2B_Schedule',
        whatsappHeader: '*ATLAS AESTHETIC INJECTABLES — OFFICIAL B2B SCHEDULE*',
        guestKpis: [
          { label: 'Verified Portfolio', value: `${normalizedProducts.length} Formulations`, sub: 'CE-marked original injectables' },
          { label: 'CE Brands', value: '8 Leading Lines', sub: 'Juvéderm, Restylane, Teoxane & more' },
          { label: 'Warehouse Origin', value: 'Dubai Free Zone', sub: 'Immediate cold-chain allocation' },
          { label: 'Public Tariff', value: 'Wholeseller B2B', sub: 'Log in for partner-specific pricing' },
        ],
        persistInlineEdits: true,
      }}
    />
  );
}
