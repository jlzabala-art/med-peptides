'use client';

import React, { useState } from 'react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import PharmapolisLabelSvg from '@/components/prescription/PharmapolisLabelSvg';
import { getCustomsFriendlySuggestions, findCustomsRisks } from '@/utils/labels/customsNaming';
import { canvasToPngBlobWithDpi } from '@/utils/pngDpi';
import { generateLabelZpl } from '@/utils/labels/zplGenerator';

/**
 * Standardized clinical file naming segments for exported PNG/PDF labels.
 */
function buildLabelFilenameSegments({ currentItem, labels, selectedProductIdx, dimensions, activeVariant, dpi, includeDpi = false }) {
  const rawSupplier = currentItem.pharmacy || currentItem.supplier || 'Pharmapolis';
  const supplierClean = rawSupplier.replace(/Compounding|Pharmacy|L\.?L\.?C\.?/gi, '').trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'PHARMAPOLIS';

  const rawPatient = currentItem.patientName || currentItem.patient?.name || currentItem.patient || '';
  const patientClean = rawPatient.trim().replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();

  const rxCodeClean = String(currentItem.fileNumber || currentItem.rxCode || currentItem.id || 'RX')
    .trim()
    .replace(/[^a-zA-Z0-9-]/g, '')
    .toUpperCase();

  const isMultiPart = labels.length > 1 || Boolean(currentItem.phaseNumber && currentItem.phaseNumber > 0);
  const partTag = isMultiPart ? `PART-${currentItem.phaseNumber || (selectedProductIdx + 1)}` : '';

  const rawVol = String(currentItem.volume || currentItem.size || currentItem.netContent || '').trim();
  let sizeTag = '';
  const volMatch = rawVol.match(/(\d+(?:\.\d+)?)\s*(ml|caps?|capsules?|g|mg)?/i);
  if (volMatch) {
    const num = volMatch[1];
    let unit = (volMatch[2] || '').toUpperCase();
    if (unit.startsWith('CAP')) unit = 'CAPS';
    sizeTag = `${num}${unit}`;
  } else if (rawVol) {
    sizeTag = rawVol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
  }

  const variantClean = activeVariant === 'backQr'
    ? 'BACK-QR'
    : activeVariant === 'frontWithQr'
      ? 'FRONT-QR'
      : activeVariant === 'shipping'
        ? 'SHIPPING'
        : 'FRONT';

  return [
    supplierClean,
    patientClean,
    rxCodeClean,
    partTag,
    sizeTag,
    `${dimensions.widthMm}x${dimensions.heightMm}mm`,
    variantClean,
    includeDpi ? `${dpi}DPI` : '',
  ].filter(Boolean);
}

/**
 * Reliable cross-browser Blob download helper (Chrome, Safari macOS/iOS, Firefox).
 * Attaches the anchor to document.body and defers URL revocation so the browser
 * never drops the download before starting.
 */
function triggerBrowserDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/**
 * Renders a PharmapolisLabelSvg offscreen into a temporary DOM container so PNG/PDF
 * exports still work when the preview column is unmounted (Edit mode, hidden Shipping, mobile).
 */
async function renderLabelSvgOffscreen({
  item,
  labelsCount = 1,
  selectedProductIdx = 0,
  variant = 'backQr',
  widthMm = 75,
  heightMm = 45,
  colorMode = 'monochrome',
  boldPosology = true,
  labels = [],
}) {
  const [{ createRoot }, { flushSync }] = await Promise.all([
    import('react-dom/client'),
    import('react-dom'),
  ]);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-99999px;top:0;width:1500px;pointer-events:none;';
  document.body.appendChild(host);
  const root = createRoot(host);

  const suggestions = getCustomsFriendlySuggestions(item, labels);
  const labelPayload = {
    ...item,
    shippingTitle: item?.shippingTitle || suggestions[0] || 'Hair Vitamins 60 caps',
    partLabel: item?.partLabel || (labelsCount > 1 ? `Part ${(selectedProductIdx || 0) + 1} of ${labelsCount}` : ''),
    partIndex: selectedProductIdx || 0,
    totalParts: labelsCount,
  };

  flushSync(() => {
    root.render(
      <PharmapolisLabelSvg
        labelData={labelPayload}
        variant={variant}
        widthMm={widthMm}
        heightMm={heightMm}
        colorMode={colorMode}
        showCutGuides={false}
        boldPosology={boldPosology}
      />
    );
  });

  const svgEl = host.querySelector('svg[viewBox]') || host.querySelector('svg');
  const cleanup = () => {
    try {
      root.unmount();
    } catch {
      // Ignore unmount errors during cleanup
    }
    host.remove();
  };
  return { svgEl, cleanup };
}

