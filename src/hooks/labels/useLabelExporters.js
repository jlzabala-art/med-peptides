'use client';

import React, { useState } from 'react';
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
 * High-Precision SVG-to-Canvas rasterizer at specified physical DPI.
 */
async function svgElementToImageData(svgEl, widthMm, heightMm, targetDpi = 600) {
  const widthPx = Math.round((widthMm / 25.4) * targetDpi);
  const heightPx = Math.round((heightMm / 25.4) * targetDpi);
  const clonedSvg = svgEl.cloneNode(true);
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
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, widthPx, heightPx);
        ctx.drawImage(img, 0, 0, widthPx, heightPx);
        URL.revokeObjectURL(svgUrl);
        resolve(canvas.toDataURL('image/png', 1.0));
      } catch (err) {
        URL.revokeObjectURL(svgUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(svgUrl);
      reject(err);
    };
    img.src = svgUrl;
  });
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
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const rawPatient = currentItem.patientName || currentItem.patient?.name || '';
    const patientClean = rawPatient.trim().replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
    const rxCodeClean = String(currentItem.fileNumber || currentItem.rxCode || 'RX').trim().replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
    a.download = `PHARMAPOLIS_${patientClean || 'LABEL'}_${rxCodeClean}_spec.md`;
    a.click();
    URL.revokeObjectURL(url);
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
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      return;
    }
    const zplString = generateLabelZpl(currentItem, dpi);
    const blob = new Blob([zplString], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const rawPatient = currentItem.patientName || 'PATIENT';
    const cleanPatient = String(rawPatient).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    link.href = url;
    link.download = `PHARMAPOLIS_LABEL_${cleanPatient}_${currentItem.batchCode || 'LOT'}.zpl`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'zpl' });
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
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      return;
    }
    try {
      setIsGeneratingPng(true);
      const svgElement = svgContainerRef.current?.querySelector('svg');
      if (!svgElement) {
        setIsGeneratingPng(false);
        return;
      }

      const clonedSvg = svgElement.cloneNode(true);
      clonedSvg.setAttribute('width', `${exportWidthPx}px`);
      clonedSvg.setAttribute('height', `${exportHeightPx}px`);

      const svgXml = new XMLSerializer().serializeToString(clonedSvg);
      const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = exportWidthPx;
        canvas.height = exportHeightPx;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, exportWidthPx, exportHeightPx);
        ctx.drawImage(img, 0, 0, exportWidthPx, exportHeightPx);
        URL.revokeObjectURL(svgUrl);

        const pngBlob = await canvasToPngBlobWithDpi(canvas, dpi);
        const pngObjectUrl = URL.createObjectURL(pngBlob);
        const downloadLink = document.createElement('a');
        downloadLink.href = pngObjectUrl;

        const nameSegments = buildLabelFilenameSegments({
          currentItem,
          labels,
          selectedProductIdx,
          dimensions,
          activeVariant,
          dpi,
          includeDpi: true,
        });
        downloadLink.download = `${nameSegments.join('_')}.png`;
        downloadLink.click();
        recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'png' });
        setTimeout(() => URL.revokeObjectURL(pngObjectUrl), 2000);
        setIsGeneratingPng(false);
      };
      img.onerror = () => {
        setIsGeneratingPng(false);
      };
      img.src = svgUrl;
    } catch (err) {
      console.error('Error generating PNG:', err);
      setIsGeneratingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!dateValidation.valid) {
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      return;
    }
    try {
      setIsGeneratingPdf(true);
      const svgElement = svgContainerRef.current?.querySelector('svg');
      if (!svgElement) {
        setIsGeneratingPdf(false);
        return;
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
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${nameSegments.join('_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      recordLabelPrintEvent({ parts: [selectedProductIdx], partsCount: 1, trigger: 'pdf' });
    } catch (innerErr) {
      console.error('Error generating PDF:', innerErr);
    } finally {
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
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folder}_LABELS.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error('Error generating labels ZIP:', err);
      setFirebaseSaveError(isEs ? 'No se pudo generar el ZIP' : 'Could not generate the ZIP');
      setTimeout(() => setFirebaseSaveError(null), 4000);
    } finally {
      if (root) root.unmount();
      if (host) host.remove();
      setIsGeneratingZip(false);
    }
  };

  const handleDownloadAllPdf = async (mode = 'individual') => {
    if (!dateValidation.valid) {
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      return;
    }
    try {
      setIsGeneratingPdf(true);
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const { embedSvgIntoPdfLibPage } = await import('@/utils/labels/vectorPdfEngine');
      const mmToPt = (v) => v * (72 / 25.4);
      const pdfDoc = await PDFDocument.create();
      let outFilename = '';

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

            const container = document.getElementById(`pharmapolis-bulk-label-${globalIdx}`);
            const svgEl = container?.querySelector('svg');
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
          const container = document.getElementById(`pharmapolis-bulk-label-${idx}`);
          const svgEl = container?.querySelector('svg');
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
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      console.error('Error generating bulk PDF:', err);
    } finally {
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
