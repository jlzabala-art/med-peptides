/**
 * atlasClinicalFormularyKit.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared Editorial Clinical Formulary & Compendium PDF Engine for Atlas Health Services.
 * Provides a unified, Swiss-clinic / European Pharmacopoeia visual system for:
 *  - Vol. I:  Clinical Lyophilized Peptides (10R Vials)
 *  - Vol. II: Pre-Filled Multi-Dose Peptide Pens (U-100)
 *  - Vol. III: EU GMP Subcutaneous Hormone Pellets & Surgical Trocars
 *  - Master Compendium (3-in-1 bound clinical dossier)
 *
 * Capabilities:
 *  - Full-bleed editorial cover page with optional clinic/physician personalization
 *  - Native vector scientific diagrams (Cold-Chain Flow, U-100 Dial Scale, Zero-Order PK Curve)
 *  - Clinical Modality Decision Matrix (Vials vs. Pens vs. Pellets)
 *  - Embedded real QR codes (via `qrcode`) linking to live interactive monographs
 *  - WinAnsi / Latin-1 sanitization + exact measured-height layout blocks
 *  - Dynamic running footers with "Page X of Y" (skipping cover/back-cover pages)
 */

import QRCode from 'qrcode';
import { FX_RATES_FROM_EUR, CURRENCY_SYMBOLS } from '@/constants/fxRates';
import { SHIPPING_DESTINATIONS } from '@/constants/peptideCategories';

export const FORMULARY_PALETTE = {
  navyDark: [13, 31, 53],       // #0d1f35 — primary editorial cover & header
  navyInset: [7, 19, 33],       // #071321 — header metadata inset
  navyBorder: [34, 59, 92],     // #223b5c — dark card border
  navyMid: [0, 54, 102],        // #003666 — table headers & section titles
  teal: [13, 148, 136],         // #0d9488 — clinical accent
  tealDark: [15, 118, 110],     // #0f766e — deep teal text
  tealSoft: [240, 253, 250],    // #f0fdfa — subtle clinical tint
  iceBlue: [186, 230, 253],     // #bae6fd — eyebrow on dark
  slate900: [15, 23, 42],       // #0f172a — primary ink
  slate700: [51, 65, 85],       // #334155 — secondary ink
  slate500: [100, 116, 139],    // #64748b — muted labels
  slate400: [148, 163, 184],    // #94a3b8 — footer ink
  border: [226, 232, 240],      // #e2e8f0 — hairline rules
  surface: [248, 250, 252],     // #f8fafc — card background
  catBg: [236, 242, 249],       // #ecf2f9 — category banner fill
  roseMuted: [190, 18, 60],     // #be123c — peak-and-trough contrast line
  white: [255, 255, 255],
};

/**
 * Sanitizes Unicode strings to clean WinAnsi / Latin-1 compatible text
 * so jsPDF built-in fonts never render corrupted glyphs.
 */
export function sanitizePdfText(input = '') {
  return String(input ?? '')
    .replace(/10⁻⁶/g, '10^-6')
    .replace(/⁻⁶/g, '^-6')
    .replace(/17β/g, '17-beta')
    .replace(/β/g, 'beta')
    .replace(/α/g, 'alpha')
    .replace(/γ/g, 'gamma')
    .replace(/κ/g, 'k')
    .replace(/μ/g, 'mc')
    .replace(/½/g, '1/2')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/×/g, 'x')
    .replace(/[–—]/g, '-')
    .replace(/→/g, '->')
    .replace(/™/g, 'TM')
    .replace(/®/g, '')
    .replace(/[✓✔]/g, '')
    .replace(/[⚠⚡]/g, '!')
    .replace(/[•●▪]/g, '·')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+]/g, ']')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Ensures generous, legible spacing between currency symbol/code and numeric amount
 * across jsPDF Helvetica bold/regular fonts (e.g. "€ 170.34", "$ 65.00", "AED 239.52").
 */
export function formatPdfMoney(val, currencySymbol = '$', customFormatter = null) {
  // jsPDF's built-in Helvetica WinAnsi glyph width for '€' under-advances by ~1.5 spaces,
  // causing '€123' and even '€ 123' to collide visually unless 3 spaces are preserved after sanitizePdfText.
  const applyCurrencySpacing = (raw) => {
    const clean = sanitizePdfText(raw);
    return clean
      .replace(/(€)\s*(?=-?\d)/g, '$1   ')
      .replace(/([$£])\s*(?=-?\d)/g, '$1  ')
      .replace(/\b(AED|USD|EUR)\s*(?=-?\d)/gi, (_, code) => `${code.toUpperCase()} `);
  };

  if (typeof customFormatter === 'function') {
    try {
      const rawStr = customFormatter(val);
      if (rawStr !== null && rawStr !== undefined && String(rawStr).trim() !== '') {
        return applyCurrencySpacing(rawStr);
      }
    } catch {
      /* fallback */
    }
  }
  const num = Number(val || 0);
  const sym = sanitizePdfText(currencySymbol || '$').trim();
  const formattedNum = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return applyCurrencySpacing(`${sym}${formattedNum}`);
}

/**
 * Normalizes any SKU/code to Atlas Health Services institutional nomenclature,
 * stripping internal supplier identifiers.
 */
export function formatAtlasFormularyCode(rawCode = '', prefix = 'ATL', index = 1) {
  const cleaned = String(rawCode || '').trim();
  if (!cleaned) return `${prefix}-${String(index).padStart(2, '0')}`;
  if (/pharm|lotus|nplab|dn-/i.test(cleaned)) {
    return `${prefix}-${String(index).padStart(2, '0')}`;
  }
  return sanitizePdfText(cleaned).slice(0, 20);
}

/**
 * Generates a crisp Navy-on-White PNG Data URL QR code for embedding in jsPDF.
 * Returns null gracefully if QR generation fails in any environment.
 */
export async function generateQrDataUrl(url = 'https://www.atlashealth-services.com') {
  try {
    return await QRCode.toDataURL(String(url), {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0d1f35',
        light: '#ffffff',
      },
    });
  } catch {
    return null;
  }
}

/**
 * Draws a full-bleed Swiss-clinic editorial cover page (A4 Portrait).
 * Supports optional recipient personalization ("Prepared exclusively for..."),
 * serif display title, key analytical pillars, and an optional QR verification card.
 */
