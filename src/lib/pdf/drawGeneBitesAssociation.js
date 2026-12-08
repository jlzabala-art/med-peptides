import fs from 'fs';
import path from 'path';

let cachedPngBytes = null;

function getGeneBitesPngBytes() {
  if (cachedPngBytes) return cachedPngBytes;
  try {
    const logoPath = path.join(process.cwd(), 'public', 'images', 'partners', 'genebites-logo.png');
    if (fs.existsSync(logoPath)) {
      cachedPngBytes = fs.readFileSync(logoPath);
      return cachedPngBytes;
    }
  } catch {
    // non-fatal if logo asset unavailable
  }
  return null;
}

/**
 * Draws a discreet, non-intrusive "In association with [GeneBites® PNG]" badge
 * in the bottom-right footer of a pdf-lib page.
 */
export async function drawGeneBitesAssociation(pdfDoc, page, { isEs = false, font, color, y = 20, rightMargin = 36 } = {}) {
  try {
    const bytes = getGeneBitesPngBytes();
    if (!bytes || !pdfDoc || !page) return;
    const pngImg = await pdfDoc.embedPng(bytes);
    const targetH = 26;
    const scale = targetH / pngImg.height;
    const targetW = pngImg.width * scale;
    const { width } = page.getSize();

    const labelText = isEs ? 'En asociación con' : 'In association with';
    const labelW = font ? font.widthOfTextAtSize(labelText, 7.2) : 64;
    const logoX = width - rightMargin - targetW;
    const labelX = logoX - labelW - 8;

    if (font && color) {
      page.drawText(labelText, {
        x: labelX,
        y: y + targetH / 2 - 2.5,
        size: 7.2,
        font,
        color,
      });
    }

    page.drawImage(pngImg, {
      x: logoX,
      y,
      width: targetW,
      height: targetH,
    });
  } catch {
    // non-fatal
  }
}
