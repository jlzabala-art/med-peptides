/**
 * pdfmeLabelRenderer.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Exact-millimeter declarative thermal/A4 label generator powered by @pdfme/generator.
 * Replaces manual coordinate drawing with JSON schemas in mm (text + native QR).
 */

import { scrubSupplierText } from '../lib/supplierSanitizer.js';

const BASE_URL = 'https://www.atlashealth-services.com';

function stripRegulatoryWords(text) {
  return String(text || '')
    .replace(/\bclinical\b/gi, '')
    .replace(/\beu\s*gmp\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isMultiActiveDosage(dosage) {
  const str = String(dosage || '');
  if (/\+/.test(str)) return true;
  const matches = str.match(/\d+(?:\.\d+)?\s*(?:mg|mcg|µg|ug|iu)\b/gi);
  return Array.isArray(matches) && matches.length > 1;
}

function isValidSingleCas(casNumber, isBlend) {
  if (isBlend) return false;
  const raw = String(casNumber || '').trim();
  if (!raw) return false;
  if (/mixed|n\/a|various|blend|multiple|none|null|undefined/i.test(raw)) return false;
  return /\d{2,7}-\d{2}-\d/.test(raw);
}

/**
 * Pure, deterministic builder for all vial / pen / nasal / oral label fields.
 * Enforces zero CLINICAL, zero EU GMP, zero supplier leaks, single purity mention,
 * and accurate <= 3.0 mL BAC reconstitution math (with blend & IU/mcg handling).
 */
export function buildVialLabelFields(product = {}, options = {}) {
  const targetVariant = options.targetVariant || product.variants?.[0] || {};
  const rawName = product.name || product.displayName || 'Peptide Product';
  const title = stripRegulatoryWords(scrubSupplierText(String(rawName))) || 'Peptide Product';

  const dosage = stripRegulatoryWords(
    String(options.targetDose || targetVariant.dosage || targetVariant.dose || product.dosage || '10 mg')
  );
  const rawPurity = String(targetVariant.purity || targetVariant.grade || 'HPLC >= 99.0%').trim();
  const cleanPurity = stripRegulatoryWords(rawPurity) || 'HPLC >= 99.0%';

  const rawFormat = String(targetVariant.presentationName || targetVariant.presentation || 'Lyophilized Powder');
  const formatParam = String(
    options.targetFormat || targetVariant.presentation || targetVariant.presentationName || targetVariant.format || ''
  );
  const formatStr = `${formatParam} ${rawFormat}`.toLowerCase();

  const isNasal = /spray|nasal/i.test(formatStr);
  const isPen = !isNasal && /pen|cartridge/i.test(formatStr);
  const isOral = !isNasal && !isPen && /capsule|tablet|oral/i.test(formatStr);
  const isBlend = isMultiActiveDosage(dosage);

  let headerLeft = 'LYOPHILIZED VIAL';
  let formatLabel = 'Lyophilized Powder';
  let dateLine = 'Reconst. Date: _____________   Exp: ___________';
  let storageLine = 'Storage: 2-8 °C after reconstitution · Protect from light';
  let diluentLine = 'Diluent: Ref. 2.0 mL BAC Water (See QR guide)';

  if (isNasal) {
    headerLeft = 'METERED NASAL SPRAY';
    formatLabel = 'Metered Nasal Spray (10 mL)';
    dateLine = 'Date Opened: _____________   Exp: ___________';
    storageLine = 'Storage: 2-8 °C or <25 °C · Discard 45 days after opening';
    diluentLine = 'Actuation: Metered intranasal spray (See QR guide)';
  } else if (isPen) {
    headerLeft = 'MULTI-DOSE PEN';
    formatLabel = 'Multi-Dose Pen (3.0 mL)';
    dateLine = 'First Used: _____________   Exp: ___________';
    storageLine = 'Storage: Refrigerate 2-8 °C · Discard 28 days after first use';
    diluentLine = 'Delivery: Pre-formulated SubQ pen (31G/32G needle)';
  } else if (isOral) {
    headerLeft = 'ORAL FORMULATION';
    formatLabel = 'Oral Solid Formulation';
    dateLine = 'Dispensed: _____________   Exp: ___________';
    storageLine = 'Storage: Store <25 °C · Protect from moisture';
    diluentLine = 'Administration: Oral with water (No reconstitution)';
  } else if (isBlend) {
    diluentLine = 'Diluent: Reconstitute with 3.0 mL BAC Water (See QR guide)';
  } else if (/\b(?:iu|mcg|µg|ug)\b/i.test(dosage)) {
    diluentLine = 'Diluent: Ref. 1.0-2.0 mL BAC Water (See QR guide)';
  } else {
    const mgMatch = String(dosage).match(/(\d+(?:\.\d+)?)\s*mg/i);
    if (mgMatch) {
      const mgVal = parseFloat(mgMatch[1]);
      let volPrimary = 2.0;
      if (mgVal <= 2) volPrimary = 1.0;
      else if (mgVal <= 10) volPrimary = 2.0;
      else volPrimary = 3.0; // Never exceed 3.0 mL for standard vials

      const concPrimary = +(mgVal / volPrimary).toFixed(1);
      const volAlt = volPrimary <= 1.0 ? 2.0 : +(volPrimary / 2).toFixed(1);
      const concAlt = +(mgVal / volAlt).toFixed(1);
      diluentLine = `Diluent: Ref. ${volPrimary.toFixed(1)} mL BAC (${concPrimary} mg/mL) · Alt: ${volAlt.toFixed(1)} mL (${concAlt} mg/mL)`;
    }
  }

  const casNumber = String(product.casNumber || product.cas || '').trim();
  const metaLine = isValidSingleCas(casNumber, isBlend)
    ? `${formatLabel} · CAS: ${casNumber}`
    : formatLabel;

  const rawBatch = String(options.batchNumber || 'AS-BIO-01026');
  const cleanBatchNum = rawBatch
    .replace(/-LOT-/gi, '-MED-')
    .replace(/^RP-LOT-/gi, 'RP-MED-')
    .replace(/^LOT-/gi, 'MED-')
    .replace(/CLIN/gi, 'BIO')
    .trim() || 'AS-BIO-01026';

  const cleanSlug = String(product.slug || product.id || 'product').toLowerCase().trim();
  const qrUrl = options.targetShareUrl || `${BASE_URL}/p/${cleanSlug}`;

  return {
    headerLeft,
    headerRight: options.brandText ? stripRegulatoryWords(options.brandText) : '',
    title,
    doseLine: `Dose: ${dosage}`,
    metaLine,
    dateLine,
    diluentLine,
    storageLine,
    batchLine: `Batch: ${cleanBatchNum} · ${cleanPurity}`,
    qrUrl,
    scanCaption: 'SCAN FOR GUIDE',
  };
}

export function buildPdfmeVialTemplate({ widthMm = 90, heightMm = 38 } = {}) {
  const safeW = Math.max(40, Number(widthMm) || 90);
  const safeH = Math.max(25, Number(heightMm) || 38);
  const padX = 2.8;
  const headerH = 5.0;
  const qrSize = Math.min(22.5, safeH - headerH - 6.5);
  const qrX = safeW - padX - qrSize - 0.5;
  const qrY = headerH + 2.2;
  const contentW = Math.max(20, qrX - padX - 2.2);

  return {
    basePdf: {
      width: safeW,
      height: safeH,
      padding: [0, 0, 0, 0],
    },
    schemas: [
      {
        headerBg: {
          type: 'rectangle',
          position: { x: 0, y: 0 },
          width: safeW,
          height: headerH,
          color: '#003666',
          borderWidth: 0,
          readOnly: true,
        },
        headerLeft: {
          type: 'text',
          position: { x: padX, y: 1.0 },
          width: safeW * 0.52,
          height: 3.4,
          fontSize: 6.4,
          fontColor: '#ffffff',
        },
        headerRight: {
          type: 'text',
          position: { x: safeW * 0.52, y: 1.1 },
          width: safeW * 0.48 - padX,
          height: 3.2,
          fontSize: 5.5,
          alignment: 'right',
          fontColor: '#dbeafe',
        },
        title: {
          type: 'text',
          position: { x: padX, y: headerH + 1.5 },
          width: contentW,
          height: 4.8,
          fontSize: 11.5,
          dynamicFontSize: { min: 7.5, max: 11.5, fit: 'vertical' },
          fontColor: '#0f172a',
        },
        doseLine: {
          type: 'text',
          position: { x: padX, y: headerH + 6.7 },
          width: contentW,
          height: 3.6,
          fontSize: 6.8,
          dynamicFontSize: { min: 4.8, max: 6.8, fit: 'vertical' },
          fontColor: '#0d9488',
        },
        metaLine: {
          type: 'text',
          position: { x: padX, y: headerH + 10.6 },
          width: contentW,
          height: 3.0,
          fontSize: 5.6,
          dynamicFontSize: { min: 4.4, max: 5.6, fit: 'vertical' },
          fontColor: '#64748b',
        },
        divider: {
          type: 'line',
          position: { x: padX, y: headerH + 14.0 },
          width: contentW,
          height: 0.2,
          color: '#e2e8f0',
          readOnly: true,
        },
        dateLine: {
          type: 'text',
          position: { x: padX, y: headerH + 15.0 },
          width: contentW,
          height: 3.0,
          fontSize: 5.3,
          fontColor: '#1e293b',
        },
        diluentLine: {
          type: 'text',
          position: { x: padX, y: headerH + 18.4 },
          width: contentW,
          height: 3.2,
          fontSize: 5.2,
          dynamicFontSize: { min: 4.1, max: 5.2, fit: 'vertical' },
          fontColor: '#1e293b',
        },
        storageLine: {
          type: 'text',
          position: { x: padX, y: headerH + 22.0 },
          width: contentW,
          height: 3.0,
          fontSize: 5.0,
          dynamicFontSize: { min: 4.0, max: 5.0, fit: 'vertical' },
          fontColor: '#64748b',
        },
        batchLine: {
          type: 'text',
          position: { x: padX, y: headerH + 25.4 },
          width: contentW,
          height: 3.2,
          fontSize: 5.3,
          dynamicFontSize: { min: 4.1, max: 5.3, fit: 'vertical' },
          fontColor: '#0f172a',
        },
        qr: {
          type: 'qrcode',
          position: { x: qrX, y: qrY },
          width: qrSize,
          height: qrSize,
        },
        scanCaption: {
          type: 'text',
          position: { x: qrX - 1, y: qrY + qrSize + 0.8 },
          width: qrSize + 2,
          height: 3.0,
          fontSize: 5.0,
          alignment: 'center',
          fontColor: '#003666',
        },
      },
    ],
  };
}

async function loadPdfmeModules() {
  if (typeof window === 'undefined') {
    const { createRequire } = await import(/* webpackIgnore: true */ 'node:module');
    const req = createRequire(import.meta.url);
    const { generate } = req('@pdfme/generator');
    const schemasMod = req('@pdfme/schemas');
    return { generate, ...schemasMod };
  }
  const [{ generate }, schemasMod] = await Promise.all([
    import('@pdfme/generator'),
    import('@pdfme/schemas'),
  ]);
  return { generate, ...schemasMod };
}

/**
 * Generates a PDF Uint8Array for a single vial/pen/nasal/oral label using @pdfme/generator.
 */
export async function renderPdfmeVialLabelBytes(product = {}, options = {}) {
  const { generate, text, barcodes, line, rectangle } = await loadPdfmeModules();

  const fields = buildVialLabelFields(product, options);
  const template = buildPdfmeVialTemplate({
    widthMm: options.widthMm || 90,
    heightMm: options.heightMm || 38,
  });

  const pdfBytes = await generate({
    template,
    inputs: [
      {
        headerBg: '',
        headerLeft: fields.headerLeft,
        headerRight: fields.headerRight,
        title: fields.title,
        doseLine: fields.doseLine,
        metaLine: fields.metaLine,
        divider: '',
        dateLine: fields.dateLine,
        diluentLine: fields.diluentLine,
        storageLine: fields.storageLine,
        batchLine: fields.batchLine,
        qr: fields.qrUrl,
        scanCaption: fields.scanCaption,
      },
    ],
    plugins: {
      text,
      qrcode: barcodes.qrcode,
      line,
      rectangle,
    },
  });

  return pdfBytes;
}

/**
 * Compact 18x18 mm QR-only neutral label template for standard 3 mL peptide vials (Ø 16 mm).
 */
export function buildPdfmeQrOnlyVialTemplate({
  widthMm = 18,
  heightMm = 18,
  qrSizeMm = 14,
} = {}) {
  const safeW = Math.max(12, Number(widthMm) || 18);
  const safeH = Math.max(12, Number(heightMm) || 18);
  const safeQr = Math.min(safeW - 2, safeH - 2, Math.max(10, Number(qrSizeMm) || 14));
  const x = +((safeW - safeQr) / 2).toFixed(2);
  const y = +((safeH - safeQr) / 2).toFixed(2);

  return {
    basePdf: {
      width: safeW,
      height: safeH,
      padding: [0, 0, 0, 0],
    },
    schemas: [
      {
        qr: {
          type: 'qrcode',
          position: { x, y },
          width: safeQr,
          height: safeQr,
        },
      },
    ],
  };
}

/**
 * Generates a 1-page neutral QR-only PDF (18x18 mm by default) sharing the exact same
 * targetShareUrl as renderPdfmeVialLabelBytes.
 */
export async function renderPdfmeQrOnlyVialBytes(product = {}, options = {}) {
  const { generate, barcodes } = await loadPdfmeModules();
  const fields = buildVialLabelFields(product, options);
  const template = buildPdfmeQrOnlyVialTemplate({
    widthMm: options.widthMm || 18,
    heightMm: options.heightMm || 18,
    qrSizeMm: options.qrSizeMm || 14,
  });

  return generate({
    template,
    inputs: [{ qr: fields.qrUrl }],
    plugins: { qrcode: barcodes.qrcode },
  });
}

export function buildPdfmeLabelTemplate({
  widthMm = 75,
  heightMm = 45,
  paddingMm = 3,
} = {}) {
  const safeW = Math.max(20, Number(widthMm) || 75);
  const safeH = Math.max(15, Number(heightMm) || 45);
  const pad = Math.max(1, Number(paddingMm) || 3);
  const qrSize = Math.min(18, Math.max(10, safeH - pad * 2 - 12));
  const textWidth = Math.max(12, safeW - pad * 2 - qrSize - 4);

  return {
    basePdf: {
      width: safeW,
      height: safeH,
      padding: [pad, pad, pad, pad],
    },
    schemas: [
      [
        {
          name: 'title',
          type: 'text',
          position: { x: pad, y: pad },
          width: textWidth,
          height: 6,
          fontSize: 9,
          fontColor: '#003666',
        },
        {
          name: 'patient',
          type: 'text',
          position: { x: pad, y: pad + 7 },
          width: textWidth,
          height: 5,
          fontSize: 8,
          fontColor: '#202124',
        },
        {
          name: 'meta',
          type: 'text',
          position: { x: pad, y: pad + 13 },
          width: textWidth,
          height: Math.max(8, safeH - pad * 2 - 14),
          fontSize: 7,
          fontColor: '#475569',
        },
        {
          name: 'qr',
          type: 'qrcode',
          position: { x: safeW - pad - qrSize, y: pad },
          width: qrSize,
          height: qrSize,
        },
      ],
    ],
  };
}

export async function renderPdfmeLabelBlob(labelData = {}, dimensions = {}) {
  const { generate, text, barcodes } = await loadPdfmeModules();

  const template = buildPdfmeLabelTemplate(dimensions);
  const inputs = [
    {
      title: String(labelData.productName || labelData.title || 'Compounded Formulation'),
      patient: String(labelData.patientName || 'Patient'),
      meta: [
        labelData.rxCode ? `Rx #${labelData.rxCode}` : '',
        labelData.batchNumber ? `Lot: ${labelData.batchNumber}` : '',
        labelData.expiryDate ? `BUD: ${labelData.expiryDate}` : '',
        labelData.storage ? `Storage: ${labelData.storage}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      qr: String(labelData.qrUrl || labelData.verifyUrl || BASE_URL),
    },
  ];

  const pdfBytes = await generate({
    template,
    inputs,
    plugins: { text, qrcode: barcodes.qrcode },
  });
  return new Blob([pdfBytes], { type: 'application/pdf' });
}
