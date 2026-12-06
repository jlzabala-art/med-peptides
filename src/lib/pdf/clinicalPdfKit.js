import { rgb } from 'pdf-lib';

/**
 * Universal WinAnsi font and text sanitizer (prevents WinAnsi encoding crashes in pdf-lib).
 */
export const sanitizePdfText = (str = '') => {
  if (!str || typeof str !== 'string') return '';
  const map = {
    '🥬': '[Veg]', '🐟': '[Fish]', '🫒': '[Oil]', '🍵': '[Tea]', '🥗': '[Diet]',
    '🌍': '[Global]', '✨': '[*]', '⚡': '[!]', '🧠': '[Brain]',
    '≥': '>=', '≤': '<=', '•': '-', '·': '|', '—': '-', '–': '-', '≈': '~',
    'µ': 'u', '²': '2', 'º': 'o', '®': '(R)', '™': '(TM)', '€': 'EUR',
    '→': '->', '←': '<-', '×': 'x', '✓': 'OK'
  };
  let res = str;
  for (const [k, v] of Object.entries(map)) {
    res = res.replaceAll(k, v);
  }
  // Keep printable ASCII + WinAnsi Latin-1 accents (á é í ó ú ñ Á É Í Ó Ú Ñ ü Ü ¿ ¡)
  return res.replace(/[^\x20-\x7E\xA1-\xFF\t\n\r]/g, '');
};

/**
 * Patches PDFDocument and embedded fonts so that all drawn text is automatically sanitized.
 */
export function patchPdfDoc(pdfDoc, fonts = {}) {
  Object.values(fonts).forEach(font => {
    if (!font || !font.widthOfTextAtSize) return;
    const origWidth = font.widthOfTextAtSize.bind(font);
    font.widthOfTextAtSize = (t, s) => origWidth(sanitizePdfText(t), s);
  });

  const origAddPage = pdfDoc.addPage.bind(pdfDoc);
  pdfDoc.addPage = (dims) => {
    const pg = origAddPage(dims);
    const origDrawText = pg.drawText.bind(pg);
    pg.drawText = (text, options) => origDrawText(sanitizePdfText(text), options);
    return pg;
  };

  return pdfDoc;
}

/**
 * Robust word-wrapping calculator for pdf-lib text blocks.
 */
export const getWrappedLines = (text, font, size, maxWidth) => {
  if (!text) return [];
  const clean = sanitizePdfText(text);
  const words = clean.trim().split(/\s+/);
  const lines = [];
  let curLine = '';

  for (const word of words) {
    const testLine = curLine ? `${curLine} ${word}` : word;
    const testW = font.widthOfTextAtSize(testLine, size);
    if (testW <= maxWidth) {
      curLine = testLine;
    } else {
      if (curLine) lines.push(curLine);
      curLine = word;
    }
  }
  if (curLine) lines.push(curLine);
  return lines;
};

/**
 * Measures wrapped lines by real glyph width and returns `{ lines, height }`.
 * If text exceeds `maxLines`, trims the final line cleanly at a word boundary
 * with an ellipsis ("...") — never chopping a word in half.
 */
export const measureWrappedBlock = (text, { font, size, maxWidth, lineHeight = size * 1.32, maxLines = 10 }) => {
  const allLines = getWrappedLines(text, font, size, maxWidth);
  if (allLines.length <= maxLines) {
    return { lines: allLines, height: allLines.length * lineHeight, truncated: false };
  }
  const clipped = allLines.slice(0, maxLines);
  let last = clipped[maxLines - 1] || '';
  const suffix = '...';
  while (last.length > 0 && font.widthOfTextAtSize(`${last}${suffix}`, size) > maxWidth) {
    const lastSpace = last.lastIndexOf(' ');
    last = lastSpace > 0 ? last.slice(0, lastSpace) : last.slice(0, -1);
  }
  clipped[maxLines - 1] = `${last.replace(/[,;:\-–—]+$/, '')}${suffix}`;
  return { lines: clipped, height: clipped.length * lineHeight, truncated: true };
};

/**
 * Fits a string onto a single line strictly within `maxWidth` (in pt),
 * trimming cleanly at a word boundary with "..." rather than mid-word.
 */
