/**
 * LinkedIn copy engine — shared prompt + formatting rules
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for how Atlas turns a clinical blog article into a
 * native, high-engagement LinkedIn post (founder voice, HCP compliance).
 *
 * Format optimised for the LinkedIn feed:
 *  - Hook ≤ 140 chars so it is fully visible before the "…see more" fold.
 *  - Scannable "→" insights with concrete figures.
 *  - Founder opinion + open question (drives comments → reach).
 *  - 3–5 hashtags on the last line (the publisher inserts the link above them).
 */

export const LINKEDIN_TONES = {
  founder: {
    id: 'founder',
    label: 'Founder',
    description: 'First-person, sharp, opinionated, evidence-led',
    lengthRange: [900, 1300],
  },
  clinical: {
    id: 'clinical',
    label: 'Clinical',
    description: 'Data-dense, neutral, for physicians & medical directors',
    lengthRange: [900, 1300],
  },
  short: {
    id: 'short',
    label: 'Short',
    description: 'Punchy 400–600 character version',
    lengthRange: [400, 650],
  },
};

export const DEFAULT_TONE = 'founder';

/** Rotating editorial formats so auto-published posts never feel templated. */
export const LINKEDIN_FORMATS = [
  {
    id: 'myth-buster',
    label: 'Myth-Buster',
    structure: `Line 1: State a widespread clinical misconception in <=135 chars (plain statement, no emoji).
Line 2: One crisp sentence explaining why it fails in practice.
(blank line)
3 concise evidence points (numbered 1., 2., 3.) with concrete numbers or mechanisms.
(blank line)
1-sentence founder takeaway for clinics.
(blank line)
One open question to physicians or clinic directors.`,
  },
  {
    id: 'clinical-breakdown',
    label: 'Clinical Breakdown',
    structure: `Line 1: Lead with a concrete clinical figure or study finding in <=135 chars.
Line 2: One sentence on why this changes patient care.
(blank line)
3 scannable takeaways starting with "→ ".
(blank line)
Source line (e.g. "Evidence tier: Phase 2/3 clinical data" or exact study reference if present in notes).
(blank line)
One open question inviting peer experience.`,
  },
  {
    id: 'checklist',
    label: 'Medical Director Checklist',
    structure: `Line 1: Direct clinical hook in <=135 chars (no question mark, no emoji).
Line 2: "3 checks before prescribing or sourcing this in clinic:"
(blank line)
1. [Check 1 — clinical or dosing standard]
2. [Check 2 — biomarker or patient stratification]
3. [Check 3 — GMP / cold-chain / COA verification]
(blank line)
One common pitfall to avoid.
(blank line)
One closing question to medical directors.`,
  },
  {
    id: 'field-note',
    label: 'Founder Field Note',
    structure: `Write in short 1–2 line paragraphs ONLY (NO bullet points, NO arrows).
Paragraph 1 (Line 1): Sharp first-person observation from European & UAE/GCC clinics (<=135 chars).
Paragraph 2: What changed recently in clinical practice.
Paragraph 3: The concrete mechanism or evidence behind it.
Paragraph 4: Practical implication for medical directors.
Paragraph 5: One open question to peers.`,
  },
];

export const AI_SLOP_LEXICON = /\b(delve|landscape|game[- ]changer|revolutioniz(e|ing)|unlock(ing)?|paramount|tapestry|fast[- ]paced world|in conclusion|testament to|double[- ]edged sword)\b/i;

export function pickLinkedInFormat(seed = '') {
  const s = String(seed || '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  return LINKEDIN_FORMATS[hash % LINKEDIN_FORMATS.length];
}

/** Characters LinkedIn shows before the "…see more" fold (desktop ≈ 210, mobile ≈ 140). */
export const LINKEDIN_FOLD_CHARS = 210;
export const LINKEDIN_MAX_CHARS = 3000;

export function extractArticleText(post = {}, max = 3500) {
  if (typeof post.aiContent === 'string' && post.aiContent.trim()) {
    return post.aiContent.slice(0, max);
  }
  if (Array.isArray(post.body)) {
    return post.body
      .map((block) => {
        if (typeof block === 'string') return block;
        if (block && typeof block === 'object') {
          return [block.heading, block.title, block.text, block.content, ...(Array.isArray(block.items) ? block.items : [])]
            .filter(Boolean)
            .join(' ');
        }
        return '';
      })
      .join('\n')
      .slice(0, max);
  }
  if (typeof post.content === 'string') {
    return post.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, max);
  }
  return '';
}