export function drawFullBleedEditorialCover(
  doc,
  {
    collectionTag = 'ATLAS CLINICAL FORMULARY COLLECTION',
    volumeLabel = 'VOLUME I · CLINICAL MONOGRAPH',
    title = 'Clinical Formulary',
    subtitle = '',
    recipientName = '',
    documentRef = 'ATL-FORM-2026',
    issuedDate = new Date().toISOString().slice(0, 10),
    editionLabel = 'SCIENTIFIC DOSSIER',
    pillars = [],
    qrDataUrl = null,
    qrUrlLabel = 'atlashealth-services.com',
    isEs = false,
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  // Full-bleed dark navy canvas
  doc.setFillColor(...FORMULARY_PALETTE.navyDark);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Subtle geometric architectural accent lines (Swiss editorial motif)
  doc.setDrawColor(26, 52, 84);
  doc.setLineWidth(0.3);
  doc.line(18, 0, 18, pageH);
  doc.line(0, 44, pageW, 44);
  doc.line(0, pageH - 48, pageW, pageH - 48);

  // Left vertical teal spine bar
  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(0, 0, 4.2, pageH, 'F');

  // Top Eyebrow & Volume Pill
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text(sanitizePdfText(collectionTag).toUpperCase(), 24, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...FORMULARY_PALETTE.slate400);
  doc.text(sanitizePdfText(editionLabel).toUpperCase(), 24, 30.5);

  // Top-Right Reference Stamp
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text(`REF: ${sanitizePdfText(documentRef)}`, pageW - 18, 24, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...FORMULARY_PALETTE.slate400);
  doc.text(`${isEs ? 'Emisión' : 'Issued'}: ${sanitizePdfText(issuedDate)}`, pageW - 18, 30.5, { align: 'right' });

  // Volume Label Badge
  const volText = sanitizePdfText(volumeLabel).toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const volW = Math.min(doc.getTextWidth(volText) + 10, pageW - 44);
  doc.setFillColor(...FORMULARY_PALETTE.navyInset);
  doc.setDrawColor(...FORMULARY_PALETTE.teal);
  doc.setLineWidth(0.35);
  doc.roundedRect(24, 62, volW, 8.2, 1.5, 1.5, 'FD');
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text(volText, 29, 67.4);

  // Editorial Display Title (Serif Times Bold for medical journal authority)
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  const titleLines = doc.splitTextToSize(sanitizePdfText(title), pageW - 44).slice(0, 3);
  doc.text(titleLines, 24, 88, { lineHeightFactor: 1.18 });

  const afterTitleY = 88 + titleLines.length * 10.6;

  // Teal Accent Rule
  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(24, afterTitleY + 2, 34, 1.2, 'F');

  // Subtitle
  let curY = afterTitleY + 12;
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.2);
    doc.setTextColor(203, 213, 225);
    const subLines = doc.splitTextToSize(sanitizePdfText(subtitle), pageW - 44).slice(0, 4);
    doc.text(subLines, 24, curY, { lineHeightFactor: 1.42 });
    curY += subLines.length * 5.2 + 8;
  }

  // Optional Recipient Personalization Card ("Prepared exclusively for...")
  const cleanRecipient = sanitizePdfText(recipientName || '');
  if (cleanRecipient) {
    const recCardY = Math.max(curY + 4, 152);
    const recCardW = pageW - 44;
    const recCardH = 24;
    doc.setFillColor(...FORMULARY_PALETTE.navyInset);
    doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
    doc.setLineWidth(0.35);
    doc.roundedRect(24, recCardY, recCardW, recCardH, 2.0, 2.0, 'FD');

    doc.setFillColor(...FORMULARY_PALETTE.teal);
    doc.rect(24, recCardY + 1, 1.4, recCardH - 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
    doc.text(
      isEs ? 'PREPARADO EXCLUSIVAMENTE PARA' : 'PREPARED EXCLUSIVELY FOR',
      30,
      recCardY + 8.0
    );

    doc.setFont('times', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    const recLine = doc.splitTextToSize(cleanRecipient, recCardW - 14)[0] || '';
    doc.text(recLine, 30, recCardY + 17.5);
  }

  // Clinical / Analytical Pillars Strip (3 cards above bottom band)
  const resolvedPillars =
    pillars.length > 0
      ? pillars.slice(0, 3)
      : [
          {
            k: isEs ? 'PUREZA ANALÍTICA' : 'ANALYTICAL PURITY',
            v: '>= 99.0% - 99.5% HPLC',
          },
          {
            k: isEs ? 'TRAZABILIDAD' : 'BATCH TRACEABILITY',
            v: isEs ? 'Certificado CoA por lote' : 'Lot-Specific CoA Release',
          },
          {
            k: isEs ? 'DESTINATARIO' : 'INTENDED AUDIENCE',
            v: isEs ? 'Médicos y Clínicas' : 'Licensed Physicians & Clinics',
          },
        ];

  const pillarY = pageH - 76;
  const pGap = 4;
  const pW = (pageW - 44 - pGap * (resolvedPillars.length - 1)) / resolvedPillars.length;
  resolvedPillars.forEach((p, idx) => {
    const px = 24 + idx * (pW + pGap);
    doc.setFillColor(...FORMULARY_PALETTE.navyInset);
    doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
    doc.setLineWidth(0.25);
    doc.roundedRect(px, pillarY, pW, 18, 1.6, 1.6, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...FORMULARY_PALETTE.slate400);
    doc.text(sanitizePdfText(p.k).toUpperCase().slice(0, 28), px + 3.5, pillarY + 6.4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    const pv = doc.splitTextToSize(sanitizePdfText(p.v), pW - 7)[0] || '';
    doc.text(pv, px + 3.5, pillarY + 13.0);
  });

  // Bottom Institutional Band + Real QR Verification
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.0);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text('ATLAS HEALTH SERVICES', 24, pageH - 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...FORMULARY_PALETTE.slate400);
  doc.text(
    isEs
      ? 'División de Farmacología Clínica y Formulación de Precisión'
      : 'Clinical Pharmacology & Precision Compounding Division',
    24,
    pageH - 25.5
  );
  doc.text(
    isEs
      ? 'Documento técnico-científico · Uso exclusivo para profesionales sanitarios autorizados.'
      : 'Scientific & technical dossier · For licensed healthcare professionals and clinical institutions only.',
    24,
    pageH - 19.5
  );

  if (qrDataUrl) {
    const qrSize = 23;
    const qrX = pageW - 18 - qrSize;
    const qrY = pageH - 40;
    doc.setFillColor(...FORMULARY_PALETTE.white);
    doc.roundedRect(qrX - 1.5, qrY - 1.5, qrSize + 3, qrSize + 3, 1.5, 1.5, 'F');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
    doc.text(
      isEs ? 'Monografías digitales' : 'Interactive monographs',
      qrX + qrSize / 2,
      qrY + qrSize + 4.8,
      { align: 'center' }
    );
    doc.setTextColor(...FORMULARY_PALETTE.slate400);
    doc.text(sanitizePdfText(qrUrlLabel).slice(0, 36), qrX + qrSize / 2, qrY + qrSize + 8.0, {
      align: 'center',
    });
  }
}

/**
 * Draws the unified dark-navy editorial header band (Page 1 of a volume).
 * Returns the next safe Y coordinate below the header.
 */
export function drawEditorialCoverHeader(
  doc,
  {
    eyebrow = 'ATLAS HEALTH SERVICES · CLINICAL FORMULARY',
    title = 'Clinical Formulary',
    subtitle = '',
    documentRef = 'ATL-FORM-2026',
    issuedDate = new Date().toISOString().slice(0, 10),
    editionLabel = 'INSTITUTIONAL EDITION',
    audienceLabel = 'Licensed Healthcare Professionals',
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const headerH = 31;

  doc.setFillColor(...FORMULARY_PALETTE.navyDark);
  doc.rect(0, 0, pageW, headerH, 'F');

  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(0, headerH, pageW, 1.2, 'F');

  const boxW = 62;
  const boxX = pageW - 12 - boxW;
  const boxY = 4.5;
  const boxH = 22;

  doc.setFillColor(...FORMULARY_PALETTE.navyInset);
  doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.9);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  const edText = doc.splitTextToSize(sanitizePdfText(editionLabel).toUpperCase(), boxW - 6.4)[0] || '';
  doc.text(edText, boxX + 3.2, boxY + 4.8);

  doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
  doc.setLineWidth(0.2);
  doc.line(boxX + 3.2, boxY + 6.6, boxX + boxW - 3.2, boxY + 6.6);

  const metaRows = [
    ['REF:', sanitizePdfText(documentRef)],
    ['DATE:', sanitizePdfText(issuedDate)],
    ['SCOPE:', sanitizePdfText(audienceLabel)],
  ];
  metaRows.forEach(([k, v], i) => {
    const ry = boxY + 10.6 + i * 4.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.0);
    doc.setTextColor(...FORMULARY_PALETTE.slate400);
    doc.text(k, boxX + 3.2, ry);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...FORMULARY_PALETTE.white);
    const valClipped = doc.splitTextToSize(v, boxW - 18)[0] || '';
    doc.text(valClipped, boxX + 14.5, ry);
  });

  const maxLeftW = boxX - 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text(sanitizePdfText(eyebrow).toUpperCase(), 12, 8.2);

  doc.setFont('times', 'bold');
  doc.setFontSize(13.2);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  const titleLines = doc.splitTextToSize(sanitizePdfText(title), maxLeftW).slice(0, 2);
  doc.text(titleLines, 12, 14.8, { lineHeightFactor: 1.1 });

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    doc.setTextColor(220, 230, 242);
    const subY = titleLines.length > 1 ? 23.6 : 21.2;
    const subMaxLines = titleLines.length > 1 ? 1 : 2;
    const subLines = doc.splitTextToSize(sanitizePdfText(subtitle), maxLeftW).slice(0, subMaxLines);
    doc.text(subLines, 12, subY, { lineHeightFactor: 1.3 });
  }

  return headerH + 5;
}

/**
 * Draws a 4-card analytical/pharmaceutical standards strip (replaces commercial KPIs).
 */
export function drawAnalyticalSpecStrip(doc, { startY = 36, specs = [] } = {}) {
  const valid = (specs || []).filter((s) => s && s.label && s.value);
  if (!valid.length) return startY;

  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const gap = 3;
  const count = Math.min(valid.length, 4);
  const totalW = pageW - marginX * 2;
  const cardW = (totalW - gap * (count - 1)) / count;
  const cardH = 15.5;

  valid.slice(0, 4).forEach((item, idx) => {
    const x = marginX + idx * (cardW + gap);

    doc.setFillColor(...FORMULARY_PALETTE.surface);
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, startY, cardW, cardH, 1.4, 1.4, 'FD');

    const accent = item.accent || (idx % 2 === 0 ? FORMULARY_PALETTE.navyMid : FORMULARY_PALETTE.teal);
    doc.setFillColor(...accent);
    doc.rect(x + 0.6, startY + 0.2, cardW - 1.2, 0.9, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(sanitizePdfText(item.label).toUpperCase().slice(0, 28), x + 2.8, startY + 4.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...FORMULARY_PALETTE.navyDark);
    const valLine = doc.splitTextToSize(sanitizePdfText(item.value), cardW - 5.6)[0] || '';
    doc.text(valLine, x + 2.8, startY + 9.6);

    if (item.sub) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.8);
      doc.setTextColor(...FORMULARY_PALETTE.slate700);
      const subLine = doc.splitTextToSize(sanitizePdfText(item.sub), cardW - 5.6)[0] || '';
      doc.text(subLine, x + 2.8, startY + 13.4);
    }
  });

  return startY + cardH + 4;
}