export const fitSingleLineByWord = (text, font, size, maxWidth) => {
  const clean = sanitizePdfText(text || '').trim();
  if (!clean) return '';
  if (!font || !maxWidth || font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  const words = clean.split(/\s+/);
  const suffix = '...';
  let acc = '';
  for (const w of words) {
    const candidate = acc ? `${acc} ${w}` : w;
    if (font.widthOfTextAtSize(`${candidate}${suffix}`, size) <= maxWidth) {
      acc = candidate;
    } else {
      break;
    }
  }
  if (!acc) {
    // Fallback for a single ultra-long token
    let out = clean;
    while (out.length > 1 && font.widthOfTextAtSize(`${out}${suffix}`, size) > maxWidth) {
      out = out.slice(0, -1);
    }
    return `${out}${suffix}`;
  }
  return `${acc.replace(/[,;:\-–—]+$/, '')}${suffix}`;
};

/**
 * Draws a wrapped text block with line height spacing and returns the bottom Y coordinate.
 */
export const drawWrappedBlock = (targetPage, text, { x, y, size, font, color, maxWidth, lineHeight, maxLines = 10 }) => {
  const { lines } = measureWrappedBlock(text, { font, size, maxWidth, lineHeight, maxLines });
  let curY = y;
  for (const line of lines) {
    targetPage.drawText(line, { x, y: curY, size, font, color });
    curY -= lineHeight;
  }
  return curY;
};

/**
 * Draws a crisp vector circular donut gauge in pdf-lib (clockwise from 12 o'clock).
 */
export function drawPdfDonutGauge(
  page,
  {
    cx,
    cy,
    r = 16,
    thickness = 3.5,
    percent = 50,
    color = rgb(26 / 255, 115 / 255, 232 / 255),
    trackColor = rgb(226 / 255, 232 / 255, 240 / 255),
    font = null,
    fontSize = 6.8,
    textColor = rgb(15 / 255, 23 / 255, 42 / 255),
  }
) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const totalSteps = 44;
  const filledSteps = Math.max(1, Math.round((clamped / 100) * totalSteps));

  const pt = (step) => {
    const angle = Math.PI / 2 - (step / totalSteps) * 2 * Math.PI;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  // Full background track ring
  for (let i = 0; i < totalSteps; i += 1) {
    const a = pt(i);
    const b = pt(i + 1);
    page.drawLine({ start: a, end: b, thickness, color: trackColor });
  }
  // Filled progress arc
  for (let i = 0; i < filledSteps; i += 1) {
    const a = pt(i);
    const b = pt(i + 1);
    page.drawLine({ start: a, end: b, thickness: thickness + 0.3, color });
  }

  if (font) {
    const label = `${clamped}%`;
    const lw = font.widthOfTextAtSize(label, fontSize);
    page.drawText(label, {
      x: cx - lw / 2,
      y: cy - fontSize * 0.36,
      size: fontSize,
      font,
      color: textColor,
    });
  }
}

/**
 * Draws a crisp vector N-axis metabolic radar chart in pdf-lib.
 */
export function drawPdfRadarChart(
  page,
  {
    cx,
    cy,
    radius = 54,
    labels = [],
    values = [],
    vertexColors = [],
    strokeColor = rgb(26 / 255, 115 / 255, 232 / 255),
    gridColor = rgb(218 / 255, 220 / 255, 224 / 255),
    font = null,
    labelSize = 5.8,
    labelColor = rgb(60 / 255, 64 / 255, 67 / 255),
  }
) {
  const n = values.length;
  if (n < 3) return;
  const angleFor = (idx) => Math.PI / 2 - (idx * 2 * Math.PI) / n;

  // Concentric reference rings (25%, 50%, 75%, 100%)
  for (const pct of [0.25, 0.5, 0.75, 1.0]) {
    const r = radius * pct;
    for (let i = 0; i < n; i += 1) {
      const a1 = angleFor(i);
      const a2 = angleFor((i + 1) % n);
      page.drawLine({
        start: { x: cx + r * Math.cos(a1), y: cy + r * Math.sin(a1) },
        end: { x: cx + r * Math.cos(a2), y: cy + r * Math.sin(a2) },
        thickness: pct === 0.5 ? 0.9 : 0.55,
        color: gridColor,
      });
    }
  }

  // Radial spokes + outer labels
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = angleFor(i);
    const ox = cx + radius * Math.cos(a);
    const oy = cy + radius * Math.sin(a);
    page.drawLine({ start: { x: cx, y: cy }, end: { x: ox, y: oy }, thickness: 0.55, color: gridColor });

    const v = Math.max(8, Math.min(100, Number(values[i]) || 0)) / 100;
    pts.push({ x: cx + radius * v * Math.cos(a), y: cy + radius * v * Math.sin(a), col: vertexColors[i] || strokeColor });

    if (font && labels[i]) {
      const lbl = String(labels[i]).slice(0, 12);
      const lw = font.widthOfTextAtSize(lbl, labelSize);
      const lx = cx + (radius + 14) * Math.cos(a) - lw / 2;
      const ly = cy + (radius + 11) * Math.sin(a) - labelSize * 0.35;
      page.drawText(lbl, { x: lx, y: ly, size: labelSize, font, color: labelColor });
    }
  }

  // Data polygon outline + vertex dots
  for (let i = 0; i < n; i += 1) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    page.drawLine({ start: { x: p1.x, y: p1.y }, end: { x: p2.x, y: p2.y }, thickness: 1.6, color: strokeColor });
  }
  for (const p of pts) {
    page.drawCircle({ x: p.x, y: p.y, size: 2.8, color: p.col, borderColor: rgb(1, 1, 1), borderWidth: 0.8 });
  }
}

