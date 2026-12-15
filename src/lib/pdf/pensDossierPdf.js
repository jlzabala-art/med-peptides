import React from 'react';
import { sanitizePdfText } from '@/lib/pdf/atlasClinicalFormularyKit';
import {
  AtlasPriceScheduleDocument,
  renderReactPdfBlob,
  downloadReactPdfBlob,
} from '../../pdf/index.js';

export function formatAtlasPenSku(rawSku = '', itemNumber = '') {
  const cleaned = String(rawSku || '').trim();
  if (!cleaned) return `ATL-PEN-${String(itemNumber || '01').padStart(2, '0')}`;
  return cleaned.replace(/^DN-PEN-/i, 'ATL-PEN-').replace(/^DN-/i, 'ATL-');
}

export function sanitizePdfLatinText(text = '') {
  return sanitizePdfText(text);
}

/**
 * Computes exact per-mL concentration label (e.g. "30 mg" / "3 mL" -> "10 mg/mL").
 */
export function computePerMlRatio(concentration = '', volume = '3 mL') {
  const volMatch = String(volume || '3 mL').match(/(\d+(?:\.\d+)?)/);
  const volMl = volMatch ? parseFloat(volMatch[1]) : 3;
  if (!volMl || volMl <= 0) return String(concentration || '');

  const raw = String(concentration || '').replace(/,/g, '').trim();
  const unitMatch = raw.match(/\b(mg|mcg|iu)\b/i);
  const unit = unitMatch ? (unitMatch[1].toLowerCase() === 'iu' ? 'IU' : unitMatch[1].toLowerCase()) : 'mg';
  const nums = raw.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return `${concentration} / ${volume}`;

  const perMlParts = nums.map((nStr) => {
    const val = parseFloat(nStr) / volMl;
    const rounded = val >= 100 ? Math.round(val) : Number(val.toFixed(val % 1 === 0 ? 0 : 1));
    return rounded >= 1000 ? rounded.toLocaleString('en-US') : String(rounded);
  });

  return `${perMlParts.join(' / ')} ${unit}/mL`;
}

export function buildPensScheduleData({
  products = [],
  currency = 'EUR',
  formatPrice,
  isEs = false,
  includePricing = true,
} = {}) {
  const columns = includePricing
    ? [
        { key: 'sku', label: 'SKU', flex: 1 },
        { key: 'name', label: isEs ? 'Pluma Multidosis' : 'Multi-Dose Pen', flex: 2.1 },
        { key: 'strength', label: isEs ? 'Concentración' : 'Strength', flex: 1.2 },
        { key: 'price', label: `${isEs ? 'Tarifa' : 'Price'} (${currency})`, flex: 1 },
      ]
    : [
        { key: 'sku', label: 'SKU', flex: 1 },
        { key: 'name', label: isEs ? 'Pluma Multidosis' : 'Multi-Dose Pen', flex: 2.4 },
        { key: 'strength', label: isEs ? 'Concentración' : 'Strength', flex: 1.4 },
      ];

  const rows = [];
  let itemIdx = 1;
  for (const p of Array.isArray(products) ? products : []) {
    const variants = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [p];
    for (const v of variants) {
      const conc = v.dosage || v.dose || p.dosage || '—';
      const vol = v.volume || '3 mL';
      const rawPrice = v.wholesalePrice ?? v.price ?? p.wholesalePrice ?? p.price ?? null;
      const priceLabel =
        rawPrice != null && typeof formatPrice === 'function'
          ? formatPrice(rawPrice, currency)
          : rawPrice != null
            ? `${currency} ${rawPrice}`
            : isEs
              ? 'Bajo Pedido'
              : 'On Request';
      rows.push({
        sku: formatAtlasPenSku(v.sku || p.sku, itemIdx++),
        name: String(p.name || p.displayName || 'Peptide Pen'),
        strength: `${conc} (${computePerMlRatio(conc, vol)})`,
        price: priceLabel,
      });
    }
  }

  return { columns, rows };
}

export async function buildAtlasPensDossierPdfBlob(opts = {}) {
  const {
    products = [],
    currency = 'EUR',
    formatPrice,
    isEs = false,
    includePricing = true,
    recipientName = '',
    documentRef = 'ATL-FORM-PEN-2026',
  } = opts;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const { columns, rows } = buildPensScheduleData({
    products,
    currency,
    formatPrice,
    isEs,
    includePricing,
  });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: isEs ? 'Plumas Peptídicas Multidosis U-100' : 'Pre-Filled Multi-Dose Peptide Pens (U-100)',
    subtitle: isEs
      ? 'Cartuchos estériles de 3.0 mL listos para dispensación subcutánea'
      : 'Pre-filled 3.0 mL sterile multi-dose cartridges for SubQ administration',
    documentRef,
    issuedDate,
    tierLabel: includePricing ? `Institutional Schedule (${currency})` : 'Technical Dossier',
    currency,
    scopeNote: `${rows.length} Presentations`,
    supplier: 'Atlas Verified Network',
    accountLabel: recipientName || null,
    columns,
    rows,
    isGuest: !includePricing,
  });

  return renderReactPdfBlob(docEl);
}

export async function generateAtlasPensDossierPdf(opts = {}) {
  const blob = await buildAtlasPensDossierPdfBlob(opts);
  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: 'Pre-Filled Multi-Dose Peptide Pens (U-100)',
    subtitle: 'Atlas Health Services',
    issuedDate: new Date().toISOString().slice(0, 10),
    ...buildPensScheduleData(opts),
  });
  await downloadReactPdfBlob(docEl, opts.fileName || 'Atlas_Peptide_Pens_Dossier.pdf');
  return blob;
}