/**
 * Draws a measured-height editorial scientific brief box with left clinical accent bar.
 */
export function drawEditorialBriefBox(
  doc,
  {
    startY = 55,
    title = '',
    paragraphs = [],
    columns = null,
    accentColor = FORMULARY_PALETTE.teal,
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const innerX = marginX + 4.5;
  const innerW = boxW - 7.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);

  let contentH = 0;
  const measuredParagraphs = [];

  if (title) {
    contentH += 5.2;
  }

  if (Array.isArray(paragraphs) && paragraphs.length > 0) {
    paragraphs.forEach((p) => {
      const lines = doc.splitTextToSize(sanitizePdfText(p), innerW);
      measuredParagraphs.push(lines);
      contentH += lines.length * 3.3 + 1.4;
    });
  }

  let measuredCols = null;
  if (Array.isArray(columns) && columns.length === 2) {
    const colW = (innerW - 6) / 2;
    measuredCols = columns.map((col) => {
      const header = sanitizePdfText(col.heading || '');
      const bullets = (col.items || []).map((it) => doc.splitTextToSize(`· ${sanitizePdfText(it)}`, colW));
      const h = (header ? 4.0 : 0) + bullets.reduce((acc, b) => acc + b.length * 3.15 + 0.9, 0);
      return { header, bullets, h };
    });
    contentH += Math.max(measuredCols[0].h, measuredCols[1].h) + 1.5;
  }

  const boxH = contentH + 5.2;

  doc.setFillColor(...FORMULARY_PALETTE.surface);
  doc.setDrawColor(...FORMULARY_PALETTE.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, startY, boxW, boxH, 1.4, 1.4, 'FD');

  doc.setFillColor(...accentColor);
  doc.rect(marginX, startY + 0.6, 1.4, boxH - 1.2, 'F');

  let curY = startY + 4.8;

  if (title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...FORMULARY_PALETTE.navyMid);
    doc.text(sanitizePdfText(title), innerX, curY);
    curY += 4.6;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.slate700);
  measuredParagraphs.forEach((lines) => {
    doc.text(lines, innerX, curY, { lineHeightFactor: 1.32 });
    curY += lines.length * 3.3 + 1.4;
  });

  if (measuredCols) {
    const colW = (innerW - 6) / 2;
    measuredCols.forEach((col, cIdx) => {
      const cx = innerX + cIdx * (colW + 6);
      let cy = curY + 0.5;
      if (col.header) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...FORMULARY_PALETTE.navyDark);
        doc.text(col.header, cx, cy);
        cy += 3.8;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.7);
      doc.setTextColor(...FORMULARY_PALETTE.slate700);
      col.bullets.forEach((lines) => {
        doc.text(lines, cx, cy, { lineHeightFactor: 1.28 });
        cy += lines.length * 3.15 + 0.9;
      });
    });
  }

  return startY + boxH + 4;
}

/**
 * Vector Diagram 1 (Vol. I — Peptides):
 * 3-Stage Cold-Chain, Reconstitution & Analytical Stability Flow.
 */
export function drawPeptideStabilityDiagram(doc, { startY = 30, isEs = false } = {}) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const boxH = 34;

  const y = ensurePageSpace(doc, startY, boxH + 4, 16);

  doc.setFillColor(...FORMULARY_PALETTE.white);
  doc.setDrawColor(...FORMULARY_PALETTE.border);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, boxW, boxH, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.navyMid);
  doc.text(
    isEs
      ? 'DIAGRAMA FARMACOTÉCNICO · ESTABILIDAD Y CADENA DE FRÍO (VIALES 10R LIOFILIZADOS)'
      : 'PHARMACOTECHNICAL WORKFLOW · LYOPHILIZED 10R STABILITY & RECONSTITUTION',
    marginX + 4,
    y + 5.2
  );

  const stages = isEs
    ? [
        { num: '01', title: 'Liofilizado Estabilizado', metric: '-20 °C (Largo plazo)', sub: 'Vial 10R USP Tipo I · >=99.0% HPLC' },
        { num: '02', title: 'Reconstitución Estéril', metric: 'Agua Bacteriostática USP', sub: 'Inyección lenta por pared · Sin agitar' },
        { num: '03', title: 'Solución en Consulta', metric: '2 - 8 °C · 28-30 días', sub: 'Proteger de luz · Uso aséptico' },
      ]
    : [
        { num: '01', title: 'Lyophilized Cake', metric: '-20 °C (Long-Term)', sub: '10R USP Type I Glass · >=99.0% HPLC' },
        { num: '02', title: 'Sterile Reconstitution', metric: 'USP Bacteriostatic Water', sub: 'Slow wall injection · Swirl gently' },
        { num: '03', title: 'Reconstituted Solution', metric: '2 - 8 °C · 28-30 days', sub: 'Protect from light · Aseptic draw' },
      ];

  const cardW = 54;
  const cardH = 21.5;
  const gap = (boxW - 8 - cardW * 3) / 2;
  const cardY = y + 8.5;

  stages.forEach((st, i) => {
    const cx = marginX + 4 + i * (cardW + gap);
    doc.setFillColor(...(i === 1 ? FORMULARY_PALETTE.tealSoft : FORMULARY_PALETTE.surface));
    doc.setDrawColor(...(i === 1 ? FORMULARY_PALETTE.teal : FORMULARY_PALETTE.border));
    doc.setLineWidth(0.25);
    doc.roundedRect(cx, cardY, cardW, cardH, 1.4, 1.4, 'FD');

    doc.setFillColor(...(i === 1 ? FORMULARY_PALETTE.teal : FORMULARY_PALETTE.navyDark));
    doc.roundedRect(cx + 2.5, cardY + 2.5, 7.5, 5.0, 0.8, 0.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    doc.text(st.num, cx + 6.25, cardY + 6.0, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...FORMULARY_PALETTE.navyDark);
    doc.text(st.title, cx + 11.8, cardY + 6.0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...FORMULARY_PALETTE.tealDark);
    doc.text(st.metric, cx + 2.8, cardY + 13.0);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.0);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(st.sub, cx + 2.8, cardY + 18.0);

    // Connector arrow between stages
    if (i < 2) {
      const ax1 = cx + cardW + 1.2;
      const ax2 = cx + cardW + gap - 1.2;
      const ay = cardY + cardH / 2;
      doc.setDrawColor(...FORMULARY_PALETTE.teal);
      doc.setLineWidth(0.45);
      doc.line(ax1, ay, ax2, ay);
      doc.setFillColor(...FORMULARY_PALETTE.teal);
      doc.triangle(ax2, ay, ax2 - 2.0, ay - 1.2, ax2 - 2.0, ay + 1.2, 'F');
    }
  });

  return y + boxH + 4;
}

/**
 * Vector Diagram 2 (Vol. II — Multi-Dose Pens):
 * Precision Mechanical Pen Click-Dial Scale (1 click = 0.01 mL · 0-60 clicks per turn · 300 clicks / 3.0 mL).
 */
export function drawPenDialDiagram(doc, { startY = 30, isEs = false } = {}) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const boxH = 34;

  const y = ensurePageSpace(doc, startY, boxH + 4, 16);

  doc.setFillColor(...FORMULARY_PALETTE.white);
  doc.setDrawColor(...FORMULARY_PALETTE.border);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, boxW, boxH, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.navyMid);
  doc.text(
    isEs
      ? 'ESCALA VOLUMÉTRICA DEL DIAL MECÁNICO · CALIBRACIÓN ESTÁNDAR (1 CLIC = 0.01 mL · MÁX. 60 CLICS/GIRO)'
      : 'MECHANICAL PEN CLICK-DIAL SCALE · VOLUMETRIC CALIBRATION (1 CLICK = 0.01 mL · MAX 60 CLICKS/TURN)',
    marginX + 4,
    y + 5.2
  );

  // Horizontal precision ruler track (0 -> 60 clicks single turn -> 100 clicks = 1.00 mL ref)
  const trackX = marginX + 10;
  const trackW = boxW - 20;
  const trackY = y + 17.5;

  doc.setFillColor(...FORMULARY_PALETTE.surface);
  doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(trackX, trackY - 3.2, trackW, 6.4, 1.5, 1.5, 'FD');

  // Highlighted standard single-injection clinical dosing band (10 - 30 clicks)
  const bandX = trackX + trackW * 0.10;
  const bandW = trackW * 0.20;
  doc.setFillColor(...FORMULARY_PALETTE.tealSoft);
  doc.rect(bandX, trackY - 2.9, bandW, 5.8, 'F');

  // Tick marks every 5 clicks
  for (let c = 0; c <= 100; c += 5) {
    const tx = trackX + (trackW * c) / 100;
    const isMajor = c % 25 === 0 || c === 10 || c === 60;
    const tickTop = isMajor ? trackY - 3.2 : trackY - 1.5;
    doc.setDrawColor(...(c === 60 ? FORMULARY_PALETTE.tealDark : isMajor ? FORMULARY_PALETTE.navyDark : FORMULARY_PALETTE.slate400));
    doc.setLineWidth(isMajor ? 0.45 : 0.2);
    doc.line(tx, tickTop, tx, trackY + 3.2);
  }

  // Labels for key calibration stops
  const stops = [
    { c: 0, label: '0', ml: '0.00 mL' },
    { c: 10, label: '10 cl', ml: '0.10 mL', accent: true },
    { c: 25, label: '25 cl', ml: '0.25 mL', accent: true },
    { c: 50, label: '50 cl', ml: '0.50 mL' },
    { c: 60, label: isEs ? '60 cl (Máx)' : '60 cl (Max)', ml: '0.60 mL', accent: true },
    { c: 100, label: '100 cl', ml: '1.00 mL' },
  ];

  stops.forEach((st) => {
    const tx = trackX + (trackW * st.c) / 100;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...(st.accent ? FORMULARY_PALETTE.tealDark : FORMULARY_PALETTE.navyDark));
    doc.text(st.label, tx, trackY - 5.0, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.0);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(st.ml, tx, trackY + 7.2, { align: 'center' });
  });

  // Footer note inside diagram
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.1);
  doc.setTextColor(...FORMULARY_PALETTE.slate700);
  doc.text(
    isEs
      ? 'Fórmula universal: Dosis (mg) = [Concentración (mg/mL)] x [Clics x 0.01 mL]   ·   Cartucho 3.0 mL = 300 clics nominales.'
      : 'Universal formula: Active Dose (mg) = [Concentration (mg/mL)] x [Clicks x 0.01 mL]   ·   3.0 mL Cartridge = 300 nominal clicks.',
    marginX + boxW / 2,
    y + 30.8,
    { align: 'center' }
  );

  return y + boxH + 4;
}

