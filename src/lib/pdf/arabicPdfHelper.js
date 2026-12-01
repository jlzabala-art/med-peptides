import fs from 'fs';
import path from 'path';
import fontkit from '@pdf-lib/fontkit';
import ArabicReshaper from 'arabic-reshaper';
import bidiFactory from 'bidi-js';

const reshaper = ArabicReshaper.default || ArabicReshaper;
const bidi = bidiFactory();

let cachedRegularBytes = null;
let cachedBoldBytes = null;

function loadFontBytes(fileName) {
  const fontPath = path.join(process.cwd(), 'public', 'fonts', 'arabic', fileName);
  return fs.readFileSync(fontPath);
}

/**
 * Registers @pdf-lib/fontkit and embeds self-hosted IBM Plex Sans Arabic TTF fonts.
 */
export async function registerArabicFonts(pdfDoc) {
  pdfDoc.registerFontkit(fontkit.default || fontkit);
  if (!cachedRegularBytes) {
    cachedRegularBytes = loadFontBytes('IBMPlexSansArabic-Regular.ttf');
  }
  if (!cachedBoldBytes) {
    cachedBoldBytes = loadFontBytes('IBMPlexSansArabic-Bold.ttf');
  }
  const arRegular = await pdfDoc.embedFont(cachedRegularBytes);
  const arBold = await pdfDoc.embedFont(cachedBoldBytes);
  return { arRegular, arBold };
}

/**
 * Sanitizes characters unsupported in TTF font subsets (emojis, control chars)
 * while preserving full Unicode Arabic, Latin, numbers, and punctuation.
 */
export function sanitizeArabicPdfText(input = '') {
  if (input == null) return '';
  return String(input)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replaceAll('\uFE0F', '')
    .replaceAll('→', '←')
    .replaceAll('≥', '>=')
    .replaceAll('≤', '<=')
    .replace(/\r?\n+/g, ' ')
    .trim();
}

/**
 * Wraps contiguous Latin/numeric clinical spans (e.g., "300 mg", "MCM6 GG", "1-2-3", "88%")
 * with LRE/PDF controls before BiDi visual reordering so mixed Arabic + Latin phrases render accurately.
 */
export function shapeArabicForPdf(logicalText = '') {
  const cleaned = sanitizeArabicPdfText(logicalText);
  if (!cleaned) return '';
  const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(cleaned);
  if (!hasArabic) return cleaned;

  const isolated = cleaned.replace(
    /([A-Za-z0-9][A-Za-z0-9+.:/%_#'-]*(\s+[A-Za-z0-9][A-Za-z0-9+.:/%_#'-]*)*)/g,
    '\u202A$1\u202C'
  );
  const reshaped = reshaper.convertArabic(isolated);
  const levels = bidi.getEmbeddingLevels(reshaped, 'rtl');
  const visual = bidi.getReorderedString(reshaped, levels);
  return visual.replace(/[\u202A\u202B\u202C\u202D\u202E\u2066-\u2069]/g, '');
}

/**
 * Wraps logical text to maxWidth by measuring shaped visual lines, then returns
 * independently shaped visual lines ready for right-aligned RTL drawing.
 */
export function wrapRtlText(logicalText, font, size, maxWidth) {
  const cleaned = sanitizeArabicPdfText(logicalText);
  if (!cleaned) return [];
  const words = cleaned.split(/\s+/).filter(Boolean);
  const logicalLines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const visualCandidate = shapeArabicForPdf(candidate);
    let width;
    try {
      width = font.widthOfTextAtSize(visualCandidate, size);
    } catch {
      width = candidate.length * size * 0.52;
    }
    if (width <= maxWidth || !current) {
      current = candidate;
    } else {
      logicalLines.push(current);
      current = word;
    }
  }
  if (current) logicalLines.push(current);
  return logicalLines.map((line) => shapeArabicForPdf(line));
}

/**
 * Draws a single RTL line anchored at rightX.
 */
export function drawRtlText(page, logicalText, { rightX, y, size, font, color }) {
  const visual = shapeArabicForPdf(logicalText);
  if (!visual) return 0;
  const w = font.widthOfTextAtSize(visual, size);
  page.drawText(visual, {
    x: rightX - w,
    y,
    size,
    font,
    color,
  });
  return w;
}

/**
 * Draws a wrapped RTL paragraph anchored cleanly to rightX and returns bottom Y.
 */
export function drawRtlWrappedBlock(
  page,
  logicalText,
  { rightX, y, size, font, color, maxWidth, lineHeight, maxLines = 12 }
) {
  const visualLines = wrapRtlText(logicalText, font, size, maxWidth).slice(0, maxLines);
  let curY = y;
  for (const visual of visualLines) {
    const w = font.widthOfTextAtSize(visual, size);
    page.drawText(visual, {
      x: rightX - w,
      y: curY,
      size,
      font,
      color,
    });
    curY -= lineHeight;
  }
  return curY;
}
