/**
 * Pharmapolis Ltd. Prescription Sticker Sheet Generator
 * Standard 7.5 cm × 4.5 cm (75 mm × 45 mm) label format on A4 Sheet (210 × 297 mm)
 * 
 * Supplier: Pharmapolis Ltd.
 * Address: 1A Arhimandrit Evlogi Street, 4013 Plovdiv, Bulgaria
 */

export const PHARMAPOLIS_SUPPLIER_INFO = {
  name: 'PHARMAPOLIS LTD.',
  license: 'Compounding Pharmacy & Sterile Preparations',
  address: '1A Arhimandrit Evlogi Street, 4013 Plovdiv, Bulgaria',
  phone: '+359 32 123 456',
  email: 'orders@pharmapolis.bg',
};

// Sticker Dimensions in mm
export const STICKER_DIMENSIONS = {
  widthMm: 75,
  heightMm: 45,
  colsPerPage: 2,
  rowsPerPage: 5,
  stickersPerPage: 10,
  marginLeftMm: 20,
  colGapMm: 20,
  marginTopMm: 24,
  rowGapMm: 8,
};

/**
 * Normalizes prescription and patient data into label items
 */
export function extractLabelData(patient, prescriptions = []) {
  const patientName = patient?.name || patient?.fullName || 'Patient';
  const dob = patient?.dateOfBirth || patient?.dob || patient?.birthDate || '—';
  const age = patient?.age || (patient?.dateOfBirth ? calculateAge(patient.dateOfBirth) : '—');
  const fileNo = patient?.fileNumber || patient?.recordNumber || patient?.id?.slice(0, 8).toUpperCase() || '—';
  const doctorName = patient?.physician || patient?.doctorName || 'Dr. Hanieh Erdmann';

  const labels = [];

  prescriptions.forEach((rx, rxIndex) => {
    const rxId = rx.id || `RX-${rxIndex + 1}`;
    const items = rx.items || rx.compounds || rx.products || (rx.product ? [rx.product] : []);
    let rawDirections = rx.instructions || rx.directions || rx.sig || 'Take / apply as directed by physician.';
    let directions = String(rawDirections).trim().replace(/[,.]?\s*as\s+prescribed\.?$/i, '').trim();
    if (directions && !directions.endsWith('.')) directions += '.';
    const createdDate = formatDate(rx.createdAt || rx.dateIssued || new Date());
    const expDate = calculateExpDate(rx.createdAt || new Date(), rx.expirationMonths || 6);
    const lotNumber = rx.lotNumber || rx.batchNumber || `PH-${(rx.id || '000').slice(-6).toUpperCase()}`;
    const storageCondition = rx.storage || rx.storageCondition || 'Store below 25°C in a dry place away from sunlight.';

    // If prescription has multiple items or bottle counts, generate appropriate labels
    const bottlesCount = rx.quantityBottles || rx.bottles || 1;

    for (let b = 1; b <= bottlesCount; b++) {
      const bottleSuffix = bottlesCount > 1 ? ` (Bottle ${b} of ${bottlesCount})` : '';

      labels.push({
        rxId,
        patientName,
        dob,
        age,
        fileNo,
        doctorName: rx.doctorName || doctorName,
        productName: rx.name || rx.title || rx.medicationName || items[0]?.name || 'Compounded Medication',
        bottleLabel: bottleSuffix,
        volumeOrQty: rx.volume || rx.quantity || rx.dose || items[0]?.volume || items[0]?.dosage || '',
        activeIngredients: items.map(it => ({
          name: it.name || it.compound || it.ingredient || 'Active Ingredient',
          strength: it.strength || it.dose || it.concentration || it.dosage || '',
        })),
        directions,
        createdDate,
        expDate,
        lotNumber,
        storageCondition,
        warning: rx.warning || 'For external / patient use only. Keep out of reach of children.',
      });
    }
  });

  return labels;
}

