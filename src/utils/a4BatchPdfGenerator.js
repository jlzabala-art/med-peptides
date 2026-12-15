import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { rasterizeSvgToImageData, embedSvgIntoPdfLibPage } from '@/utils/labels/vectorPdfEngine';

export { rasterizeSvgToImageData };

const MM_TO_PT = 72 / 25.4;
const mmToPt = (mm) => mm * MM_TO_PT;

function buildGuillotineOptimizedRows(items, maxRowWidth, minGapX) {
  const tiersMap = new Map();
  for (const item of items) {
    const key = `${item.hMm.toFixed(1)}x${item.wMm.toFixed(1)}`;
    if (!tiersMap.has(key)) {
      tiersMap.set(key, { hMm: item.hMm, wMm: item.wMm, items: [] });
    }
    tiersMap.get(key).items.push(item);
  }

  const sortedTiers = Array.from(tiersMap.values()).sort((a, b) => {
    if (Math.abs(b.hMm - a.hMm) > 0.5) return b.hMm - a.hMm;
    return b.wMm - a.wMm;
  });

  const rows = [];
  for (const tier of sortedTiers) {
    tier.items.sort((a, b) => {
      if (a.isPlaceholder && !b.isPlaceholder) return -1;
      if (!a.isPlaceholder && b.isPlaceholder) return 1;
      const codeA = a.rxCode || '';
      const codeB = b.rxCode || '';
      if (codeA !== codeB) return codeA.localeCompare(codeB);
      return (a.originalIdx || 0) - (b.originalIdx || 0);
    });

    const tierItems = [...tier.items];
    const maxCols = Math.max(1, Math.floor((maxRowWidth + minGapX) / (tier.wMm + minGapX)));

    while (tierItems.length > 0) {
      const currentRow = [];
      while (currentRow.length < maxCols && tierItems.length > 0) {
        currentRow.push(tierItems.shift());
      }
      currentRow.tierFormat = { wMm: tier.wMm, hMm: tier.hMm, maxCols };
      rows.push(currentRow);
    }
  }
  return rows;
}

/**
 * Generates an A4 Multi-Patient Batch PDF sheet using pdf-lib + 600 DPI SVG rendering.
 */
export async function generateA4BatchPdf(itemsOrOpts = {}, maybeOpts = {}) {
  const isArrayFirst = Array.isArray(itemsOrOpts);
  const opts = isArrayFirst ? (maybeOpts || {}) : (itemsOrOpts || {});
  const items = isArrayFirst ? itemsOrOpts : (opts.items || []);
  const { isEs = false, dpi = 600, onProgress = null, startOffset = 0, fileName = null } = opts;

  if (!items || items.length === 0) {
    throw new Error(isEs ? 'No hay etiquetas en la cola para imprimir' : 'No labels in queue to print');
  }

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontB = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W_MM = 210;
  const PAGE_H_MM = 297;
  const MARGIN_X = 12;
  const MARGIN_TOP = 20;
  const MARGIN_BOTTOM = 12;
  const MIN_GAP_X = 7;
  const ROW_GAP_Y = 7;
  const CAPTION_H = 4.0;
  const USABLE_W = PAGE_W_MM - MARGIN_X * 2;

  const placeholderItems = Array.from({ length: Math.max(0, startOffset) }, (_, i) => ({
    isPlaceholder: true,
    slotNumber: i + 1,
    wMm: items[0]?.widthMm || 75,
    hMm: items[0]?.heightMm || 45,
    originalIdx: -1000 + i,
  }));

  const normalizedItems = [
    ...placeholderItems,
    ...items.map((it, idx) => ({
      ...it,
      wMm: Number(it.widthMm) || 75,
      hMm: Number(it.heightMm) || 45,
      originalIdx: idx,
    })),
  ];

  const rows = buildGuillotineOptimizedRows(normalizedItems, USABLE_W, MIN_GAP_X);
  let page = pdfDoc.addPage([mmToPt(PAGE_W_MM), mmToPt(PAGE_H_MM)]);
  let currentPage = 1;
  let currentY = MARGIN_TOP;

  const drawHeader = (targetPage, pageNum) => {
    targetPage.drawText(
      `A4 BATCH LABELS (Page ${pageNum})`,
      {
        x: mmToPt(MARGIN_X),
        y: mmToPt(PAGE_H_MM - 11),
        size: 8.5,
        font: fontB,
        color: rgb(0, 0.21, 0.4),
      }
    );
  };
  drawHeader(page, 1);

  let processedCount = 0;
  for (const row of rows) {
    const { wMm, hMm, maxCols } = row.tierFormat;
    const rowTotalH = hMm + CAPTION_H;

    if (currentY + rowTotalH > PAGE_H_MM - MARGIN_BOTTOM) {
      page = pdfDoc.addPage([mmToPt(PAGE_W_MM), mmToPt(PAGE_H_MM)]);
      currentPage++;
      drawHeader(page, currentPage);
      currentY = MARGIN_TOP;
    }

    const totalLabelsW = maxCols * wMm;
    const gapX = maxCols > 1 ? Math.max(MIN_GAP_X, (USABLE_W - totalLabelsW) / (maxCols - 1)) : 0;

    for (let cIdx = 0; cIdx < row.length; cIdx++) {
      const item = row[cIdx];
      const itemX = MARGIN_X + cIdx * (wMm + gapX);
      const itemY = currentY;

      if (item.isPlaceholder) {
        page.drawRectangle({
          x: mmToPt(itemX),
          y: mmToPt(PAGE_H_MM - itemY - hMm),
          width: mmToPt(wMm),
          height: mmToPt(hMm),
          borderColor: rgb(0.8, 0.84, 0.88),
          borderWidth: 0.5,
        });
        continue;
      }

      processedCount++;
      if (onProgress) onProgress(processedCount, items.length, item.patientName);

      const targetSvg = item.svgEl || item.svgElement;
      if (targetSvg) {
        await embedSvgIntoPdfLibPage(pdfDoc, page, targetSvg, {
          xMm: itemX,
          yTopMm: itemY,
          pageHeightMm: PAGE_H_MM,
          widthMm: wMm,
          heightMm: hMm,
          dpi,
        });

        page.drawRectangle({
          x: mmToPt(itemX),
          y: mmToPt(PAGE_H_MM - itemY - hMm),
          width: mmToPt(wMm),
          height: mmToPt(hMm),
          borderColor: rgb(0.79, 0.83, 0.88),
          borderWidth: 0.5,
        });

        const caption = `[#${item.rxCode || 'RX'} - ${item.patientName || 'Patient'}] ${wMm}x${hMm}mm`;
        page.drawText(caption.slice(0, 64), {
          x: mmToPt(itemX + 0.5),
          y: mmToPt(PAGE_H_MM - itemY - hMm - 2.8),
          size: 5.5,
          font,
          color: rgb(0.39, 0.45, 0.55),
        });
      }
    }
    currentY += rowTotalH + ROW_GAP_Y;
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const dateStr = new Date().toISOString().slice(0, 10);
  const outName = fileName || `PHARMAPOLIS_A4_BATCH_${items.length}_LABELS_${dateStr}.pdf`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = outName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { success: true, filename: outName, totalLabels: items.length, totalPages: currentPage };
}

export { buildPdfmeLabelTemplate, renderPdfmeLabelBlob } from '@/pdf/pdfmeLabelRenderer';
