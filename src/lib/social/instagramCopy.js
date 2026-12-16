/**
 * Instagram copy engine for @mediluxegulf + Atlas Health Services
 * ─────────────────────────────────────────────────────────────────────────────
 * Converts a clinical/aesthetic blog article into a visual-first Instagram feed
 * caption compliant with Meta limits (<= 2,200 chars):
 *  - Line 1: Scroll-stopping hook <= 110 chars (visible before "...more")
 *  - Body: 3 concise scannable points (<= 600 chars total body)
 *  - CTA: Non-clickable bio pointer ("Full brief via link in bio • atlashealth-services.com")
 *  - Hashtags: 8-12 targeted beauty/wellness/medical tags (#MediluxeGulf #AtlasHealth ...)
 */

export const INSTAGRAM_MAX_CHARS = 2200;

export const INSTAGRAM_STYLES = {
  aesthetic: {
    id: 'aesthetic',
    label: '@mediluxegulf (Beauty & Longevity)',
    description: 'Accessible aesthetic, cellular skincare & longevity wellness tone',
  },
  clinical: {
    id: 'clinical',
    label: 'Clinical Brief',
    description: 'Mechanism-focused summary for physicians & aesthetic clinics',
  },
};

export const DEFAULT_IG_STYLE = 'aesthetic';

export function buildInstagramCopyPrompt(
  post = {},
  { style = DEFAULT_IG_STYLE, handle = 'mediluxegulf', lang = 'en' } = {}
) {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const cleanHandle = String(handle || 'mediluxegulf').replace(/^@/, '');
  const title = (isEs ? post.titleEs : null) || post.title || 'Atlas Health Clinical Brief';
  const category = post.category || 'Longevity & Aesthetics';
  const summary = (isEs ? post.excerptEs : null) || post.excerpt || post.summary || '';
  const bodySnippet = Array.isArray(post.body)
    ? post.body
        .map((b) => (typeof b === 'string' ? b : [b?.heading, b?.title, b?.text, b?.content].filter(Boolean).join(' ')))
        .join('\n')
        .slice(0, 2000)
    : String(post.content || post.aiContent || '').slice(0, 2000);
  const tags = Array.isArray(post.tags) ? post.tags.slice(0, 5) : [];

  const toneNote =
    style === 'clinical'
      ? 'Write in a sharp, authoritative, evidence-led voice tailored to physicians, dermatologists, and longevity clinics.'
      : `Write for @${cleanHandle} (European clinical dermocosmetics, cellular longevity, genetics & precision wellness). Clear, elevated, science-backed, inviting.`;

  const targetLanguageLabel = isEs ? 'Spanish' : 'English';
  const handleHashtag = cleanHandle === 'mediluxegulf' ? '#MediluxeGulf' : `#${cleanHandle.replace(/[^a-zA-Z0-9]/g, '')}`;
  const defaultBrandTag = `${handleHashtag} #AtlasHealth`;
  const bioCta = isEs
    ? `Lee la guía completa en el enlace de la bio • @${cleanHandle}`
    : `Read the full guide via the link in bio • @${cleanHandle}`;

  return `Create an Instagram Feed caption in ${targetLanguageLabel} for @${cleanHandle} based on this Atlas Health article.
${toneNote}

STRICT RULES:
1. Total length MUST stay between 450 and 1,100 characters (never exceed 2,200).
2. Line 1 MUST be a crisp scroll-stopping hook <= 105 characters (fully visible before Instagram's "...more" fold).
3. Include 3 short scannable bullet insights using "• " (concise, concrete, zero fluff).
4. Do NOT put raw URLs in the body (Instagram captions do not support clickable links). Instead include 1 clean CTA line: "${bioCta}"
5. End with a single line of 8–10 relevant hashtags including ${defaultBrandTag} ${tags.map((t) => `#${String(t).replace(/[^a-zA-Z0-9]/g, '')}`).join(' ')}.
6. Avoid medical diagnosis claims for DNA/DBS kits; frame them as wellness, preventive, or cellular longevity insights.
7. Output ONLY the final Instagram caption text — no quotes, no markdown fences, no commentary.

ARTICLE TITLE: ${title}
CATEGORY: ${category}
SUMMARY: ${summary}
CONTENT EXCERPT:
${bodySnippet}`;
}

export function cleanInstagramCopy(raw = '') {
  return String(raw || '')
    .replace(/^```[\w-]*\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, INSTAGRAM_MAX_CHARS);
}

export function formatInstagramCaption(caption = '', post = {}, { lang = 'en', handle = 'mediluxegulf' } = {}) {
  const cleaned = cleanInstagramCopy(caption);
  if (cleaned) return cleaned;

  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const cleanHandle = String(handle || 'mediluxegulf').replace(/^@/, '');
  const title = String((isEs ? post.titleEs : null) || post.title || 'Atlas Health Clinical Brief').trim();
  const excerpt = String((isEs ? post.excerptEs : null) || post.excerpt || post.summary || '').trim().slice(0, 240);
  const tags = Array.isArray(post.tags)
    ? post.tags.slice(0, 5).map((t) => `#${String(t).replace(/[^a-zA-Z0-9]/g, '')}`).filter((t) => t.length > 1)
    : [];
  const defaultTags = ['#AtlasHealth', '#LongevityMedicine', '#PrecisionWellness', ...tags];
  const uniqueTags = Array.from(new Set(defaultTags)).slice(0, 10).join(' ');

  return [
    title,
    '',
    excerpt ||
      (isEs
        ? 'Consulta la guía clínica y protocolo basado en evidencia en Atlas Health Services.'
        : 'Explore the latest science-backed protocol and clinical guide from Atlas Health Services.'),
    '',
    isEs
      ? `Lee el artículo completo en el enlace de la bio • @${cleanHandle} • atlashealth-services.com`
      : `Read the full article via the link in bio • @${cleanHandle} • atlashealth-services.com`,
    '',
    uniqueTags,
  ]
    .join('\n')
    .slice(0, INSTAGRAM_MAX_CHARS);
}

export function lintInstagramCopy(text = '') {
  const s = String(text || '').trim();
  const firstLine = (s.split('\n')[0] || '').trim();
  const hashtagMatches = s.match(/#[A-Za-z0-9_]+/g) || [];
  const hasBioCta = /link in bio|enlace en la bio|atlashealth-services\.com|@mediluxegulf/i.test(s);

  return [
    { id: 'length', ok: s.length >= 120 && s.length <= INSTAGRAM_MAX_CHARS, label: `${s.length}/2,200 chars` },
    { id: 'hook', ok: firstLine.length > 0 && firstLine.length <= 125, label: `Hook <=125 chars (${firstLine.length})` },
    { id: 'hashtags', ok: hashtagMatches.length >= 3 && hashtagMatches.length <= 20, label: `${hashtagMatches.length} hashtags` },
    { id: 'cta', ok: hasBioCta, label: 'Includes bio/domain CTA' },
  ];
}