/**
 * Resolves the label SVG element from the visible preview container, falling back
 * to offscreen rendering whenever the preview is unmounted or hidden.
 */
async function resolveLabelSvgElement({
  svgContainerRef,
  item,
  labels = [],
  labelsCount = 1,
  selectedProductIdx = 0,
  variant = 'backQr',
  widthMm = 75,
  heightMm = 45,
  colorMode = 'monochrome',
  boldPosology = true,
}) {
  const visibleSvg =
    svgContainerRef?.current?.querySelector('svg[xmlns="http://www.w3.org/2000/svg"][viewBox]') ||
    svgContainerRef?.current?.querySelector('svg[viewBox]');
  if (visibleSvg) {
    return { svgEl: visibleSvg, cleanup: () => {} };
  }
  return renderLabelSvgOffscreen({
    item,
    labels,
    labelsCount,
    selectedProductIdx,
    variant,
    widthMm,
    heightMm,
    colorMode,
    boldPosology,
  });
}

/**
 * High-Precision SVG-to-Canvas rasterizer returning an HTMLCanvasElement.
 */
function svgElementToPngCanvas(svgEl, widthPx, heightPx) {
  const clonedSvg = svgEl.cloneNode(true);
  if (!clonedSvg.getAttribute('xmlns')) {
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  clonedSvg.setAttribute('width', `${widthPx}px`);
  clonedSvg.setAttribute('height', `${heightPx}px`);

  const svgXml = new XMLSerializer().serializeToString(clonedSvg);
  const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = widthPx;
        canvas.height = heightPx;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, widthPx, heightPx);
        ctx.drawImage(img, 0, 0, widthPx, heightPx);
        URL.revokeObjectURL(svgUrl);
        resolve(canvas);
      } catch (err) {
        URL.revokeObjectURL(svgUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(new Error('Failed to decode label SVG into image'));
    };
    img.src = svgUrl;
  });
}

/**
 * High-Precision SVG-to-Canvas rasterizer at specified physical DPI.
 */
async function svgElementToImageData(svgEl, widthMm, heightMm, targetDpi = 600) {
  const widthPx = Math.round((widthMm / 25.4) * targetDpi);
  const heightPx = Math.round((heightMm / 25.4) * targetDpi);
  const canvas = await svgElementToPngCanvas(svgEl, widthPx, heightPx);
  return canvas.toDataURL('image/png', 1.0);
}

/**
 * useLabelExporters
 * ─────────────────────────────────────────────────────────────────────────────
 * Encapsulates all label export & sharing pipelines (PNG multi-DPI, 1:1 & A4 PDF,
 * full ZIP package, Zebra ZPL II, Markdown spec, QR link & WhatsApp sharing).
 */
