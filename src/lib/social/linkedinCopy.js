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
  const base = Array.isArray(tags) && tags.length ? tags : ['PeptideTherapeutics', 'LongevityMedicine', 'ClinicalSupply'];
  const list = [...base, 'AtlasHealth']
    .map((t) => `#${String(t).replace(/[^a-zA-Z0-9]+/g, '')}`)
    .filter((t) => t.length > 2);
  return [...new Set(list)].slice(0, 5);
}

export function buildLinkedInCopyPrompt(post = {}, { tone = DEFAULT_TONE } = {}) {
  const toneCfg = LINKEDIN_TONES[tone] || LINKEDIN_TONES[DEFAULT_TONE];
  const [minLen, maxLen] = toneCfg.lengthRange;
  const hashtags = normaliseHashtags(post.tags).join(' ');
  const contextText = extractArticleText(post);

  return `You are ghost-writing a native English LinkedIn post for José Luis Zabala del Ojo, Founder of Atlas Health Services (atlashealth-services.com), a B2B clinical supply platform for clinics and physicians in Europe and the UAE/GCC.

Source article:
Title: ${post.title || ''}
Category: ${post.category || 'Clinical Research'}
Excerpt: ${post.excerpt || post.summary || ''}
Key notes:
${contextText}

${toneInstructions(toneCfg.id)}

EXACT FORMAT (plain text, use real line breaks):
Line 1: Hook of MAX 140 characters — a surprising figure, a counter-intuitive finding or a paradigm shift that stops a physician scrolling. No emojis, no question.
Line 2: One sentence explaining why this matters for a clinic or medical director.
(blank line)
A short lead-in line such as "What the evidence actually shows:"
(blank line)
→ Insight 1 (include a concrete number, timeframe or study detail when available)
→ Insight 2
→ Insight 3
(blank line)
1–2 lines of founder perspective: what this means in day-to-day clinical practice.
(blank line)
One open question inviting physicians / clinic directors to share their experience.
(blank line)
Last line: exactly these hashtags: ${hashtags}

Rules:
- English only. Total length ${minLen}–${maxLen} characters.
- Do NOT include any URL (the article link is inserted automatically above the hashtags).
- Compliance: healthcare-professional audience only. No cure claims, no patient-directed dosing, no prices, no supplier or brand names.
- No markdown (no **, no #headings, no bullet asterisks). Use "→" for insights.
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
      label: '3–5 hashtags',
      ok: (() => {
        const n = (t.match(/#[A-Za-z0-9_]+/g) || []).length;
        return n >= 3 && n <= 5;
      })(),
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