export const drawPenDialU100Diagram = drawPenDialDiagram;

/**
 * Vector Diagram 3 (Vol. III — Pellets):
 * Pharmacokinetic Release Curve comparing Zero-Order Subcutaneous Pellet Plateau
 * against Peak-and-Trough Oral/Injectable fluctuations over 6 months.
 */
export function drawPelletZeroOrderCurveDiagram(doc, { startY = 30, isEs = false } = {}) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const boxH = 48;

  const y = ensurePageSpace(doc, startY, boxH + 4, 16);

  doc.setFillColor(...FORMULARY_PALETTE.white);
  doc.setDrawColor(...FORMULARY_PALETTE.border);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, boxW, boxH, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.navyMid);
  doc.text(
    isEs
      ? 'PERFIL FARMACOCINÉTICO · LIBERACIÓN DE ORDEN CERO (PELLET EU GMP) VS. PICOS Y VALLES'
      : 'PHARMACOKINETIC PROFILE · ZERO-ORDER SUBCUTANEOUS PELLET VS. PEAK-AND-TROUGH THERAPY',
    marginX + 4,
    y + 5.0
  );

  // Legend positioned cleanly on row 2 (never collides with title)
  const legY = y + 9.2;
  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(marginX + 4, legY - 1.6, 5.5, 1.4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(...FORMULARY_PALETTE.tealDark);
  doc.text(isEs ? 'Pellet EU GMP (Orden Cero)' : 'EU GMP Pellet (Zero-Order)', marginX + 11, legY);

  doc.setFillColor(...FORMULARY_PALETTE.roseMuted);
  doc.rect(marginX + 62, legY - 1.6, 5.5, 1.2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...FORMULARY_PALETTE.slate500);
  doc.text(isEs ? 'Vía Oral / Inyectable (Picos y Valles)' : 'Oral / Injectable (Peak & Trough)', marginX + 69, legY);

  // Plot region
  const plotX = marginX + 18;
  const plotY = y + 13.5;
  const plotW = boxW - 26;
  const plotH = 25;

  // Shaded Physiological Target Window
  doc.setFillColor(...FORMULARY_PALETTE.tealSoft);
  doc.rect(plotX, plotY + plotH * 0.25, plotW, plotH * 0.36, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(...FORMULARY_PALETTE.tealDark);
  doc.text(
    isEs ? 'VENTANA SÉRICA FISIOLÓGICA OBJETIVO' : 'PHYSIOLOGICAL TARGET SERUM WINDOW',
    plotX + plotW - 2,
    plotY + plotH * 0.34,
    { align: 'right' }
  );

  // Axes
  doc.setDrawColor(...FORMULARY_PALETTE.slate400);
  doc.setLineWidth(0.3);
  doc.line(plotX, plotY, plotX, plotY + plotH); // Y axis
  doc.line(plotX, plotY + plotH, plotX + plotW, plotY + plotH); // X axis

  // Y axis label
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.6);
  doc.setTextColor(...FORMULARY_PALETTE.slate500);
  doc.text(isEs ? 'Nivel' : 'Serum', marginX + 4, plotY + 6);
  doc.text(isEs ? 'Sérico' : 'Level', marginX + 4, plotY + 9.2);

  // X axis labels (Months 0..6)
  for (let m = 0; m <= 6; m += 1) {
    const mx = plotX + (plotW * m) / 6;
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.18);
    if (m > 0) doc.line(mx, plotY, mx, plotY + plotH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(isEs ? `Mes ${m}` : `Mo ${m}`, mx, plotY + plotH + 4.0, { align: 'center' });
  }

  // Curve A: Peak-and-Trough oscillating polyline (Injectable/Oral)
  const samples = 48;
  doc.setDrawColor(...FORMULARY_PALETTE.roseMuted);
  doc.setLineWidth(0.45);
  let prevX = plotX;
  let prevY = plotY + plotH * 0.82;
  for (let i = 1; i <= samples; i += 1) {
    const t = i / samples; // 0..1
    const cx = plotX + plotW * t;
    // 6 steep cycles oscillating above and below the target window
    const phase = (t * 6) % 1;
    const wave = phase < 0.22 ? 0.12 + (phase / 0.22) * 0.72 : 0.84 - ((phase - 0.22) / 0.78) * 0.72;
    const cy = plotY + plotH * (1 - wave);
    doc.line(prevX, prevY, cx, cy);
    prevX = cx;
    prevY = cy;
  }

  // Curve B: Smooth Zero-Order Pellet Plateau (rise in 48-72h, steady plateau M0.2..M4.8, gentle taper M5..M6)
  const pelletPts = [
    [0.0, 0.86],
    [0.04, 0.44],
    [0.10, 0.40],
    [0.25, 0.39],
    [0.50, 0.40],
    [0.72, 0.43],
    [0.85, 0.52],
    [1.0, 0.70],
  ];
  doc.setDrawColor(...FORMULARY_PALETTE.teal);
  doc.setLineWidth(0.95);
  for (let i = 1; i < pelletPts.length; i += 1) {
    const x1 = plotX + plotW * pelletPts[i - 1][0];
    const y1 = plotY + plotH * pelletPts[i - 1][1];
    const x2 = plotX + plotW * pelletPts[i][0];
    const y2 = plotY + plotH * pelletPts[i][1];
    doc.line(x1, y1, x2, y2);
  }

  return y + boxH + 4;
}

/**
 * Draws the 3-Modality Clinical Decision Matrix (Vials vs. Pens vs. Pellets)
 * for the Master Clinical Compendium executive opening page.
 */
