/**
 * Atlas Health Visual Style Standard
 * -----------------------------------------------------------------------------
 * Single source of truth for AI-generated editorial imagery across Blog Posts,
 * Protocols, Collections, and OpenGraph / Social metadata.
 */

export const ATLAS_IMAGE_STYLE_GUIDE = {
  brandName: 'Atlas Health',
  aspectRatio: '16:9',
  palette: {
    surface: '#ffffff',
    clinicalBg: '#f8f9fa',
    primaryNavy: '#003666',
    clinicalTeal: '#0d9488',
  },
  corePrompt:
    'Editorial clinical and biomedical photography for a modern longevity medicine journal (Atlas Health). ' +
    'Clean bright minimalist laboratory or modern medical clinic lighting, crisp white (#ffffff / #f8f9fa), ' +
    'deep navy (#003666) and soft clinical teal (#0d9488) accents, shallow depth of field, ' +
    'photorealistic high-resolution 16:9 landscape composition. ' +
    'CRITICAL: strictly NO text, NO letters, NO words, NO labels, NO numbers, NO logos, NO watermarks anywhere in the image.',
};

/**
 * Builds a deterministic, subject-faithful prompt in the official Atlas Health style.
 */
export function buildAtlasImagePrompt({ title, category = '', summary = '', subjectHint = '' } = {}) {
  const safeTitle = String(title || '').trim();
  const safeCategory = String(category || '').trim();
  const safeSummary = String(summary || '').trim();
  const safeHint = String(subjectHint || '').trim();

  return [
    `Create one 16:9 landscape editorial cover image specifically illustrating: "${safeTitle}".`,
    safeCategory ? `Clinical category: ${safeCategory}.` : '',
    safeSummary ? `Context: ${safeSummary}.` : '',
    safeHint ? `Primary visual subject: ${safeHint}.` : '',
    ATLAS_IMAGE_STYLE_GUIDE.corePrompt,
  ]
    .filter(Boolean)
    .join(' ');
}
