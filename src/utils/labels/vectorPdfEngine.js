/**
 * vectorPdfEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * High-precision SVG-to-PDF rendering engine using pdf-lib + @pdfme/generator.
 */

export function prepareSvgForVectorPdf(svgEl, { customSansFamily = null, customSerifFamily = null } = {}) {
  const clonedSvg = svgEl.cloneNode(true);
  if (!clonedSvg.getAttribute('xmlns')) {
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const viewBox = clonedSvg.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      clonedSvg.setAttribute('width', String(parts[2]));
      clonedSvg.setAttribute('height', String(parts[3]));
    }
  }
  clonedSvg.style.borderRadius = '0';

  const textNodes = clonedSvg.querySelectorAll('text, tspan');
  textNodes.forEach((node) => {
    const ff = (node.getAttribute('font-family') || '').toLowerCase();
    if (ff.includes('georgia') || ff.includes('times') || ff.includes('serif')) {
      node.setAttribute('font-family', !ff.includes('sans-serif') ? (customSerifFamily || 'Times') : (customSansFamily || 'Helvetica'));
    } else if (ff) {
      node.setAttribute('font-family', customSansFamily || 'Helvetica');
    }
    const fw = node.getAttribute('font-weight');
    if (fw) {
      const num = parseInt(fw, 10);
      if (!Number.isNaN(num)) {
        node.setAttribute('font-weight', num >= 600 ? 'bold' : 'normal');
      }
    }
  });

  const walker = document.createTreeWalker(clonedSvg, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = walker.nextNode())) {
    if (textNode.nodeValue) {
      textNode.nodeValue = textNode.nodeValue
        .replace(/(?:☀️|🌙|🌅|🏷️|📦|🔄|⚠️)/g, '')
        .replace(/✔/g, '+')
        .replace(/\s*·\s*·\s*/g, ' · ');
    }
  }

  return clonedSvg;
}

export async function rasterizeSvgToImageData(svgEl, widthMm, heightMm, targetDpi = 600) {
  const widthPx = Math.round((widthMm / 25.4) * targetDpi);
  const heightPx = Math.round((heightMm / 25.4) * targetDpi);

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

export async function embedSvgIntoPdfLibPage(pdfDoc, page, svgEl, { xMm = 0, yTopMm = 0, pageHeightMm = 297, widthMm, heightMm, dpi = 600 }) {
  if (!svgEl || !pdfDoc || !page) return;
  const mmToPt = (mm) => mm * (72 / 25.4);
  const imgDataUrl = await rasterizeSvgToImageData(svgEl, widthMm, heightMm, dpi);
  const pngBytes = Uint8Array.from(atob(imgDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
  const pngImage = await pdfDoc.embedPng(pngBytes);
  const yPt = mmToPt(pageHeightMm - yTopMm - heightMm);
  page.drawImage(pngImage, {
    x: mmToPt(xMm),
    y: yPt,
    width: mmToPt(widthMm),
    height: mmToPt(heightMm),
  });
}

export { buildPdfmeLabelTemplate, renderPdfmeLabelBlob } from '@/pdf/pdfmeLabelRenderer';