export function drawModalityDecisionMatrix(
  doc,
  { startY = 30, isEs = false, activeVolumes = ['peptides', 'pens', 'pellets'] } = {}
) {
  const activeSet = new Set(Array.isArray(activeVolumes) && activeVolumes.length ? activeVolumes : ['peptides', 'pens', 'pellets']);
  const volCols = [
    { key: 'peptides', idx: 1 },
    { key: 'pens', idx: 2 },
    { key: 'pellets', idx: 3 },
  ].filter((c) => activeSet.has(c.key));
  const keepIndices = [0, ...volCols.map((c) => c.idx)];

  const marginX = 12;
  const totalW = 186;
  const labelW = 36;
  const volW = (totalW - labelW) / Math.max(1, volCols.length);
  const colW = [labelW, ...volCols.map(() => volW)];

  let y = ensurePageSpace(doc, startY, 56, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...FORMULARY_PALETTE.navyMid);
  doc.text(
    isEs
      ? 'MATRIZ DE DECISION CLINICA · SELECCION DE MODALIDAD TERAPEUTICA'
      : 'CLINICAL MODALITY DECISION MATRIX · THERAPEUTIC SELECTION GUIDE',
    marginX,
    y
  );
  y += 4.2;

  const allHeaders = isEs
    ? ['Criterio Clínico', 'Vol. I · Viales Liofilizados', 'Vol. II · Plumas Multidosis', 'Vol. III · Pellets EU GMP']
    : ['Clinical Criterion', 'Vol. I · Lyophilized Vials', 'Vol. II · Multi-Dose Pens', 'Vol. III · EU GMP Pellets'];
  const headers = keepIndices.map((i) => allHeaders[i]);

  const allRows = isEs
    ? [
        ['Forma Galénica', 'Polvo liofilizado estéril 10R (reconstitución en consulta)', 'Cartucho líquido 2-3 mL listo para usar (100 clics/mL)', 'Cilindro cristalino bioidéntico subcutáneo (trócar 3.2/4.5 mm)'],
        ['Farmacocinética', 'Pulsátil o prolongada según péptido (t1/2 15 min - 7 d)', 'Idéntica al principio activo; máxima precisión volumétrica', 'Liberación continua de orden cero (3.5 - 6 meses)'],
        ['Adherencia', 'Requiere técnica de reconstitución y jeringa', 'Muy alta: micro-dosificación rápida sin reconstituir', 'Máxima: 2-3 procedimientos ambulatorios al año'],
        ['Almacenamiento', '-20 °C liofilizado / 2-8 °C reconstituido', 'Cadena de frío continua 2-8 °C (BUD 30 d)', 'Temperatura ambiente controlada (15-25 °C) · SAL 10^-6'],
        ['Indicación Ideal', 'Protocolos combinados, volumen clínico y máxima flexibilidad', 'Autoadministración del paciente y titulación fina', 'BHRT/TRT sostenida sin picos ni primer paso hepático'],
      ]
    : [
        ['Galenic Form', 'Sterile 10R lyophilized cake (clinic reconstitution)', 'Ready-to-use 2-3 mL cartridge (100 clicks = 1 mL)', 'Binder-free crystalline implant (3.2 / 4.5 mm trocar)'],
        ['Pharmacokinetics', 'Pulsatile or extended per peptide (t1/2 15 min - 7 d)', 'Matches active API; high volumetric dosing accuracy', 'Continuous zero-order release plateau (3.5 - 6 mo)'],
        ['Patient Adherence', 'Requires reconstitution & syringe draw technique', 'Very high: click-dial micro-dosing without mixing', 'Highest: 2-3 brief in-office procedures per year'],
        ['Storage Profile', '-20 °C lyophilized / 2-8 °C reconstituted', 'Continuous 2-8 °C cold-chain (30-day BUD)', 'Controlled ambient (15-25 °C) · Sterile blister SAL 10^-6'],
        ['Ideal Clinical Use', 'Multi-peptide clinic protocols & high-volume supply', 'Patient self-administration & fine titration schedules', 'Sustained BHRT/TRT with 0% hepatic first-pass bypass'],
      ];
  const rows = allRows.map((r) => keepIndices.map((i) => r[i]));

  // Header row
  const headH = 8.0;
  let x = marginX;
  headers.forEach((h, i) => {
    doc.setFillColor(...FORMULARY_PALETTE.navyDark);
    doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
    doc.rect(x, y, colW[i], headH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...FORMULARY_PALETTE.white);
    doc.text(sanitizePdfText(h), x + 2.4, y + 5.2);
    x += colW[i];
  });
  y += headH;

  // Body rows
  rows.forEach((r, rIdx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    const wrappedCells = r.map((cell, ci) => doc.splitTextToSize(sanitizePdfText(cell), colW[ci] - 4.4));
    const maxLines = Math.max(...wrappedCells.map((l) => l.length));
    const rowH = maxLines * 3.1 + 3.6;

    x = marginX;
    wrappedCells.forEach((lines, ci) => {
      doc.setFillColor(...(rIdx % 2 === 1 ? FORMULARY_PALETTE.surface : FORMULARY_PALETTE.white));
      doc.setDrawColor(...FORMULARY_PALETTE.border);
      doc.setLineWidth(0.18);
      doc.rect(x, y, colW[ci], rowH, 'FD');

      doc.setFont('helvetica', ci === 0 ? 'bold' : 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...(ci === 0 ? FORMULARY_PALETTE.navyMid : FORMULARY_PALETTE.slate700));
      doc.text(lines, x + 2.2, y + 4.0, { lineHeightFactor: 1.28 });
      x += colW[ci];
    });
    y += rowH;
  });

  return y + 5;
}

/**
 * Draws an executive Institutional Back Cover with QR access cards for the digital formularies.
 */
export function drawInstitutionalBackCover(
  doc,
  {
    isEs = false,
    documentRef = 'ATL-COMP-2026',
    issuedDate = new Date().toISOString().slice(0, 10),
    qrCards = [],
    introText = '',
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  doc.addPage();
  doc.setFillColor(...FORMULARY_PALETTE.navyDark);
  doc.rect(0, 0, pageW, pageH, 'F');
  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(0, 0, 4.2, pageH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text('ATLAS HEALTH SERVICES · INSTITUTIONAL VERIFICATION', 24, 34);

  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text(
    isEs ? 'Acceso Digital, Trazabilidad y Soporte Clínico' : 'Digital Formularies, Batch CoA & Clinical Support',
    24,
    46
  );

  doc.setFillColor(...FORMULARY_PALETTE.teal);
  doc.rect(24, 51, 30, 1.0, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(203, 213, 225);
  const intro = introText
    ? introText
    : isEs
      ? 'Escanee cualquiera de los códigos QR para consultar monografías completas, calculadora de reconstitución, simulador interactivo de dial mecánico (clics) y disponibilidad actualizada en tiempo real.'
      : 'Scan any QR code below to access interactive monographs, peptide reconstitution calculator, click-dial pen simulator, and live institutional availability.';
  doc.text(doc.splitTextToSize(intro, pageW - 44), 24, 62, { lineHeightFactor: 1.45 });

  // QR Cards Grid (up to 3)
  const validQrs = (qrCards || []).filter((q) => q && q.qrDataUrl).slice(0, 3);
  if (validQrs.length > 0) {
    const gap = 6;
    const cardW = (pageW - 44 - gap * (validQrs.length - 1)) / validQrs.length;
    const cardH = 56;
    const qY = 84;

    validQrs.forEach((q, idx) => {
      const qx = 24 + idx * (cardW + gap);
      doc.setFillColor(...FORMULARY_PALETTE.navyInset);
      doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
      doc.setLineWidth(0.3);
      doc.roundedRect(qx, qY, cardW, cardH, 2.0, 2.0, 'FD');

      const qrSize = 28;
      const imgX = qx + (cardW - qrSize) / 2;
      const imgY = qY + 6;
      doc.setFillColor(...FORMULARY_PALETTE.white);
      doc.roundedRect(imgX - 1.5, imgY - 1.5, qrSize + 3, qrSize + 3, 1.4, 1.4, 'F');
      doc.addImage(q.qrDataUrl, 'PNG', imgX, imgY, qrSize, qrSize);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(...FORMULARY_PALETTE.white);
      doc.text(sanitizePdfText(q.title), qx + cardW / 2, qY + 43, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
      doc.text(sanitizePdfText(q.pathLabel), qx + cardW / 2, qY + 49, { align: 'center' });
    });
  }

  // Quality & Regulatory Statement Box
  const regY = 158;
  doc.setFillColor(...FORMULARY_PALETTE.navyInset);
  doc.setDrawColor(...FORMULARY_PALETTE.navyBorder);
  doc.roundedRect(24, regY, pageW - 44, 48, 2.0, 2.0, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...FORMULARY_PALETTE.iceBlue);
  doc.text(
    isEs ? 'GARANTÍA ANALÍTICA Y AVISO REGULATORIO' : 'ANALYTICAL ASSURANCE & REGULATORY NOTICE',
    30,
    regY + 8.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(203, 213, 225);
  const regText = isEs
    ? 'Todos los formularios de Atlas Health Services se suministran exclusivamente a clínicas médicas licenciadas, médicos prescriptores y distribuidores autorizados. Los Certificados de Análisis (CoA) con ensayo RP-HPLC, espectrometría de masas, endotoxinas bacterianas (USP <85>) y esterilidad (USP <71> / Ph. Eur. SAL 10^-6) se entregan por lote bajo solicitud. La información científica y posológica tiene carácter informativo para profesionales sanitarios y no sustituye el criterio clínico individualizado.'
    : 'All Atlas Health Services formulations are supplied exclusively to licensed medical clinics, prescribing physicians, and authorized institutional partners. Batch-specific Certificates of Analysis (CoA) documenting RP-HPLC purity, mass spectrometry identity, bacterial endotoxins (USP <85>), and sterility assurance (USP <71> / Ph. Eur. SAL 10^-6) are provided per lot upon request. Scientific and dosing information is provided for licensed healthcare professionals and does not replace individualized clinical judgment.';
  doc.text(doc.splitTextToSize(regText, pageW - 56), 30, regY + 15.5, { lineHeightFactor: 1.42 });

  // Bottom Contact Bar
  doc.setDrawColor(26, 52, 84);
  doc.line(24, pageH - 34, pageW - 18, pageH - 34);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...FORMULARY_PALETTE.white);
  doc.text('https://www.atlashealth-services.com', 24, pageH - 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.0);
  doc.setTextColor(...FORMULARY_PALETTE.slate400);
  doc.text(`REF: ${sanitizePdfText(documentRef)}  ·  ${sanitizePdfText(issuedDate)}`, pageW - 18, pageH - 24, {
    align: 'right',
  });
}

/**
 * Ensures enough vertical space remains on the current page; otherwise adds a page.
 */
export function ensurePageSpace(doc, currentY, neededHeight = 30, topMargin = 16) {
  const pageH = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageH - 18) {
    doc.addPage();
    return topMargin;
  }
  return currentY;
}

/**
 * Draws a clean editorial section header (used for the Scientific Appendix & References).
 */
export function drawAppendixHeading(doc, { startY = 18, kicker = '', title = '', subtitle = '' } = {}) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  let y = ensurePageSpace(doc, startY, 22, 16);

  if (kicker) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...FORMULARY_PALETTE.tealDark);
    doc.text(sanitizePdfText(kicker).toUpperCase(), marginX, y);
    y += 4.2;
  }

  doc.setFont('times', 'bold');
  doc.setFontSize(12.2);
  doc.setTextColor(...FORMULARY_PALETTE.navyDark);
  doc.text(sanitizePdfText(title), marginX, y);
  y += 2.2;

  doc.setDrawColor(...FORMULARY_PALETTE.teal);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, marginX + 26, y);
  doc.setDrawColor(...FORMULARY_PALETTE.border);
  doc.setLineWidth(0.2);
  doc.line(marginX + 26, y, pageW - marginX, y);
  y += 4.2;

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    const lines = doc.splitTextToSize(sanitizePdfText(subtitle), pageW - marginX * 2);
    doc.text(lines, marginX, y, { lineHeightFactor: 1.32 });
    y += lines.length * 3.4 + 2;
  }

  return y;
}

