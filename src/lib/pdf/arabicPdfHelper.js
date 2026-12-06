import fs from 'fs';
import path from 'path';
import fontkit from '@pdf-lib/fontkit';
import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const BIDI_CTRL_RE = /[\u202A\u202B\u202C\u202D\u202E\u2066-\u2069]/g;

const MIRROR_MAP = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
};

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
 * Measures true rendered width of a single directional run using both
 * fontkit OpenType layout positions and pdf-lib widthOfTextAtSize,
 * taking the max so lines NEVER under-measure or overflow card borders.
 */
export function measureRunWidth(text, font, size) {
  if (!text) return 0;
  let wPdf;
  let wFk = 0;
  try {
    wPdf = font.widthOfTextAtSize(text, size);
  } catch {
    wPdf = text.length * size * 0.52;
  }
  try {
    const fkFont = font?.embedder?.font;
    if (fkFont && typeof fkFont.layout === 'function') {
      const run = fkFont.layout(text);
      const unitsPerEm = fkFont.unitsPerEm || 1000;
      const totalAdv = (run.positions || []).reduce((acc, p) => acc + (p?.xAdvance || 0), 0);
      wFk = totalAdv * (size / unitsPerEm);
    }
  } catch {
    wFk = wPdf;
  }
  return Math.max(wPdf, wFk);
}

/**
 * Reverses a punctuation-only odd-level run (no Arabic letters, so fontkit won't reverse it)
 * and mirrors paired brackets/parentheses.
 */
function mirrorNeutralRtlRun(str) {
  return [...str]
    .reverse()
    .map((ch) => MIRROR_MAP[ch] || ch)
    .join('');
}

/**
 * Splits a logical RTL/mixed Arabic+Latin string into UAX #9 visually-ordered runs
 * (left-to-right for PDF drawing) while keeping every Arabic run in RAW LOGICAL
 * Unicode so @pdf-lib/fontkit performs native OpenType GSUB/GPOS shaping ONCE
 * without double-reversal.
 */