function calculateAge(dobString) {
  try {
    const birth = new Date(dobString);
    if (isNaN(birth.getTime())) return '—';
    const diffMs = Date.now() - birth.getTime();
    const ageDt = new Date(diffMs);
    return Math.abs(ageDt.getUTCFullYear() - 1970);
  } catch {
    return '—';
  }
}

function formatDate(d) {
  try {
    if (!d) return new Date().toISOString().split('T')[0];
    if (typeof d?.toDate === 'function') return d.toDate().toISOString().split('T')[0];
    const date = new Date(d);
    return isNaN(date.getTime()) ? new Date().toISOString().split('T')[0] : date.toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function calculateExpDate(baseDate, months = 6) {
  try {
    const d = baseDate?.toDate ? baseDate.toDate() : new Date(baseDate);
    d.setMonth(d.getMonth() + months);
    return formatDate(d);
  } catch {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return formatDate(d);
  }
}

/**
 * Generate A4 PDF with 7.5 × 4.5 cm stickers using pdf-lib
 */
export async function generatePharmapolisStickersPDF(patient, prescriptions = [], options = {}) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontB = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const MM_TO_PT = 72 / 25.4;
  const mm = (v) => v * MM_TO_PT;
  const PAGE_W_MM = 210;
  const PAGE_H_MM = 297;
  const safeAscii = (s) => String(s || '').replace(/[^\x20-\x7E]/g, ' ').replace(/\s{2,}/g, ' ').trim();

  const labels = extractLabelData(patient, prescriptions);
  const { widthMm, heightMm, colsPerPage, marginLeftMm, colGapMm, marginTopMm, rowGapMm, stickersPerPage } = STICKER_DIMENSIONS;
  const totalPages = Math.max(1, Math.ceil(labels.length / stickersPerPage));

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdfDoc.addPage([mm(PAGE_W_MM), mm(PAGE_H_MM)]);
    page.drawText(
      safeAscii(`PHARMAPOLIS COMPOUNDING PHARMACY - A4 PRESCRIPTION STICKERS (75 x 45 mm) | Page ${pageIdx + 1} of ${totalPages}`),
      { x: mm(marginLeftMm), y: mm(PAGE_H_MM - 12), size: 8, font: fontB, color: rgb(0.39, 0.45, 0.55) }
    );
    page.drawText(
      safeAscii(`Patient: ${patient?.name || 'Patient'} | File: ${patient?.fileNumber || patient?.id?.slice(0, 8) || 'N/A'} | Generated: ${new Date().toLocaleDateString('en-GB')}`),
      { x: mm(marginLeftMm), y: mm(PAGE_H_MM - 16), size: 7, font, color: rgb(0.39, 0.45, 0.55) }
    );

    const pageLabels = labels.slice(pageIdx * stickersPerPage, (pageIdx + 1) * stickersPerPage);
    pageLabels.forEach((label, idx) => {
      const col = idx % colsPerPage;
      const row = Math.floor(idx / colsPerPage);
      const xMm = marginLeftMm + col * (widthMm + colGapMm);
      const yTopMm = marginTopMm + row * (heightMm + rowGapMm);
      const yBotMm = PAGE_H_MM - yTopMm - heightMm;

      page.drawRectangle({
        x: mm(xMm),
        y: mm(yBotMm),
        width: mm(widthMm),
        height: mm(heightMm),
        borderColor: rgb(0.8, 0.84, 0.88),
        borderWidth: 0.6,
      });

      const cx = mm(xMm + 2.5);
      page.drawText('PHARMAPOLIS', { x: cx, y: mm(PAGE_H_MM - yTopMm - 4.5), size: 7.5, font: fontB, color: rgb(0.06, 0.09, 0.16) });
      page.drawText('1A Arhimandrit Evlogi St, 4013 Plovdiv, Bulgaria', { x: cx, y: mm(PAGE_H_MM - yTopMm - 7.2), size: 4.8, font, color: rgb(0.39, 0.45, 0.55) });
      page.drawText(safeAscii(`Rx ONLY · ${label.rxId.slice(0, 12)}`), { x: mm(xMm + widthMm - 23), y: mm(PAGE_H_MM - yTopMm - 4.8), size: 5.2, font: fontB, color: rgb(0.05, 0.58, 0.53) });

      page.drawText(safeAscii(`PATIENT: ${label.patientName.toUpperCase()}`).slice(0, 48), { x: cx, y: mm(PAGE_H_MM - yTopMm - 12), size: 6.5, font: fontB, color: rgb(0.06, 0.09, 0.16) });
      page.drawText(safeAscii(`DOB: ${label.dob} (${label.age}y) | File: #${label.fileNo}`), { x: cx, y: mm(PAGE_H_MM - yTopMm - 14.8), size: 4.8, font, color: rgb(0.28, 0.33, 0.41) });

      const medTitle = safeAscii(`${label.productName}${label.bottleLabel} ${label.volumeOrQty ? `- ${label.volumeOrQty}` : ''}`).slice(0, 56);
      page.drawText(medTitle, { x: cx, y: mm(PAGE_H_MM - yTopMm - 18.5), size: 6.8, font: fontB, color: rgb(0.01, 0.41, 0.63) });

      const ingrList = (label.activeIngredients || []).slice(0, 3).map((i) => `${i.name} ${i.strength}`.trim()).join(' · ');
      if (ingrList) {
        page.drawText(safeAscii(ingrList).slice(0, 68), { x: cx, y: mm(PAGE_H_MM - yTopMm - 21.5), size: 4.8, font, color: rgb(0.12, 0.16, 0.23) });
      }

      page.drawText(safeAscii(`DIRECTIONS: ${label.directions}`).slice(0, 74), { x: cx, y: mm(PAGE_H_MM - yTopMm - 27.5), size: 4.8, font, color: rgb(0.2, 0.25, 0.33) });
      page.drawText(safeAscii(`Prescriber: ${label.doctorName} | Date: ${label.createdDate}`).slice(0, 70), { x: cx, y: mm(PAGE_H_MM - yTopMm - 34.5), size: 4.5, font, color: rgb(0.39, 0.45, 0.55) });
      page.drawText(safeAscii(`LOT: ${label.lotNumber} | EXP: ${label.expDate} | Sterile / Compounded`).slice(0, 70), { x: cx, y: mm(PAGE_H_MM - yTopMm - 37.5), size: 4.5, font, color: rgb(0.39, 0.45, 0.55) });
      page.drawText(safeAscii(`${label.storageCondition}`).slice(0, 76), { x: cx, y: mm(PAGE_H_MM - yTopMm - 40.5), size: 4.2, font, color: rgb(0.58, 0.64, 0.72) });
    });
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const patientSlug = (patient?.name || 'patient').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const filename = `pharmapolis_stickers_${patientSlug}_${formatDate(new Date())}.pdf`;

  if (options.returnBlob) {
    return blob;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

/**
 * Render single sticker or full sheet to PNG Data URL using HTML Canvas
 */
export async function generatePharmapolisStickerPNG(patient, prescription, options = {}) {
  const widthMm = 75;
  const heightMm = 45;
  const dpi = 300;
  const mmToPx = dpi / 25.4;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthMm * mmToPx); // ~886 px
  canvas.height = Math.round(heightMm * mmToPx); // ~531 px

  const ctx = canvas.getContext('2d');
  const scale = canvas.width / widthMm;

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer border with subtle rounding
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 10);
  ctx.stroke();

  const labels = extractLabelData(patient, [prescription]);
  const l = labels[0] || {};

  const pad = 20;

  // Header Brand
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PHARMAPOLIS', pad, 45);

  ctx.fillStyle = '#64748b';
  ctx.font = 'normal 14px sans-serif';
  ctx.fillText('1A Arhimandrit Evlogi St, 4013 Plovdiv, Bulgaria', pad, 68);

  // Rx Only badge
  ctx.fillStyle = '#f0fdf4';
  roundRect(ctx, canvas.width - 190, 20, 170, 50, 6);
  ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Rx ONLY', canvas.width - 180, 42);
  ctx.fillStyle = '#64748b';
  ctx.font = '12px monospace';
  ctx.fillText(l.rxId || '', canvas.width - 180, 62);

  // Divider
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, 82);
  ctx.lineTo(canvas.width - pad, 82);
  ctx.stroke();

  // Patient
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`PATIENT: ${(l.patientName || '').toUpperCase()}`, pad, 114);

  ctx.fillStyle = '#475569';
  ctx.font = 'normal 15px sans-serif';
  ctx.fillText(`DOB: ${l.dob} (${l.age}y)  |  File: #${l.fileNo}`, pad, 138);

  // Product Title
  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 22px sans-serif';
  const prodTitle = `${l.productName || ''}${l.bottleLabel || ''} ${l.volumeOrQty ? `• ${l.volumeOrQty}` : ''}`;
  ctx.fillText(prodTitle, pad, 175);

  // Active Ingredients
  ctx.fillStyle = '#1e293b';
  ctx.font = 'normal 15px sans-serif';
  const ingrStr = (l.activeIngredients || []).map(i => `${i.name} ${i.strength}`.trim()).join('  •  ');
  ctx.fillText(ingrStr.slice(0, 80), pad, 202);

  // Directions Box
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, pad, 218, canvas.width - (pad * 2), 95, 6);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('DIRECTIONS FOR USE:', pad + 12, 245);

  ctx.fillStyle = '#334155';
  ctx.font = 'italic 16px sans-serif';
  wrapText(ctx, l.directions || '', pad + 12, 275, canvas.width - (pad * 2) - 24, 22);

  // Prescriber & Lot Footer
  ctx.fillStyle = '#64748b';
  ctx.font = 'normal 14px sans-serif';
  ctx.fillText(`Prescriber: ${l.doctorName}`, pad, 345);
  ctx.fillText(`Rx Date: ${l.createdDate}`, canvas.width - 220, 345);

  ctx.fillText(`LOT: ${l.lotNumber}`, pad, 375);
  ctx.fillText(`EXP: ${l.expDate}`, pad + 200, 375);
  ctx.fillText('Sterile Compounding', canvas.width - 220, 375);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText(`${l.storageCondition || ''} — Keep out of reach of children.`, pad, 410);

  return canvas.toDataURL('image/png');
}