/**
 * Draws a clean 2-column grid of structured technical reference cards.
 */
export function drawReferenceCardsGrid(doc, { startY = 30, cards = [] } = {}) {
  if (!cards.length) return startY;
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const gap = 4;
  const cardW = (pageW - marginX * 2 - gap) / 2;

  let y = startY;
  for (let i = 0; i < cards.length; i += 2) {
    const pair = cards.slice(i, i + 2);
    const measured = pair.map((c) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      const bodyLines = (c.bullets || []).map((b) => doc.splitTextToSize(`· ${sanitizePdfText(b)}`, cardW - 7));
      const h = 9.5 + bodyLines.reduce((acc, l) => acc + l.length * 3.2 + 1.0, 0) + 2;
      return { ...c, bodyLines, h };
    });
    const rowH = Math.max(...measured.map((m) => m.h));
    y = ensurePageSpace(doc, y, rowH + 4, 16);

    measured.forEach((m, colIdx) => {
      const x = marginX + colIdx * (cardW + gap);
      doc.setFillColor(...FORMULARY_PALETTE.surface);
      doc.setDrawColor(...FORMULARY_PALETTE.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, y, cardW, rowH, 1.4, 1.4, 'FD');

      doc.setFillColor(...FORMULARY_PALETTE.navyMid);
      doc.rect(x, y + 0.6, 1.2, rowH - 1.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...FORMULARY_PALETTE.navyDark);
      doc.text(sanitizePdfText(m.title), x + 3.8, y + 5.2);

      let cy = y + 9.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...FORMULARY_PALETTE.slate700);
      m.bodyLines.forEach((lines) => {
        doc.text(lines, x + 3.8, cy, { lineHeightFactor: 1.28 });
        cy += lines.length * 3.2 + 1.0;
      });
    });

    y += rowH + 3.5;
  }

  return y;
}

/**
 * Draws numbered peer-reviewed scientific citations cleanly with page-break protection.
 */
export function drawCitationsList(doc, { startY = 40, heading = 'Selected Peer-Reviewed Literature', citations = [] } = {}) {
  if (!citations.length) return startY;
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const maxW = pageW - marginX * 2 - 7;

  let y = ensurePageSpace(doc, startY, 18, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...FORMULARY_PALETTE.navyMid);
  doc.text(sanitizePdfText(heading), marginX, y);
  y += 4.8;

  citations.forEach((cit, idx) => {
    const text = sanitizePdfText(cit);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    const lines = doc.splitTextToSize(text, maxW);
    const blockH = lines.length * 3.15 + 2.0;

    y = ensurePageSpace(doc, y, blockH, 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...FORMULARY_PALETTE.tealDark);
    doc.text(`[${idx + 1}]`, marginX, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(...FORMULARY_PALETTE.slate700);
    doc.text(lines, marginX + 6.5, y, { lineHeightFactor: 1.28 });

    y += blockH;
  });

  return y + 2;
}

/**
 * Stamps unified institutional footers across content pages with "Page X of Y" / "Pagina X de Y".
 * Pages listed in `skipPages` (e.g. full-bleed cover / back cover) are left clean.
 */
export function applyInstitutionalFooters(
  doc,
  {
    leftText = '',
    rightUrl = 'https://www.atlashealth-services.com',
    isEs = false,
    includePricing = false,
    skipPages = [],
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const totalPages = doc.internal.getNumberOfPages();
  const skipSet = new Set(skipPages || []);

  const resolvedLeft = sanitizePdfText(
    leftText ||
      (isEs
        ? 'ATLAS HEALTH SERVICES · USO EXCLUSIVO PARA PROFESIONALES SANITARIOS · COA DISPONIBLE POR LOTE'
        : 'ATLAS HEALTH SERVICES · FOR LICENSED HEALTHCARE PROFESSIONALS ONLY · BATCH COA AVAILABLE ON REQUEST')
  );

  const subLineText = includePricing
    ? sanitizePdfText(
        isEs
          ? `Precios Ex-Works (EXW) · El coste de envío varía según destino (valores disponibles en destino) · ${rightUrl}`
          : `Ex-Works (EXW) pricing · Shipping cost varies by destination (rates available per destination) · ${rightUrl}`
      )
    : sanitizePdfText(rightUrl);

  for (let p = 1; p <= totalPages; p += 1) {
    if (skipSet.has(p)) continue;
    doc.setPage(p);

    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.28);
    doc.line(12, pageH - 12.5, pageW - 12, pageH - 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...FORMULARY_PALETTE.slate400);
    doc.text(resolvedLeft, 12, pageH - 8.4);

    doc.setFont('helvetica', includePricing ? 'bold' : 'normal');
    doc.setFontSize(6.0);
    doc.setTextColor(...(includePricing ? FORMULARY_PALETTE.navyMid : FORMULARY_PALETTE.slate500));
    doc.text(subLineText, 12, pageH - 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...FORMULARY_PALETTE.slate700);
    const pageLabel = isEs ? `Página ${p} de ${totalPages}` : `Page ${p} of ${totalPages}`;
    doc.text(pageLabel, pageW - 12, pageH - 6.8, { align: 'right' });
  }
}

const USD_FX_MULTIPLIER_LOGISTICS = {
  USD: 1,
  EUR: 0.92,
  AED: 3.6725,
};

/**
 * Renders the Ex-Works (EXW) commercial terms and destination shipping tariff summary
 * once in priced formularies/compendiums (never on Scientific Dossiers or repeated per table page).
 */
export function drawCommercialLogisticsBox(
  doc,
  {
    startY = 30,
    currency = 'EUR',
    currencySymbol = '€',
    isEs = false,
    volumeType = 'all', // 'all' | 'peptides' | 'pens' | 'pellets'
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const sym = CURRENCY_SYMBOLS[currency] || currencySymbol || '€';
  const eurMult = FX_RATES_FROM_EUR[currency] || 1;
  const usdMult = USD_FX_MULTIPLIER_LOGISTICS[currency] || 1;

  const formatShippingAmt = (dest) => {
    if (currency === 'EUR') return formatPdfMoney(dest.eurCost, sym);
    if (currency === 'USD') return formatPdfMoney(dest.usdCost, sym);
    const converted = dest.eurCost ? dest.eurCost * eurMult : dest.usdCost * usdMult;
    return formatPdfMoney(converted, sym);
  };

  const euDest = SHIPPING_DESTINATIONS.find((d) => d.id === 'EU') || { eurCost: 60, usdCost: 65.22 };
  const usDest = SHIPPING_DESTINATIONS.find((d) => d.id === 'US') || { usdCost: 25, eurCost: 23 };
  const aeDest = SHIPPING_DESTINATIONS.find((d) => d.id === 'AE') || { usdCost: 80, eurCost: 73.6 };

  const introText = sanitizePdfText(
    isEs
      ? `Todas las tarifas de este documento corresponden a precios Ex-Works (EXW · Origen hub farmacéutico), sin incluir transporte ni despacho aduanero. Costes orientativos de envío exprés por destino (paquete <= 2 kg):`
      : `All listed fees in this schedule are Ex-Works (EXW · Pharmaceutical Dispatch Hub) and exclude freight, validated thermal packaging upgrades, and local customs duties. Indicative express shipping rates by destination (parcel <= 2 kg):`
  );

  const modalityNote =
    volumeType === 'pellets'
      ? isEs
        ? 'Envío en ambiente controlado validado (blíster estéril SAL 10^-6; sin recargo de hielo seco en UE).'
        : 'Validated controlled-ambient courier dispatch (sterile SAL 10^-6 blister; no dry-ice surcharge inside EU).'
      : volumeType === 'pens' || volumeType === 'peptides'
        ? isEs
          ? 'Cadena de frío 2-8 °C con acumulador térmico homologado; pedidos > 2 kg o hielo seco (-20 °C) bajo cotización.'
          : '2-8 °C cold-chain courier with calibrated thermal gel-pack; orders > 2 kg or dry-ice (-20 °C) quoted on proforma.'
        : isEs
          ? 'Péptidos/Plumas: cadena de frío 2-8 °C. Pellets EU GMP: ambiente controlado. Pedidos > 2 kg o hielo seco bajo cotización.'
          : 'Peptides/Pens: 2-8 °C cold-chain courier. EU GMP Pellets: controlled ambient. Orders > 2 kg or dry-ice quoted per proforma.';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  const introLines = doc.splitTextToSize(introText, boxW - 8);
  const noteLines = doc.splitTextToSize(sanitizePdfText(modalityNote), boxW - 8);
  const cardsH = 14.5;
  const totalH = 9.5 + introLines.length * 3.15 + 2.5 + cardsH + 3.0 + noteLines.length * 3.1 + 3.0;

  const y = ensurePageSpace(doc, startY, totalH + 4, 16);

  // Outer Box
  doc.setFillColor(...FORMULARY_PALETTE.surface);
  doc.setDrawColor(...FORMULARY_PALETTE.navyMid);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, boxW, totalH, 1.6, 1.6, 'FD');

  // Left Teal Accent Strip
  doc.setFillColor(...FORMULARY_PALETTE.navyMid);
  doc.rect(marginX, y + 0.6, 1.4, totalH - 1.2, 'F');

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...FORMULARY_PALETTE.navyDark);
  doc.text(
    sanitizePdfText(
      isEs
        ? 'CONDICIONES COMERCIALES EX-WORKS (EXW) Y ENVÍO SEGÚN DESTINO'
        : 'COMMERCIAL TERMS · EX-WORKS (EXW) PRICING & DESTINATION SHIPPING'
    ),
    marginX + 4.2,
    y + 5.6
  );

  // Right Pill Tag
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...FORMULARY_PALETTE.tealDark);
  doc.text(
    sanitizePdfText(`INCOTERMS 2020: EXW · ${currency}`),
    marginX + boxW - 4,
    y + 5.6,
    { align: 'right' }
  );

  // Intro line
  let curY = y + 9.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...FORMULARY_PALETTE.slate700);
  doc.text(introLines, marginX + 4.2, curY, { lineHeightFactor: 1.28 });
  curY += introLines.length * 3.15 + 2.5;

  // 4-column Destination Shipping Strip
  const destCols = [
    {
      label: isEs ? 'Unión Europea (2-4 d)' : 'European Union (2-4 d)',
      rate: formatShippingAmt(euDest),
    },
    {
      label: isEs ? 'Estados Unidos (1-3 d)' : 'United States (1-3 d)',
      rate: formatShippingAmt(usDest),
    },
    {
      label: isEs ? 'UAE / GCC (1-3 d)' : 'UAE / GCC (1-3 d)',
      rate: formatShippingAmt(aeDest),
    },
    {
      label: isEs ? 'Otros destinos / > 2 kg' : 'Other / > 2 kg Orders',
      rate: isEs ? 'Bajo cotización' : 'Quoted per order',
    },
  ];
  const gap = 3;
  const colW = (boxW - 8.4 - gap * 3) / 4;
  destCols.forEach((dc, idx) => {
    const cx = marginX + 4.2 + idx * (colW + gap);
    doc.setFillColor(...FORMULARY_PALETTE.white);
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.2);
    doc.roundedRect(cx, curY, colW, cardsH, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.1);
    doc.setTextColor(...FORMULARY_PALETTE.slate500);
    doc.text(sanitizePdfText(dc.label), cx + 2.4, curY + 5.0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...FORMULARY_PALETTE.navyDark);
    doc.text(dc.rate, cx + 2.4, curY + 11.2);
  });

  curY += cardsH + 3.4;

  // Modality shipping note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(...FORMULARY_PALETTE.slate500);
  doc.text(noteLines, marginX + 4.2, curY, { lineHeightFactor: 1.25 });

  return y + totalH + 4.5;
}