export function useLabelExporters({
  currentItem,
  baseItem,
  labels,
  editedOverrides,
  selectedProductIdx,
  dimensions,
  activeVariant,
  dpi,
  exportWidthPx,
  exportHeightPx,
  colorMode,
  boldPosology,
  markdownText,
  dateValidation,
  svgContainerRef,
  recordLabelPrintEvent,
  setFirebaseSaveError,
  isEs,
}) {
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingZip, setIsGeneratingZip] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedZpl, setCopiedZpl] = useState(false);

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdownText], { type: 'text/markdown;charset=utf-8' });
    const rawPatient = currentItem.patientName || currentItem.patient?.name || '';
    const patientClean = rawPatient.trim().replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
    const rxCodeClean = String(currentItem.fileNumber || currentItem.rxCode || 'RX').trim().replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
    triggerBrowserDownload(blob, `PHARMAPOLIS_${patientClean || 'LABEL'}_${rxCodeClean}_spec.md`);
  };

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const rawCode = currentItem.fileNumber || currentItem.rxCode || baseItem.fileNumber || baseItem.rxCode || baseItem.id || '';
    const cleanCode = encodeURIComponent(String(rawCode).trim());
    const origin = window.location.origin;
    const phaseParam = (selectedProductIdx != null && selectedProductIdx > 0) ? `&phase=${selectedProductIdx + 1}` : '';
    return `${origin}/labels?rx=${cleanCode}${phaseParam}&edit=true`;
  };

  const handleShareEditor = async () => {
    if (typeof window === 'undefined') return;
    const url = getShareUrl();
    const rawPatient = currentItem.patientName || currentItem.patient?.name || baseItem.patientName || 'Patient';
    const rawCode = currentItem.fileNumber || currentItem.rxCode || baseItem.fileNumber || baseItem.id || '';
    const title = currentItem.productTitle || currentItem.productName || 'Compounded Pharmaceutical Formulation';
    const partText = labels.length > 1 ? ` (Part ${(selectedProductIdx || 0) + 1})` : '';

    const shareData = {
      title: `${rawPatient} • #${rawCode} Compounding Label`,
      text: isEs
        ? `🏷️ Pharmapolis Label Studio • Paciente: ${rawPatient} • Prescripción: #${rawCode} • Fórmula${partText}: ${title}`
        : `🏷️ Pharmapolis Label Studio • Patient: ${rawPatient} • Prescription: #${rawCode} • Formula${partText}: ${title}`,
      url,
    };

    if (navigator?.share && typeof navigator.canShare === 'function' && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Web Share API error:', err);
        }
      }
    }

    if (navigator?.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2500);
    }
  };

  const handleShareWhatsApp = () => {
    if (typeof window === 'undefined') return;
    const url = getShareUrl();
    const rawPatient = currentItem.patientName || currentItem.patient?.name || baseItem.patientName || 'Patient';
    const rawCode = currentItem.fileNumber || currentItem.rxCode || baseItem.fileNumber || baseItem.id || '';
    const title = currentItem.productTitle || currentItem.productName || 'Compounded Pharmaceutical Formulation';
    const partText = labels.length > 1 ? ` (Part ${(selectedProductIdx || 0) + 1})` : '';

    const text = isEs
      ? `🏷️ *Pharmapolis Compounding Label Studio*\n👤 *Paciente:* ${rawPatient}\n📋 *Prescripción:* #${rawCode}\n💊 *Fórmula${partText}:* ${title}\n🔗 *Ver y Editar Etiqueta:* ${url}`
      : `🏷️ *Pharmapolis Compounding Label Studio*\n👤 *Patient:* ${rawPatient}\n📋 *Prescription:* #${rawCode}\n💊 *Formula${partText}:* ${title}\n🔗 *View & Edit Label:* ${url}`;

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadZpl = () => {
    if (!dateValidation.valid) {
      const msg = isEs ? dateValidation.messageEs : dateValidation.messageEn;
      setFirebaseSaveError(msg);
      toast.error(msg);
      return;
    }
    const zplString = generateLabelZpl(currentItem, dpi);
    const blob = new Blob([zplString], { type: 'text/plain;charset=utf-8' });
    const rawPatient = currentItem.patientName || 'PATIENT';
    const cleanPatient = String(rawPatient).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    triggerBrowserDownload(blob, `PHARMAPOLIS_LABEL_${cleanPatient}_${currentItem.batchCode || 'LOT'}.zpl`);
    recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'zpl' });
    toast.success(isEs ? 'Código ZPL descargado' : 'ZPL label downloaded');
  };

  const handleCopyZpl = () => {
    const zplString = generateLabelZpl(currentItem, dpi);
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(zplString);
      setCopiedZpl(true);
      setTimeout(() => setCopiedZpl(false), 2500);
    }
  };

  const handleCopyLink = () => {
    if (currentItem.targetRxUrl) {
      navigator.clipboard.writeText(currentItem.targetRxUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDownloadPng = async () => {
    if (!dateValidation.valid) {
      const msg = isEs ? dateValidation.messageEs : dateValidation.messageEn;
      setFirebaseSaveError(msg);
      toast.error(msg);
      return;
    }
    let cleanup = () => {};
    try {
      setIsGeneratingPng(true);
      const resolved = await resolveLabelSvgElement({
        svgContainerRef,
        item: currentItem,
        labels,
        labelsCount: labels.length || 1,
        selectedProductIdx,
        variant: activeVariant,
        widthMm: dimensions.widthMm,
        heightMm: dimensions.heightMm,
        colorMode,
        boldPosology,
      });
      cleanup = resolved.cleanup;
      const svgEl = resolved.svgEl;
      if (!svgEl) {
        throw new Error(isEs ? 'No se pudo renderizar la etiqueta' : 'Could not render label SVG');
      }

      const canvas = await svgElementToPngCanvas(svgEl, exportWidthPx, exportHeightPx);
      const pngBlob = await canvasToPngBlobWithDpi(canvas, dpi);
      const nameSegments = buildLabelFilenameSegments({
        currentItem,
        labels,
        selectedProductIdx,
        dimensions,
        activeVariant,
        dpi,
        includeDpi: true,
      });
      triggerBrowserDownload(pngBlob, `${nameSegments.join('_')}.png`);
      recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'png' });
      toast.success(isEs ? 'Etiqueta PNG descargada' : 'PNG label downloaded');
    } catch (err) {
      console.error('Error generating PNG:', err);
      const msg = isEs ? 'No se pudo descargar la etiqueta PNG' : 'Could not download PNG label';
      setFirebaseSaveError(msg);
      toast.error(err?.message ? `${msg}: ${err.message}` : msg);
    } finally {
      cleanup();
      setIsGeneratingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!dateValidation.valid) {
      const msg = isEs ? dateValidation.messageEs : dateValidation.messageEn;
      setFirebaseSaveError(msg);
      toast.error(msg);
      return;
    }
    let cleanup = () => {};
    try {
      setIsGeneratingPdf(true);
      const resolved = await resolveLabelSvgElement({
        svgContainerRef,
        item: currentItem,
        labels,
        labelsCount: labels.length || 1,
        selectedProductIdx,
        variant: activeVariant,
        widthMm: dimensions.widthMm,
        heightMm: dimensions.heightMm,
        colorMode,
        boldPosology,
      });
      cleanup = resolved.cleanup;
      const svgElement = resolved.svgEl;
      if (!svgElement) {
        throw new Error(isEs ? 'No se pudo renderizar la etiqueta' : 'Could not render label SVG');
      }

      const { PDFDocument } = await import('pdf-lib');
      const { embedSvgIntoPdfLibPage } = await import('@/utils/labels/vectorPdfEngine');
      const mmToPt = (v) => v * (72 / 25.4);

      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([mmToPt(dimensions.widthMm), mmToPt(dimensions.heightMm)]);
      await embedSvgIntoPdfLibPage(pdfDoc, page, svgElement, {
        xMm: 0,
        yTopMm: 0,
        pageHeightMm: dimensions.heightMm,
        widthMm: dimensions.widthMm,
        heightMm: dimensions.heightMm,
        dpi: Math.max(dpi, 600),
      });

      const nameSegments = buildLabelFilenameSegments({
        currentItem,
        labels,
        selectedProductIdx,
        dimensions,
        activeVariant,
        dpi,
        includeDpi: false,
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      triggerBrowserDownload(blob, `${nameSegments.join('_')}.pdf`);
      recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'pdf' });
      toast.success(isEs ? 'Etiqueta PDF descargada' : 'PDF label downloaded');
    } catch (innerErr) {
      console.error('Error generating PDF:', innerErr);
      const msg = isEs ? 'No se pudo descargar la etiqueta PDF' : 'Could not download PDF label';
      setFirebaseSaveError(msg);
      toast.error(innerErr?.message ? `${msg}: ${innerErr.message}` : msg);
    } finally {
      cleanup();
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadZipPackage = async () => {
    if (!dateValidation.valid) {
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      return;
    }
    setIsGeneratingZip(true);
    let root = null;
    let host = null;
    try {
      const [{ default: JSZip }, { createRoot }, { flushSync }] = await Promise.all([
        import('jszip'),
        import('react-dom/client'),
        import('react-dom'),
      ]);
      const zip = new JSZip();
      host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-99999px;top:0;width:1500px;pointer-events:none;';
      document.body.appendChild(host);
      root = createRoot(host);

      const clean = (v, fallback = '') => String(v || fallback).trim().replace(/[^a-zA-Z0-9-]/g, '_').toUpperCase();
      const variants = [['backQr', 'DELIVERY'], ['shipping', 'SHIPPING']];
      const manifest = [];
      const first = editedOverrides[0] ? { ...labels[0], ...editedOverrides[0] } : labels[0];
      const rxClean = clean(first?.fileNumber || first?.rxCode || first?.id, 'RX');
      const patientClean = clean(first?.patientName || first?.patient?.name);
      const folder = [rxClean, patientClean].filter(Boolean).join('_');

      for (let idx = 0; idx < labels.length; idx++) {
        const item = editedOverrides[idx] ? { ...labels[idx], ...editedOverrides[idx] } : labels[idx];
        const partTag = labels.length > 1 ? `PART-${item.phaseNumber || idx + 1}` : '';
        for (const [variantKey, variantName] of variants) {
          flushSync(() => {
            root.render(
              <PharmapolisLabelSvg
                labelData={item}
                variant={variantKey}
                widthMm={dimensions.widthMm}
                heightMm={dimensions.heightMm}
                colorMode={colorMode}
                showCutGuides={false}
                boldPosology={boldPosology}
              />
            );
          });
          const svgEl = host.querySelector('svg');
          if (!svgEl) continue;
          const dataUrl = await svgElementToImageData(svgEl, dimensions.widthMm, dimensions.heightMm, dpi);
          const blob = await (await fetch(dataUrl)).blob();
          const fileName = [rxClean, patientClean, partTag, variantName, `${dpi}DPI`].filter(Boolean).join('_') + '.png';
          zip.file(`${folder}/${variantName}/${fileName}`, blob);
          manifest.push({
            part: item.phaseNumber || idx + 1,
            variant: variantName,
            file: `${variantName}/${fileName}`,
            title: variantKey === 'shipping'
              ? (item.shippingTitle || getCustomsFriendlySuggestions(item, labels)[0])
              : (item.productTitle || item.productName || ''),
            customsRisks: variantKey === 'shipping' ? findCustomsRisks(item) : undefined,
          });
        }
      }

      zip.file(`${folder}/manifest.json`, JSON.stringify({ generatedAt: new Date().toISOString(), dpi, files: manifest }, null, 2));
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      triggerBrowserDownload(zipBlob, `${folder}_LABELS.zip`);
      toast.success(isEs ? 'Paquete ZIP descargado' : 'ZIP package downloaded');
    } catch (err) {
      console.error('Error generating labels ZIP:', err);
      const msg = isEs ? 'No se pudo generar el ZIP' : 'Could not generate the ZIP';
      setFirebaseSaveError(msg);
      toast.error(msg);
      setTimeout(() => setFirebaseSaveError(null), 4000);
    } finally {
      if (root) root.unmount();
      if (host) host.remove();
      setIsGeneratingZip(false);
    }
  };

  const handleDownloadAllPdf = async (mode = 'individual') => {
    if (!dateValidation.valid) {
      const msg = isEs ? dateValidation.messageEs : dateValidation.messageEn;
      setFirebaseSaveError(msg);
      toast.error(msg);
      return;
    }
    const cleanups = [];
    try {
      setIsGeneratingPdf(true);
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const { embedSvgIntoPdfLibPage } = await import('@/utils/labels/vectorPdfEngine');
      const mmToPt = (v) => v * (72 / 25.4);
      const pdfDoc = await PDFDocument.create();
      let outFilename = '';

      const resolveBulkSvg = async (idx) => {
        const container = document.getElementById(`pharmapolis-bulk-label-${idx}`);
        const domSvg = container?.querySelector('svg[viewBox]') || container?.querySelector('svg');
        if (domSvg) return domSvg;
        const item = editedOverrides[idx] ? { ...labels[idx], ...editedOverrides[idx] } : labels[idx];
        const rendered = await renderLabelSvgOffscreen({
          item,
          labels,
          labelsCount: labels.length || 1,
          selectedProductIdx: idx,
          variant: activeVariant,
          widthMm: dimensions.widthMm,
          heightMm: dimensions.heightMm,
          colorMode,
          boldPosology,
        });
        cleanups.push(rendered.cleanup);
        return rendered.svgEl;
      };

      if (mode === 'a4_sheet') {
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontB = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const STICKER_W = 75;
        const STICKER_H = 45;
        const MARGIN_LEFT = 25;
        const MARGIN_TOP = 25;
        const COL_GAP = 10;
        const ROW_GAP = 5;
        const COLS = 2;
        const ROWS = 5;
        const STICKERS_PER_PAGE = COLS * ROWS;
        const totalPages = Math.max(1, Math.ceil(labels.length / STICKERS_PER_PAGE));

        for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
          const page = pdfDoc.addPage([mmToPt(210), mmToPt(297)]);
          page.drawText(`PHARMAPOLIS COMPOUNDING PHARMACY - A4 PRESCRIPTION LABELS (75 x 45 mm) | Sheet ${pageIdx + 1}/${totalPages}`, {
            x: mmToPt(MARGIN_LEFT),
            y: mmToPt(297 - 14),
            size: 8,
            font: fontB,
            color: rgb(0.28, 0.33, 0.41),
          });
          page.drawText(`High-Precision Resolution (600 DPI) | Generated ${new Date().toLocaleDateString('en-GB')}`, {
            x: mmToPt(MARGIN_LEFT),
            y: mmToPt(297 - 18),
            size: 7,
            font,
            color: rgb(0.58, 0.64, 0.72),
          });

          const pageLabels = labels.slice(pageIdx * STICKERS_PER_PAGE, (pageIdx + 1) * STICKERS_PER_PAGE);
          for (let i = 0; i < pageLabels.length; i++) {
            const globalIdx = pageIdx * STICKERS_PER_PAGE + i;
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const x = MARGIN_LEFT + col * (STICKER_W + COL_GAP);
            const y = MARGIN_TOP + row * (STICKER_H + ROW_GAP);

            const svgEl = await resolveBulkSvg(globalIdx);
            if (svgEl) {
              await embedSvgIntoPdfLibPage(pdfDoc, page, svgEl, {
                xMm: x,
                yTopMm: y,
                pageHeightMm: 297,
                widthMm: STICKER_W,
                heightMm: STICKER_H,
                dpi: 600,
              });
              page.drawRectangle({
                x: mmToPt(x),
                y: mmToPt(297 - y - STICKER_H),
                width: mmToPt(STICKER_W),
                height: mmToPt(STICKER_H),
                borderColor: rgb(0.89, 0.91, 0.94),
                borderWidth: 0.5,
              });
            }
          }
        }

        const dateStr = new Date().toISOString().slice(0, 10);
        const variantTag = activeVariant === 'shipping' ? 'SHIPPING' : 'DELIVERY';
        outFilename = `PHARMAPOLIS_A4_${variantTag}_SHEET_${labels.length}_LABELS_${dateStr}.pdf`;
      } else {
        for (let idx = 0; idx < labels.length; idx++) {
          const page = pdfDoc.addPage([mmToPt(dimensions.widthMm), mmToPt(dimensions.heightMm)]);
          const svgEl = await resolveBulkSvg(idx);
          if (svgEl) {
            await embedSvgIntoPdfLibPage(pdfDoc, page, svgEl, {
              xMm: 0,
              yTopMm: 0,
              pageHeightMm: dimensions.heightMm,
              widthMm: dimensions.widthMm,
              heightMm: dimensions.heightMm,
              dpi: Math.max(dpi, 600),
            });
          }
        }

        const dateStr = new Date().toISOString().slice(0, 10);
        outFilename = `PHARMAPOLIS_LABELS_BULK_${labels.length}_ITEMS_${dimensions.widthMm}x${dimensions.heightMm}mm_${dateStr}.pdf`;
        recordLabelPrintEvent({ parts: labels.map((_, i) => i), partsCount: labels.length, trigger: 'modal_bulk' });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      triggerBrowserDownload(blob, outFilename);
      toast.success(isEs ? 'PDF múltiple descargado' : 'Bulk PDF downloaded');
    } catch (err) {
      console.error('Error generating bulk PDF:', err);
      const msg = isEs ? 'No se pudo generar el PDF múltiple' : 'Could not generate bulk PDF';
      setFirebaseSaveError(msg);
      toast.error(err?.message ? `${msg}: ${err.message}` : msg);
    } finally {
      cleanups.forEach((fn) => fn());
      setIsGeneratingPdf(false);
    }
  };

  return {
    isGeneratingPng,
    isGeneratingPdf,
    isGeneratingZip,
    copiedLink,
    copiedShareLink,
    copiedZpl,
    handleDownloadMarkdown,
    handleShareEditor,
    handleShareWhatsApp,
    handleDownloadZpl,
    handleCopyZpl,
    handleCopyLink,
    handleDownloadPng,
    handleDownloadPdf,
    handleDownloadZipPackage,
    handleDownloadAllPdf,
  };
}
