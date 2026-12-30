// Server-only module: renders a crisp 1080x1350 (4:5) self-explanatory Instagram card
// combining the real article cover photo with a clean B2C headline + 3 key bullets.

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars = 32, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  // Ellipsis if remaining words truncated
  const used = lines.join(' ').split(/\s+/).length;
  if (used < words.length && lines.length) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,;:!?-]*$/, '') + '…';
  }
  return lines;
}

/**
 * Composites a 1080x1350 JPEG Buffer suitable for Instagram B2C feed posts.
 */
export async function renderInstagramCardBuffer({
  imageBuffer,
  title = 'Atlas Wellness',
  category = 'LONGEVITY',
  bullets = [],
  handle = 'mediluxegulf',
}) {
  const { default: sharp } = await import('sharp');

  const W = 1080;
  const H = 1350;
  const HEADER_H = 290;
  const PHOTO_H = 740;
  const FOOTER_Y = HEADER_H + PHOTO_H;

  const photoBuf = await sharp(imageBuffer)
    .resize(W, PHOTO_H, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 92 })
    .toBuffer();

  const catLabel = escapeXml(String(category || 'LONGEVITY').toUpperCase().slice(0, 32));
  const titleLines = wrapLines(title, 28, 2);
  const titleSvg = titleLines
    .map(
      (line, i) =>
        `<text x="64" y="${158 + i * 58}" font-family="Helvetica, Arial, sans-serif" font-size="46" font-weight="800" fill="#ffffff">${escapeXml(line)}</text>`
    )
    .join('');

  const cleanBullets = (Array.isArray(bullets) ? bullets : [])
    .map((b) => String(b || '').trim())
    .filter(Boolean)
    .slice(0, 3);

  const fallbackBullets =
    cleanBullets.length > 0
      ? cleanBullets
      : [
          'Science-backed preventive wellness (18+)',
          'Clear visual breakdown — zero fluff',
          'Full guide linked in bio',
        ];

  const bulletsSvg = fallbackBullets
    .map((b, i) => {
      const y = FOOTER_Y + 76 + i * 56;
      const truncated = b.length > 56 ? b.slice(0, 55).trimEnd() + '…' : b;
      return `
        <circle cx="76" cy="${y - 10}" r="14" fill="#0d9488"/>
        <text x="76" y="${y - 4}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="800" fill="#ffffff">✓</text>
        <text x="108" y="${y - 2}" font-family="Helvetica, Arial, sans-serif" font-size="28" font-weight="600" fill="#f1f5f9">${escapeXml(truncated)}</text>
      `;
    })
    .join('');

  const overlaySvg = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <!-- Top Editorial Header -->
      <rect x="0" y="0" width="${W}" height="${HEADER_H}" fill="#00274c"/>
      <rect x="64" y="48" width="280" height="40" rx="20" fill="#0d9488"/>
      <text x="204" y="75" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="800" letter-spacing="1.4" fill="#ffffff">${catLabel}</text>
      ${titleSvg}
      <line x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}" stroke="#0d9488" stroke-width="5"/>

      <!-- Bottom Takeaway Footer -->
      <rect x="0" y="${FOOTER_Y}" width="${W}" height="${H - FOOTER_Y}" fill="#00274c"/>
      <line x1="0" y1="${FOOTER_Y}" x2="${W}" y2="${FOOTER_Y}" stroke="#0284c7" stroke-width="5"/>
      ${bulletsSvg}
      <text x="64" y="${H - 42}" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="700" fill="#7dd3fc">@${escapeXml(handle)}</text>
      <text x="${W - 64}" y="${H - 42}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="600" fill="#cbd5e1">Link in bio  ·  Atlas Health Services</text>
    </svg>
  `;

  return sharp({
    create: { width: W, height: H, channels: 4, background: { r: 0, g: 39, b: 76, alpha: 1 } },
  })
    .composite([
      { input: photoBuf, top: HEADER_H, left: 0 },
      { input: Buffer.from(overlaySvg), top: 0, left: 0 },
    ])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}

/**
 * Generates a 3-slide educational 1080x1350 (4:5) carousel for Instagram B2C posts:
 *   Slide 1: Cover card (photo + headline + "Swipe →")
 *   Slide 2: 3 Key Takeaways (clean, scannable typographic card)
 *   Slide 3: Call-to-Action (save, follow @handle & link in bio)
 */
export async function renderInstagramCarouselBuffers({
  imageBuffer,
  title = 'Atlas Wellness',
  category = 'LONGEVITY',
  bullets = [],
  handle = 'mediluxegulf',
}) {
  const { default: sharp } = await import('sharp');
  const W = 1080;
  const H = 1350;

  const cleanBullets = (Array.isArray(bullets) ? bullets : [])
    .map((b) => String(b || '').trim())
    .filter(Boolean)
    .slice(0, 3);
  const items = cleanBullets.length
    ? cleanBullets
    : [
        'Evidence-informed preventive wellness (18+)',
        'Clear, simple visual breakdown',
        'Full guide linked in bio',
      ];

  const coverBuf = await renderInstagramCardBuffer({
    imageBuffer,
    title,
    category,
    bullets: items,
    handle,
  });

  const takeawaysSvg = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#f8fafc"/>
      <rect width="${W}" height="18" fill="#00274c"/>
      <text x="80" y="130" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="800" letter-spacing="2" fill="#0d9488">KEY TAKEAWAYS</text>
      <text x="80" y="205" font-family="Helvetica, Arial, sans-serif" font-size="48" font-weight="800" fill="#00274c">What matters most</text>
      ${items
        .map((item, i) => {
          const y = 320 + i * 270;
          const lines = wrapLines(item, 30, 2);
          return `
            <rect x="80" y="${y}" width="920" height="220" rx="22" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
            <circle cx="152" cy="${y + 110}" r="36" fill="#00274c"/>
            <text x="152" y="${y + 122}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="32" font-weight="800" fill="#ffffff">0${i + 1}</text>
            ${lines
              .map(
                (ln, li) =>
                  `<text x="220" y="${y + 98 + li * 48}" font-family="Helvetica, Arial, sans-serif" font-size="36" font-weight="700" fill="#0f172a">${escapeXml(ln)}</text>`
              )
              .join('')}
          `;
        })
        .join('')}
      <text x="80" y="${H - 64}" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="#0284c7">@${escapeXml(handle)}</text>
      <text x="${W - 80}" y="${H - 64}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="600" fill="#64748b">2 / 3  ·  Swipe →</text>
    </svg>
  `;

  const ctaSvg = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#00274c"/>
      <rect x="80" y="390" width="920" height="540" rx="30" fill="#003666" stroke="#0d9488" stroke-width="3"/>
      <text x="540" y="510" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="800" letter-spacing="2" fill="#5eead4">SAVE FOR LATER</text>
      <text x="540" y="610" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="54" font-weight="800" fill="#ffffff">Want the full guide?</text>
      <text x="540" y="695" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="500" fill="#e2e8f0">Tap the link in our bio</text>
      <rect x="330" y="760" width="420" height="82" rx="41" fill="#0d9488"/>
      <text x="540" y="812" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="32" font-weight="800" fill="#ffffff">Follow @${escapeXml(handle)}</text>
      <text x="540" y="${H - 80}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="500" fill="#94a3b8">18+ Informational Preventive Wellness Only · Not Diagnostic</text>
    </svg>
  `;

  const [slide2, slide3] = await Promise.all([
    sharp(Buffer.from(takeawaysSvg)).jpeg({ quality: 90, mozjpeg: true }).toBuffer(),
    sharp(Buffer.from(ctaSvg)).jpeg({ quality: 90, mozjpeg: true }).toBuffer(),
  ]);

  return [coverBuf, slide2, slide3];
}