/**
 * Generate high-res A4 Sheet PNG containing all patient prescriptions
 */
export async function generatePharmapolisA4SheetPNG(patient, prescriptions = []) {
  const widthMm = 210;
  const heightMm = 297;
  const dpi = 200; // High resolution A4
  const mmToPx = dpi / 25.4;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthMm * mmToPx);
  canvas.height = Math.round(heightMm * mmToPx);

  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const scale = dpi / 25.4;
  const { widthMm: sW, heightMm: sH, colsPerPage, rowsPerPage, marginLeftMm, colGapMm, marginTopMm, rowGapMm, stickersPerPage } = STICKER_DIMENSIONS;

  // Header on Sheet
  ctx.fillStyle = '#64748b';
  ctx.font = `bold ${Math.round(9 * scale * 0.35)}px sans-serif`;
  ctx.fillText(`PHARMAPOLIS COMPOUNDING PHARMACY — A4 PRESCRIPTION STICKERS (75 × 45 mm)`, marginLeftMm * scale, 12 * scale);

  ctx.font = `normal ${Math.round(7.5 * scale * 0.35)}px sans-serif`;
  ctx.fillText(`Patient: ${patient?.name || 'Patient'} • File: ${patient?.fileNumber || patient?.id?.slice(0, 8) || 'N/A'} • Generated: ${new Date().toLocaleDateString('en-GB')}`, marginLeftMm * scale, 16 * scale);

  const labels = extractLabelData(patient, prescriptions).slice(0, stickersPerPage);

  labels.forEach((label, idx) => {
    const col = idx % colsPerPage;
    const row = Math.floor(idx / colsPerPage);

    const x = (marginLeftMm + col * (sW + colGapMm)) * scale;
    const y = (marginTopMm + row * (sH + rowGapMm)) * scale;
    const w = sW * scale;
    const h = sH * scale;

    drawStickerOnCanvas(ctx, x, y, w, h, label, scale);
  });

  return canvas.toDataURL('image/png');
}