/**
 * Stamps real PDF sidebar outline bookmarks (Outline tree) when supported by jsPDF.
 */
export function applyPdfOutlineBookmarks(doc, entries = []) {
  try {
    if (!doc?.outline || typeof doc.outline.add !== 'function') return;
    for (const entry of entries) {
      if (!entry?.title || !entry?.pageNumber) continue;
      doc.outline.add(null, sanitizePdfText(entry.title), { pageNumber: entry.pageNumber });
    }
  } catch {
    // Non-fatal fallback if outline plugin is unavailable
  }
}

/**
 * Draws an interactive clickable Table of Contents box on a target page (usually Page 2)
 * AFTER all volumes have been rendered so exact start pages are known.
 */
export function drawClickableTocBox(
  doc,
  {
    pageNumber = 2,
    startY = 44,
    title = '',
    items = [],
    isEs = false,
  } = {}
) {
  if (!items.length) return startY;
  doc.setPage(pageNumber);

  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const rowH = 9.2;
  const totalH = 11 + items.length * rowH + 2.5;

  doc.setFillColor(...FORMULARY_PALETTE.white);
  doc.setDrawColor(...FORMULARY_PALETTE.navyMid);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, startY, boxW, totalH, 1.6, 1.6, 'FD');

  doc.setFillColor(...FORMULARY_PALETTE.navyDark);
  doc.rect(marginX, startY + 0.5, 1.4, totalH - 1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...FORMULARY_PALETTE.navyDark);
  doc.text(
    sanitizePdfText(title || (isEs ? 'Índice Navegable de esta Edición (Clic para ir al Volumen)' : 'Interactive Edition Index (Click to Jump)')),
    marginX + 4.5,
    startY + 6.2
  );

  let rowY = startY + 10.5;
  items.forEach((item, idx) => {
    if (idx > 0) {
      doc.setDrawColor(...FORMULARY_PALETTE.border);
      doc.setLineWidth(0.18);
      doc.line(marginX + 4.5, rowY - 1.2, marginX + boxW - 4.5, rowY - 1.2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...FORMULARY_PALETTE.navyDark);
    doc.text(sanitizePdfText(item.title), marginX + 4.5, rowY + 3.2);

    if (item.subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(...FORMULARY_PALETTE.slate500);
      doc.text(sanitizePdfText(item.subtitle), marginX + 4.5, rowY + 6.7);
    }

    if (item.targetPage) {
      const pageBadge = isEs ? `Pág. ${item.targetPage} ->` : `Page ${item.targetPage} ->`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.9);
      doc.setTextColor(...FORMULARY_PALETTE.tealDark);
      doc.text(pageBadge, marginX + boxW - 4.5, rowY + 4.8, { align: 'right' });

      try {
        doc.link(marginX + 2, rowY - 0.8, boxW - 4, rowH, { pageNumber: item.targetPage });
      } catch {
        // Ignore if link plugin rejects page target
      }
    }

    rowY += rowH;
  });

  return startY + totalH + 4;
}

/**
 * Renders a concise 4-card Clinical Indication Quick Chooser guiding clinicians on
 * selecting Lyophilized 10R Vials vs. 3 mL Multi-Dose Pens vs. Subcutaneous Pellets.
 */
