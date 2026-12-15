import React from 'react';
import { resolveCasForPeptide } from '@/lib/pdf/peptideScientificResolver';
import { AtlasPriceScheduleDocument, renderReactPdfBlob } from '../../pdf/index.js';

export function parsePeptideBlendDisplay(productName = '', rawDose = '') {
  const nameStr = String(productName || '').trim();
  const doseStr = String(rawDose || '').trim();
  const upperName = nameStr.toUpperCase();

  if (upperName.startsWith('GLOW')) {
    const mainTitle = 'GLOW Blend (3-Peptide Stack)';
    const primaryDose = '70 mg Total';
    return {
      isBlend: true,
      mainTitle,
      titleLine: mainTitle,
      compositionLine: 'BPC-157 (10 mg) + TB-500 (10 mg) + GHK-Cu (50 mg)',
      primaryDose,
      dosageMain: primaryDose,
      subDose: '10 / 10 / 50 mg',
    };
  }

  if (upperName.startsWith('KLOW')) {
    const mainTitle = 'KLOW Blend (4-Peptide Stack)';
    const primaryDose = '80 mg Total';
    return {
      isBlend: true,
      mainTitle,
      titleLine: mainTitle,
      compositionLine: 'BPC-157 (10 mg) + TB-500 (10 mg) + GHK-Cu (50 mg) + KPV (10 mg)',
      primaryDose,
      dosageMain: primaryDose,
      subDose: '10 / 10 / 50 / 10 mg',
    };
  }

  const parenMatch = nameStr.match(/^([^(]+)\(([^)]+)\)$/);
  const doseParts = doseStr.split(/[+·/]/).map((s) => s.trim()).filter(Boolean);

  if (parenMatch && doseParts.length > 1) {
    const baseTitle = parenMatch[1].trim();
    const innerIngredients = parenMatch[2].split(/[/+]/).map((s) => s.trim()).filter(Boolean);
    const paired = innerIngredients.map((ing, i) => (doseParts[i] ? `${ing} (${doseParts[i]})` : ing)).join(' + ');
    const numericSum = doseParts.reduce((acc, part) => {
      const m = part.match(/(\d+(?:\.\d+)?)\s*mg/i);
      return m ? acc + parseFloat(m[1]) : acc;
    }, 0);
    const primaryDose = numericSum > 0 ? `${numericSum} mg Total` : doseParts.join(' + ');

    return {
      isBlend: true,
      mainTitle: baseTitle,
      titleLine: baseTitle,
      compositionLine: paired,
      primaryDose,
      dosageMain: primaryDose,
      subDose: doseParts.map((d) => d.replace(/\s*mg/i, '')).join(' / ') + ' mg',
    };
  }

  if (doseParts.length > 1) {
    const numericSum = doseParts.reduce((acc, part) => {
      const m = part.match(/(\d+(?:\.\d+)?)\s*mg/i);
      return m ? acc + parseFloat(m[1]) : acc;
    }, 0);
    const primaryDose = numericSum > 0 ? `${numericSum} mg Total` : doseParts.join(' · ');

    return {
      isBlend: true,
      mainTitle: nameStr,
      titleLine: nameStr,
      compositionLine: null,
      primaryDose,
      dosageMain: primaryDose,
      subDose: doseParts.join(' + '),
    };
  }

  return {
    isBlend: false,
    mainTitle: nameStr,
    titleLine: nameStr,
    compositionLine: null,
    primaryDose: doseStr || '-',
    dosageMain: doseStr || '-',
    subDose: null,
  };
}

export function resolveCasForPdf(productName = '', rowCas = null) {
  return resolveCasForPeptide(productName, rowCas);
}

export function buildPeptidesScheduleData({
  products = [],
  currency = 'EUR',
  formatPrice,
  isEs = false,
  includePricing = true,
} = {}) {
  const columns = includePricing
    ? [
        { key: 'name', label: isEs ? 'Péptido / Compuesto' : 'Peptide / Compound', flex: 2.1 },
        { key: 'dosage', label: isEs ? 'Dosis' : 'Strength', flex: 1.1 },
        { key: 'cas', label: 'CAS', flex: 1 },
        { key: 'price', label: `${isEs ? 'Tarifa' : 'Price'} (${currency})`, flex: 1 },
      ]
    : [
        { key: 'name', label: isEs ? 'Péptido / Compuesto' : 'Peptide / Compound', flex: 2.3 },
        { key: 'dosage', label: isEs ? 'Dosis' : 'Strength', flex: 1.2 },
        { key: 'cas', label: 'CAS', flex: 1.1 },
      ];

  const rows = [];
  for (const p of Array.isArray(products) ? products : []) {
    const variants = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [p];
    for (const v of variants) {
      const parsed = parsePeptideBlendDisplay(p.name || p.displayName || 'Peptide', v.dosage || v.dose || p.dosage || '');
      const cas = resolveCasForPdf(p.name || '', p.casNumber || p.cas);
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
        name: parsed.mainTitle,
        dosage: parsed.compositionLine ? `${parsed.primaryDose} (${parsed.compositionLine})` : parsed.primaryDose,
        cas: cas || '—',
        price: priceLabel,
      });
    }
  }

  return { columns, rows };
}

/**
 * Generates standalone Vol. I A4 Formulary PDF Blob via AtlasPdfKit.
 */
export async function buildPeptidesPriceSchedulePdfBlob(opts = {}) {
  const {
    products = [],
    currency = 'EUR',
    formatPrice,
    isEs = false,
    includePricing = true,
    recipientName = '',
    documentRef = 'ATL-FORM-PEP-2026',
  } = opts;
  const issuedDate = new Date().toISOString().slice(0, 10);
  const { columns, rows } = buildPeptidesScheduleData({
    products,
    currency,
    formatPrice,
    isEs,
    includePricing,
  });

  const docEl = React.createElement(AtlasPriceScheduleDocument, {
    title: isEs ? 'Péptidos Bioactivos Liofilizados' : 'Lyophilized Bioactive Peptides',
    subtitle: isEs
      ? 'Formulario, perfiles moleculares (CAS) y disponibilidad de presentaciones'
      : 'Formulary, molecular CAS profiles, and presentation availability',
    documentRef,
    issuedDate,
    tierLabel: includePricing ? `Institutional Schedule (${currency})` : 'Scientific Dossier',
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