function toneInstructions(toneId) {
  switch (toneId) {
    case 'clinical':
      return 'Voice: first-person founder, but clinically neutral and data-dense. Prioritise mechanisms, study design and effect sizes. Minimal opinion.';
    case 'short':
      return 'Voice: first-person founder, punchy. Hook + 2 insights + question. No filler.';
    case 'founder':
    default:
      return 'Voice: first-person founder — sharp, sober, evidence-led, with one clear opinion about what this means for clinical practice. Zero hype, zero clickbait.';
  }
}

export function normaliseHashtags(tags = []) {
  const base = Array.isArray(tags) && tags.length ? tags : ['PeptideTherapeutics', 'LongevityMedicine'];
  const list = [...base, 'AtlasHealth']
    .map((t) => `#${String(t).replace(/[^a-zA-Z0-9]+/g, '')}`)
    .filter((t) => t.length > 2);
  // LinkedIn organic reach best practice: 1–3 focused hashtags max.
  return [...new Set(list)].slice(0, 3);
}

export function buildLinkedInCopyPrompt(post = {}, { tone = DEFAULT_TONE, formatId = null } = {}) {
  const toneCfg = LINKEDIN_TONES[tone] || LINKEDIN_TONES[DEFAULT_TONE];
  const [minLen, maxLen] = toneCfg.lengthRange;
  const hashtags = normaliseHashtags(post.tags).join(' ');
  const contextText = extractArticleText(post);
  const format = LINKEDIN_FORMATS.find((f) => f.id === formatId) || pickLinkedInFormat(post.slug || post.title || '');

  return `You are ghost-writing a native English LinkedIn post for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supply platform for clinics and physicians in Europe and the UAE/GCC.

Source article:
Title: ${post.title || ''}
Category: ${post.category || 'Clinical Research'}
Excerpt: ${post.excerpt || post.summary || ''}
Key notes:
${contextText}

${toneInstructions(toneCfg.id)}

FORMAT (${format.label}):
${format.structure}
(blank line)
Last line: exactly these hashtags: ${hashtags}

Rules:
- English only. Total length ${minLen}–${maxLen} characters. Keep paragraphs <= 2 lines for mobile readability.
- ZERO AI-slop clichés: never use "delve", "landscape", "game-changer", "revolutionize", "unlock", "paramount", "tapestry", "in conclusion".
- Do NOT include any URL (the direct Atlas article link is inserted automatically right above the hashtags).
- Compliance: healthcare-professional audience only. No cure claims, no patient-directed dosing, no prices, no supplier or brand names.
- No markdown (no **, no #headings, no bullet asterisks).
- Output ONLY the final post text.`;
}

export function cleanGeneratedCopy(raw = '') {
  return String(raw || '')
    .replace(/^```[a-z]*\n?/i, '')
    .replace(/\n?```$/i, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Deterministic fallback when AI is unavailable — still feed-friendly. */
export function buildFallbackCopy(post = {}) {
  const title = post.title || 'A new clinical perspective from Atlas Health';
  const excerpt = post.excerpt || post.summary || '';
  const hashtags = normaliseHashtags(post.tags).join(' ');
  return [title, excerpt, 'What would you add from your own clinical practice?', hashtags]
    .filter(Boolean)
    .join('\n\n');
}

/** Lightweight compliance linting surfaced in the composer. */
export function lintLinkedInCopy(text = '') {
  const t = String(text || '');
  const firstLine = t.split('\n')[0] || '';
  return [
    {
      id: 'hook',
      label: 'Hook visible before "…see more"',
      ok: firstLine.length > 0 && firstLine.length <= 140,
    },
    {
      id: 'length',
      label: 'Length 400–1,300 characters',
      ok: t.length >= 400 && t.length <= 1300,
    },
    {
      id: 'hashtags',
      label: '1–3 focused hashtags',
      ok: (() => {
        const n = (t.match(/#[A-Za-z0-9_]+/g) || []).length;
        return n >= 1 && n <= 3;
      })(),
    },
    {
      id: 'slop',
      label: 'No AI-cliché phrasing',
      ok: !AI_SLOP_LEXICON.test(t),
    },
    {
      id: 'question',
      label: 'Ends with an engagement question',
      ok: /\?/.test(t),
    },
    {
      id: 'compliance',
      label: 'No cure claims, prices or dosing',
      ok: !/\b(cure[sd]?|guaranteed|miracle|€\s?\d|\$\s?\d|\d+\s?(mg|mcg|iu)\b)/i.test(t),
    },
    {
      id: 'nourl',
      label: 'No manual URL (added automatically)',
      ok: !/https?:\/\//i.test(t),
    },
  ];
}