function drawStickerOnCanvas(ctx, x, y, w, h, l, scale) {
  // Border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();

  const pad = 6 * scale;

  // Brand Header
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${Math.round(7.5 * scale * 0.35)}px sans-serif`;
  ctx.fillText('PHARMAPOLIS', x + pad, y + 4.5 * scale);

  ctx.fillStyle = '#64748b';
  ctx.font = `normal ${Math.round(4.8 * scale * 0.35)}px sans-serif`;
  ctx.fillText('1A Arhimandrit Evlogi St, 4013 Plovdiv, Bulgaria', x + pad, y + 7.2 * scale);

  // Rx Only badge
  ctx.fillStyle = '#f1f5f9';
  roundRect(ctx, x + w - (22 * scale), y + 1.8 * scale, 20 * scale, 6 * scale, 3);
  ctx.fill();
  ctx.fillStyle = '#0d9488';
  ctx.font = `bold ${Math.round(5.2 * scale * 0.35)}px sans-serif`;
  ctx.fillText('Rx ONLY', x + w - (20.5 * scale), y + 4.2 * scale);

  // Divider
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(x + pad, y + 8.5 * scale);
  ctx.lineTo(x + w - pad, y + 8.5 * scale);
  ctx.stroke();

  // Patient
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${Math.round(6.8 * scale * 0.35)}px sans-serif`;
  ctx.fillText(`PATIENT: ${(l.patientName || '').toUpperCase()}`, x + pad, y + 12 * scale);

  ctx.fillStyle = '#475569';
  ctx.font = `normal ${Math.round(4.8 * scale * 0.35)}px sans-serif`;
  ctx.fillText(`DOB: ${l.dob} (${l.age}y) | File: #${l.fileNo}`, x + pad, y + 14.8 * scale);

  // Product
  ctx.fillStyle = '#0369a1';
  ctx.font = `bold ${Math.round(7.2 * scale * 0.35)}px sans-serif`;
  const prodTitle = `${l.productName || ''}${l.bottleLabel || ''} ${l.volumeOrQty ? `• ${l.volumeOrQty}` : ''}`;
  ctx.fillText(prodTitle.slice(0, 42), x + pad, y + 18.5 * scale);

  // Active Ingredients
  ctx.fillStyle = '#1e293b';
  ctx.font = `normal ${Math.round(4.8 * scale * 0.35)}px sans-serif`;
  const ingrStr = (l.activeIngredients || []).slice(0, 3).map(i => `${i.name} ${i.strength}`.trim()).join(' • ');
  ctx.fillText(ingrStr.slice(0, 48), x + pad, y + 21.2 * scale);

  // Directions Box
  const sigY = y + 23.5 * scale;
  const sigH = 8.5 * scale;
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, x + pad, sigY, w - (pad * 2), sigH, 4);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${Math.round(4.8 * scale * 0.35)}px sans-serif`;
  ctx.fillText('DIRECTIONS:', x + pad + 3, sigY + 2.8 * scale);

  ctx.fillStyle = '#334155';
  ctx.font = `italic ${Math.round(4.6 * scale * 0.35)}px sans-serif`;
  ctx.fillText((l.directions || '').slice(0, 56), x + pad + 3, sigY + 5.8 * scale);

  // Footer
  const footY = sigY + sigH + 2.5 * scale;
  ctx.fillStyle = '#64748b';
  ctx.font = `normal ${Math.round(4.5 * scale * 0.35)}px sans-serif`;
  ctx.fillText(`Prescriber: ${l.doctorName}`, x + pad, footY);
  ctx.fillText(`Date: ${l.createdDate}`, x + w - (22 * scale), footY);

  ctx.fillText(`LOT: ${l.lotNumber} | EXP: ${l.expDate}`, x + pad, footY + 2.8 * scale);
  ctx.fillText('Sterile Compounded', x + w - (22 * scale), footY + 2.8 * scale);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, y);
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, y);
}