export function drawClinicalProtocolChooser(doc, { startY = 30, isEs = false } = {}) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const gap = 4;
  const colW = (pageW - marginX * 2 - gap) / 2;
  const cardH = 21;

  const cards = isEs
    ? [
        {
          tag: 'CONTROL METABÓLICO / GLP-1',
          color: FORMULARY_PALETTE.tealDark,
          body: 'Semaglutide, Tirzepatide y Retatrutide en Pluma 3 mL (pauta semanal por clics) o Vial 10R para titulación en consulta y soporte mitocondrial (MOTS-c, 5-Amino-1MQ).',
        },
        {
          tag: 'REPARACIÓN TISULAR Y RECUPERACIÓN',
          color: '#059669',
          body: 'BPC-157, TB-500, ARA-290 y stack tri-peptídico TB+BPC+GHK: disponibles en Pluma 3 mL (sin reconstitución) para uso diario ambulatorio o Vial 10R en protocolo intensivo.',
        },
        {
          tag: 'LONGEVIDAD CELULAR Y EJE GH',
          color: FORMULARY_PALETTE.navyMid,
          body: 'CJC-1295 / Ipamorelin, Epitalon, NAD+ y Thymosin Alpha-1 en dosis pulsátiles nocturnas o ciclos de 10-20 días; combinables con biorreguladores Khavinson.',
        },
        {
          tag: 'TERAPIA HORMONAL BIOIDÉNTICA (BHRT)',
          color: FORMULARY_PALETTE.amber,
          body: 'Pellets subcutáneos EU GMP (17-beta Estradiol, Bi-Est, Testosterona, Progesterona, Gestrinona) con liberación de orden cero durante 3.5-6 meses sin primer paso hepático.',
        },
      ]
    : [
        {
          tag: 'METABOLIC & INCRETIN PROTOCOLS',
          color: FORMULARY_PALETTE.tealDark,
          body: 'Semaglutide, Tirzepatide, and Retatrutide in 3 mL click-dial pens (weekly dosing) or 10R vials for clinic titration plus mitochondrial support (MOTS-c, 5-Amino-1MQ).',
        },
        {
          tag: 'TISSUE REPAIR & RECOVERY',
          color: '#059669',
          body: 'BPC-157, TB-500, ARA-290, and TB+BPC+GHK stack: pre-filled 3 mL pens (zero reconstitution) for outpatient compliance or 10R vials for multi-site clinical regimens.',
        },
        {
          tag: 'CELLULAR LONGEVITY & GH AXIS',
          color: FORMULARY_PALETTE.navyMid,
          body: 'CJC-1295 / Ipamorelin, Epitalon, NAD+, and Thymosin Alpha-1 in evening pulsatile or 10-20 day protocols, optionally paired with Khavinson bioregulators.',
        },
        {
          tag: 'BIOIDENTICAL HORMONE THERAPY (BHRT)',
          color: FORMULARY_PALETTE.amber,
          body: 'EU GMP subcutaneous pellets (17-beta Estradiol, Bi-Est, Testosterone, Progesterone, Gestrinone) providing zero-order 3.5-6 month release with zero hepatic first-pass.',
        },
      ];

  const totalH = 9 + cardH * 2 + gap;
  let y = ensurePageSpace(doc, startY, totalH + 4, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...FORMULARY_PALETTE.navyDark);
  doc.text(
    sanitizePdfText(isEs ? 'Guía Rápida por Indicación Clínica (¿Qué Modalidad Elegir?)' : 'Clinical Indication Quick Guide (Selecting the Optimal Format)'),
    marginX,
    y + 4.5
  );
  y += 8;

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = marginX + col * (colW + gap);
    const cy = y + row * (cardH + gap);

    doc.setFillColor(...FORMULARY_PALETTE.surface);
    doc.setDrawColor(...FORMULARY_PALETTE.border);
    doc.setLineWidth(0.24);
    doc.roundedRect(x, cy, colW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...(Array.isArray(c.color) ? c.color : FORMULARY_PALETTE.navyMid));
    doc.text(sanitizePdfText(c.tag), x + 3.2, cy + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...FORMULARY_PALETTE.slate700);
    const lines = doc.splitTextToSize(sanitizePdfText(c.body), colW - 6.4);
    doc.text(lines, x + 3.2, cy + 9.4, { lineHeightFactor: 1.28 });
  });

  return y + cardH * 2 + gap + 4;
}

/**
 * Renders a concise B2B Ordering Summary (4 actionable steps) at the end of a volume or
 * right before the back cover in commercial editions.
 */
export function drawB2BOrderingGuideBox(
  doc,
  {
    startY = 30,
    currency = 'EUR',
    isEs = false,
    includePricing = true,
    activeVolumes = ['peptides', 'pens', 'pellets'],
  } = {}
) {
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const boxW = pageW - marginX * 2;
  const vols = Array.isArray(activeVolumes) && activeVolumes.length ? activeVolumes : ['peptides', 'pens', 'pellets'];
  const hasPep = vols.includes('peptides');
  const hasPen = vols.includes('pens');
  const hasPel = vols.includes('pellets');
  const isSingle = vols.length === 1;

  const refPrefixes = [
    hasPep ? 'ATL-V1-xxx' : null,
    hasPen ? 'ATL-V2-xxx' : null,
    hasPel ? 'ATL-V3-xxx' : null,
  ].filter(Boolean);
  const refListStr = refPrefixes.length === 1
    ? refPrefixes[0]
    : `${refPrefixes.slice(0, -1).join(', ')} ${isEs ? 'o' : 'or'} ${refPrefixes[refPrefixes.length - 1]}`;

  const singlePathMap = {
    peptides: includePricing ? 'atlashealth-services.com/pricing/peptides' : 'atlashealth-services.com/guides/peptide-reconstitution-dosing',
    pens: includePricing ? 'atlashealth-services.com/pricing/pens' : 'atlashealth-services.com/proto',
    pellets: includePricing ? 'atlashealth-services.com/pricing/pellets' : 'atlashealth-services.com/guides/hormone-pellets-implantation',
  };
  const accessUrl = isSingle
    ? singlePathMap[vols[0]]
    : (includePricing ? 'atlashealth-services.com/pricing/compendium' : 'atlashealth-services.com/proto');

  const logisticsLineEs = isSingle && hasPel
    ? '3. Logística y conservación: despacho EU Hub en 2-4 días laborables; almacenamiento a temperatura ambiente controlada (15-25 °C, sin cadena de frío) con CoA por lote.'
    : !hasPel
      ? '3. Logística y trazabilidad: despacho en 2-4 días laborables con cadena de frío térmica 2-8 °C (péptidos / plumas) y Certificado de Análisis (CoA) por lote.'
      : '3. Logística y trazabilidad: entrega EU Hub en 2-4 días laborables; cadena de frío 2-8 °C (péptidos/plumas) y ambiente controlado 15-25 °C (pellets) con CoA por lote.';

  const logisticsLineEn = isSingle && hasPel
    ? '3. Dispatch & Storage: EU Hub dispatch in 2-4 business days; controlled ambient storage (15-25 °C, no cold chain required) with batch CoA.'
    : !hasPel
      ? '3. Cold-Chain & Batch Traceability: dispatch in 2-4 business days under 2-8 °C thermal cold-chain logistics (peptides/pens) with batch CoA.'
      : '3. Cold-Chain & Batch Traceability: EU Hub dispatch in 2-4 business days; 2-8 °C cold-chain (peptides/pens) and 15-25 °C ambient (pellets) with batch CoA.';

  const steps = isEs
    ? [
        `1. Selección por código Atlas: indique la referencia exacta (${refListStr}) y cantidad (${hasPel && isSingle ? 'unidad o Pack x10' : 'unidad, caja o Pack x10'}).`,
        includePricing
          ? `2. Condiciones Ex-Works (${currency}): las tarifas publicadas son Ex-Works; el porte exacto se añade en factura proforma según país de destino.`
          : '2. Suministro exclusivo profesional: formulaciones dispensadas únicamente a clínicas licenciadas y médicos prescriptores autorizados.',
        logisticsLineEs,
        `4. ${includePricing ? 'Emisión de pedido / proforma' : 'Referencia clínica digital'}: escanee el QR de la contraportada o acceda a ${accessUrl}.`,
      ]
    : [
        `1. Order by Atlas Ref. Code: specify the exact reference (${refListStr}) and quantity (${hasPel && isSingle ? 'single unit or Pack x10' : 'unit, box, or Pack x10'}).`,
        includePricing
          ? `2. Ex-Works (${currency}) Terms: listed schedules are Ex-Works; destination courier fees are quoted and confirmed on the proforma invoice.`
          : '2. Licensed Clinical Supply: formulations supplied strictly to accredited medical clinics and licensed prescribing physicians.',
        logisticsLineEn,
        `4. ${includePricing ? 'Instant Proforma / Inquiry' : 'Digital Clinical Reference'}: scan the back-cover QR or open ${accessUrl}.`,
      ];

  const totalH = 12 + steps.length * 6.5;
  const y = ensurePageSpace(doc, startY, totalH + 4, 16);

  doc.setFillColor(...FORMULARY_PALETTE.surface);
  doc.setDrawColor(...FORMULARY_PALETTE.navyMid);
  doc.setLineWidth(0.28);
  doc.roundedRect(marginX, y, boxW, totalH, 1.6, 1.6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...FORMULARY_PALETTE.navyDark);
  doc.text(
    sanitizePdfText(
      includePricing
        ? isEs
          ? 'Guía Práctica de Pedido B2B y Condiciones de Despacho'
          : 'Practical B2B Ordering Workflow & Dispatch Terms'
        : isEs
          ? 'Resumen Técnico y Acceso Digital para Médicos Prescriptores'
          : 'Prescriber Technical Summary & Digital Reference Access'
    ),
    marginX + 4.2,
    y + 6.2
  );

  let curY = y + 11.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...FORMULARY_PALETTE.slate700);
  steps.forEach((line) => {
    doc.text(sanitizePdfText(line), marginX + 4.2, curY);
    curY += 6.2;
  });

  return y + totalH + 4;
}
