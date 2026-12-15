import React from 'react';
import { enrichAndOrderPellets } from '@/lib/pdf/hormonePelletClinicalResolver';
import { filterActivePublicPellets } from '@/lib/supplierSanitizer';
import { AtlasPriceScheduleDocument, renderReactPdfBlob } from '../../pdf/index.js';

export function buildPelletsScheduleData({
  products = [],
  currency = 'EUR',
  formatPrice,
  isEs = false,
  includePricing = true,
} = {}) {
  const safePellets = enrichAndOrderPellets(filterActivePublicPellets(products));
  const columns = includePricing
    ? [
        { key: 'name', label: isEs ? 'Pellet / Implante' : 'Pellet / Implant', flex: 2.2 },
        { key: 'dosage', label: isEs ? 'Dosis' : 'Strength', flex: 1 },
        { key: 'sterility', label: isEs ? 'Esterilidad' : 'Sterility', flex: 1.2 },
        { key: 'price', label: `${isEs ? 'Tarifa' : 'Price'} (${currency})`, flex: 1 },
      ]
    : [
        { key: 'name', label: isEs ? 'Pellet / Implante' : 'Pellet / Implant', flex: 2.4 },
        { key: 'dosage', label: isEs ? 'Dosis' : 'Strength', flex: 1.1 },
        { key: 'sterility', label: isEs ? 'Esterilidad' : 'Sterility', flex: 1.5 },
      ];

  const rows = safePellets.map((p) => {
    const rawPrice = p.wholesalePrice ?? p.price ?? p.clinicPrice ?? null;
    const priceLabel =
      rawPrice != null && typeof formatPrice === 'function'
        ? formatPrice(rawPrice, currency)
        : rawPrice != null
          ? `${currency} ${rawPrice}`
          : isEs
            ? 'Bajo Pedido'
            : 'On Request';
    return {
      name: String(p.name || p.displayName || 'Hormone Pellet'),
      dosage: String(p.dosage || p.dose || p.strength || '—'),
      sterility: 'E-Beam Terminal (SAL 10^-6)',
      price: priceLabel,
    };
  });

  return { columns, rows };
}

/**
 * Generates Vol. III Subcutaneous Hormone Pellets Formulary PDF Blob via AtlasPdfKit.
 */
export async function buildPelletsPriceSchedulePdfBlob(opts = {}) {
  const {
    products = [],
    currency = 'EUR',
    formatPrice,
    isEs = false,
    includePricing = true,
    recipientName = '',
    documentRef = 'ATL-FORM-PEL-2026',
  } = opts;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const cleanRef = String(documentRef || 'ATL-FORM-PEL-2026').replace(/^PHARM-/i, 'ATL-');
  const { columns, rows } = buildPelletsScheduleData({
    products,
    currency,
    formatPrice,
    isEs,
    includePricing,
  });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: isEs ? 'Pellets Hormonales Bioidénticos' : 'Bioidentical Hormone Pellets',
    subtitle: isEs
      ? 'Cilindros cristalinos sin aglutinantes · Farmacocinética de orden cero'
      : 'Binder-free crystalline subcutaneous implants · Zero-order release kinetics',
    documentRef: cleanRef,
    issuedDate,
    tierLabel: includePricing ? `Institutional Schedule (${currency})` : 'Scientific Dossier',
    currency,
    scopeNote: `${rows.length} Formulations`,
    supplier: 'Atlas Verified Network',
    accountLabel: recipientName || null,
    columns,
    rows,
    isGuest: !includePricing,
  });

  return renderReactPdfBlob(docEl);
}