export function splitRtlVisualRuns(logicalText = '') {
  const cleaned = sanitizeArabicPdfText(logicalText);
  if (!cleaned) return [];

  if (!ARABIC_RE.test(cleaned)) {
    return [{ text: cleaned, isRtl: false }];
  }

  // Isolate contiguous Latin/numeric clinical tokens (e.g., "300 mg", "MCM6 GG", "80.61%", "1-2-3")
  const isolated = cleaned.replace(
    /([A-Za-z0-9][A-Za-z0-9+.:/%_#'-]*(\s+[A-Za-z0-9][A-Za-z0-9+.:/%_#'-]*)*)/g,
    '\u202A$1\u202C'
  );

  const { levels } = bidi.getEmbeddingLevels(isolated, 'rtl');
  const chars = [...isolated];

  // Group consecutive code units with the same embedding level
  const runs = [];
  let i = 0;
  while (i < chars.length) {
    const lvl = levels[i] ?? 1;
    let buf = '';
    while (i < chars.length && (levels[i] ?? 1) === lvl) {
      buf += chars[i];
      i += 1;
    }
    const stripped = buf.replace(BIDI_CTRL_RE, '');
    if (stripped.length > 0) {
      runs.push({ raw: stripped, level: lvl });
    }
  }

  // Apply Unicode UAX #9 L2 visual reordering across runs (from maxLevel down to 1)
  let maxLevel = 0;
  for (const r of runs) {
    if (r.level > maxLevel) maxLevel = r.level;
  }
  for (let lvl = maxLevel; lvl >= 1; lvl -= 1) {
    let idx = 0;
    while (idx < runs.length) {
      if (runs[idx].level >= lvl) {
        let end = idx;
        while (end + 1 < runs.length && runs[end + 1].level >= lvl) {
          end += 1;
        }
        // Reverse slice [idx..end]
        let left = idx;
        let right = end;
        while (left < right) {
          const tmp = runs[left];
          runs[left] = runs[right];
          runs[right] = tmp;
          left += 1;
          right -= 1;
        }
        idx = end + 1;
      } else {
        idx += 1;
      }
    }
  }

  // Prepare drawText for each run:
  // - Odd level WITH Arabic letters -> raw logical Arabic (fontkit shapes + reverses natively!)
  //   Note: if an Arabic run has leading/trailing neutral brackets like "(جينات ", fontkit
  //   automatically mirrors them because fontkit sets direction='rtl' on Arabic runs.
  // - Odd level WITHOUT Arabic letters (pure punctuation/spaces like " (" or " | ") -> mirror manually.
  // - Even level (Latin/numbers) -> draw LTR as-is.
  return runs.map((r) => {
    const isRtl = r.level % 2 === 1;
    if (!isRtl) {
      return { text: r.raw, isRtl: false };
    }
    if (ARABIC_RE.test(r.raw)) {
      const mirroredBrackets = r.raw.replace(/[()[\]{}<>]/g, (ch) => MIRROR_MAP[ch] || ch);
      return { text: mirroredBrackets, isRtl: true };
    }
    return { text: mirrorNeutralRtlRun(r.raw), isRtl: true };
  });
}

/**
 * Legacy helper kept for compatibility and tests (returns visually-ordered run string).
 */
export function shapeArabicForPdf(logicalText = '') {
  const runs = splitRtlVisualRuns(logicalText);
  return runs.map((r) => r.text).join('');
}

/**
 * Measures full rendered width of a logical RTL line across all its visual runs.
 */
export function measureRtlLineWidth(logicalText, font, size) {
  const runs = splitRtlVisualRuns(logicalText);
  return runs.reduce((sum, r) => sum + measureRunWidth(r.text, font, size), 0);
}

/**
 * Wraps logical text to maxWidth (with 4% safety buffer) using exact OpenType run widths,
 * returning LOGICAL lines ready for drawRtlText.
 */
export function wrapRtlText(logicalText, font, size, maxWidth) {
  const cleaned = sanitizeArabicPdfText(logicalText);
  if (!cleaned) return [];
  const safeMaxWidth = Math.max(24, maxWidth * 0.90);
  const words = cleaned.split(/\s+/).filter(Boolean);
  const logicalLines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const width = measureRtlLineWidth(candidate, font, size);
    if (width <= safeMaxWidth || !current) {
      current = candidate;
    } else {
      logicalLines.push(current);
      current = word;
    }
  }
  if (current) logicalLines.push(current);
  return logicalLines;
}

/**
 * Draws a single RTL/mixed line anchored cleanly at rightX (rightmost glyph ends at rightX).
 * Optionally shrinks font size if maxWidth is supplied and a single unbroken line exceeds it.
 */
export function drawRtlText(page, logicalText, { rightX, y, size, font, color, maxWidth = null }) {
  const runs = splitRtlVisualRuns(logicalText);
  if (!runs.length) return 0;

  let effectiveSize = size;
  let measuredRuns = runs.map((r) => ({
    ...r,
    width: measureRunWidth(r.text, font, effectiveSize),
  }));
  let totalWidth = measuredRuns.reduce((sum, r) => sum + r.width, 0);

  // Auto-fit single-line headings if maxWidth is provided and line is wider than allowed
  if (maxWidth && totalWidth > maxWidth && totalWidth > 0) {
    const scale = Math.max(0.68, (maxWidth * 0.97) / totalWidth);
    effectiveSize = Number((size * scale).toFixed(2));
    measuredRuns = runs.map((r) => ({
      ...r,
      width: measureRunWidth(r.text, font, effectiveSize),
    }));
    totalWidth = measuredRuns.reduce((sum, r) => sum + r.width, 0);
  }

  let curX = rightX - totalWidth;
  for (const r of measuredRuns) {
    if (r.text) {
      page.drawText(r.text, {
        x: curX,
        y,
        size: effectiveSize,
        font,
        color,
      });
    }
    curX += r.width;
  }
  return totalWidth;
}

/**
 * Draws a wrapped RTL paragraph anchored cleanly to rightX and returns bottom Y.
 */
export function drawRtlWrappedBlock(
  page,
  logicalText,
  { rightX, y, size, font, color, maxWidth, lineHeight, maxLines = 12 }
) {
  const logicalLines = wrapRtlText(logicalText, font, size, maxWidth).slice(0, maxLines);
  let curY = y;
  for (const line of logicalLines) {
    drawRtlText(page, line, { rightX, y: curY, size, font, color, maxWidth });
    curY -= lineHeight;
  }
  return curY;
}