/**
 * Standard Clinical PDF RGB Color Palette & GCP Semantic Tokens
 */
export const pdfColors = {
  navyPrimary: rgb(0 / 255, 54 / 255, 102 / 255),       // #003666
  tealAccent: rgb(13 / 255, 148 / 255, 136 / 255),      // #0d9488
  darkSlate: rgb(15 / 255, 23 / 255, 42 / 255),         // #0f172a
  mutedSlate: rgb(100 / 255, 116 / 255, 139 / 255),    // #64748b
  lightBg: rgb(248 / 255, 250 / 255, 252 / 255),        // #f8fafc
  cardBorder: rgb(226 / 255, 232 / 255, 240 / 255),    // #e2e8f0
  white: rgb(1, 1, 1),

  // Traffic Light Semantic Colors
  greenBorder: rgb(34 / 255, 197 / 255, 94 / 255),     // #22c55e
  greenBg: rgb(240 / 255, 253 / 255, 244 / 255),        // #f0fdf4
  greenText: rgb(21 / 255, 128 / 255, 61 / 255),        // #15803d

  amberBorder: rgb(245 / 255, 158 / 255, 11 / 255),    // #f59e0b
  amberBg: rgb(254 / 255, 243 / 255, 199 / 255),        // #fef3c7
  amberText: rgb(180 / 255, 83 / 255, 9 / 255),         // #b45309
  amberDark: rgb(180 / 255, 83 / 255, 9 / 255),

  redBorder: rgb(239 / 255, 68 / 255, 68 / 255),        // #ef4444
  redBg: rgb(254 / 255, 242 / 255, 242 / 255),          // #fef2f2
  redText: rgb(185 / 255, 28 / 255, 28 / 255),          // #b91c1c
  alertRed: rgb(185 / 255, 28 / 255, 28 / 255),
  badgeRedBg: rgb(254 / 255, 242 / 255, 242 / 255),

  blueBorder: rgb(2 / 255, 132 / 255, 199 / 255),       // #0284c7
  blueBg: rgb(224 / 255, 242 / 255, 254 / 255),         // #e0f2fe
  blueDark: rgb(2 / 255, 132 / 255, 199 / 255),

  emeraldDark: rgb(22 / 255, 163 / 255, 74 / 255),      // #16a34a
  emeraldBg: rgb(240 / 255, 253 / 255, 244 / 255),

  purpleDark: rgb(124 / 255, 58 / 255, 237 / 255),      // #7c3aed
  purpleBg: rgb(243 / 255, 232 / 255, 255 / 255),        // #f3e8ff

  // Google Cloud Console UX Semantic Tokens (Neutral, Anti-Bias)
  gcpBorder: rgb(218 / 255, 220 / 255, 224 / 255),      // #dadce0 (GCP Card Border)
  gcpPillBg: rgb(241 / 255, 243 / 255, 244 / 255),      // #f1f3f4 (GCP Chip Surface)
  gcpPillText: rgb(60 / 255, 64 / 255, 67 / 255),       // #3c4043 (GCP Chip Label)
  googleBlue: rgb(26 / 255, 115 / 255, 232 / 255),       // #1a73e8 (GCP Blue)
  googleBlueBg: rgb(232 / 255, 240 / 255, 254 / 255),   // #e8f0fe (GCP Blue Light Surface)
  googleBlueBorder: rgb(210 / 255, 227 / 255, 252 / 255),// #d2e3fc
  gcpGreen: rgb(19 / 255, 115 / 255, 51 / 255),         // #137333 (GCP Active Green)
  gcpGreenBg: rgb(230 / 255, 244 / 255, 234 / 255),     // #e6f4ea (GCP Active Green Bg)
  gcpGreenBorder: rgb(206 / 255, 234 / 255, 214 / 255),  // #ceead6
  gcpAmber: rgb(176 / 255, 96 / 255, 0 / 255),          // #b06000 (GCP Amber)
  gcpAmberBg: rgb(254 / 255, 247 / 255, 224 / 255),     // #fef7e0 (GCP Amber Bg)
  gcpAmberBorder: rgb(254 / 255, 239 / 255, 195 / 255), // #feefc3
  gcpRed: rgb(217 / 255, 48 / 255, 37 / 255),           // #d93025 (GCP Alert Red)
  gcpRedBg: rgb(252 / 255, 232 / 255, 230 / 255),       // #fce8e6 (GCP Alert Red Bg)
  gcpRedBorder: rgb(249 / 255, 171 / 255, 166 / 255)    // #f9aba6
};
