/**
 * Canonical Clinical Journal Category Taxonomy
 * ─────────────────────────────────────────────────────────────────────────────
 * Unifies legacy blog categories, LinkedIn cron pillars, and public filter
 * pills so every published article appears under a single consistent category
 * across /blog, JournalSidebar, and automated editorial crons.
 */

export const BLOG_CATEGORIES = [
  {
    id: 'recovery',
    label: 'Recovery & Repair',
    shortLabel: 'Recovery',
    emoji: '⚡',
    aliases: ['recovery & repair', 'recovery', 'tissue repair', 'performance', 'peptide therapeutics', 'peptides'],
  },
  {
    id: 'metabolic',
    label: 'Metabolic & Weight',
    shortLabel: 'Metabolic',
    emoji: '🔥',
    aliases: ['metabolic & weight', 'metabolic', 'metabolism', 'glp-1', 'weight management'],
  },
  {
    id: 'longevity',
    label: 'Longevity & Anti-Aging',
    shortLabel: 'Longevity',
    emoji: '✨',
    aliases: ['longevity & anti-aging', 'longevity', 'anti-aging', 'cellular renewal', 'cellular health'],
  },
  {
    id: 'hormonal',
    label: 'Hormonal Optimization',
    shortLabel: 'Hormonal',
    emoji: '⚖️',
    aliases: ['hormonal optimization', 'hormone optimization', 'hormonal health', 'bhrt', 'pellets'],
  },
  {
    id: 'immune',
    label: 'Immune Support',
    shortLabel: 'Immunity',
    emoji: '🛡️',
    aliases: ['immune support', 'immunity', 'immunology', 'thymic'],
  },
  {
    id: 'cognitive',
    label: 'Cognitive & Mood',
    shortLabel: 'Cognitive',
    emoji: '🧠',
    aliases: ['cognitive & mood', 'cognitive', 'brain & focus', 'neurology', 'nootropics'],
  },
  {
    id: 'sleep',
    label: 'Sleep & Circadian',
    shortLabel: 'Sleep',
    emoji: '🌙',
    aliases: ['sleep & circadian', 'sleep & recovery', 'circadian', 'sleep'],
  },
  {
    id: 'clinical-ops',
    label: 'Clinical Operations',
    shortLabel: 'Clinical Ops',
    emoji: '🏥',
    aliases: ['clinical operations', 'clinical research', 'b2b', 'supply', 'compounding', 'regulatory'],
  },
];

const ALIAS_LOOKUP = new Map();
for (const cat of BLOG_CATEGORIES) {
  ALIAS_LOOKUP.set(cat.label.toLowerCase(), cat);
  ALIAS_LOOKUP.set(cat.id.toLowerCase(), cat);
  for (const alias of cat.aliases) {
    ALIAS_LOOKUP.set(alias.toLowerCase(), cat);
  }
}

/** Map any raw category string from Firestore to its canonical BLOG_CATEGORIES entry. */
export function normalizeBlogCategory(rawCategory = '') {
  const key = String(rawCategory || '').trim().toLowerCase();
  if (!key) return BLOG_CATEGORIES[BLOG_CATEGORIES.length - 1];
  const exact = ALIAS_LOOKUP.get(key);
  if (exact) return exact;
  for (const cat of BLOG_CATEGORIES) {
    if (cat.aliases.some((a) => key.includes(a) || a.includes(key))) return cat;
  }
  return BLOG_CATEGORIES[BLOG_CATEGORIES.length - 1];
}

/** Group published posts into canonical categories (non-empty only, ordered by taxonomy). */
export function groupPostsByCategory(posts = []) {
  const buckets = new Map(BLOG_CATEGORIES.map((c) => [c.id, { ...c, posts: [] }]));
  for (const post of posts) {
    if (!post || post.status === 'draft') continue;
    const cat = normalizeBlogCategory(post.category);
    buckets.get(cat.id).posts.push(post);
  }
  return Array.from(buckets.values()).filter((b) => b.posts.length > 0);
}

/**
 * Score published posts against page topic hints (title, category, slug, tags)
 * and return the best matching article, or the most recent published post.
 */
export function findBestMatchingPost(posts = [], hints = []) {
  const published = (posts || []).filter((p) => p && p.status !== 'draft' && p.slug);
  if (published.length === 0) return null;

  const sorted = [...published].sort(
    (a, b) => new Date(b.publishDate || b.createdAt || 0) - new Date(a.publishDate || a.createdAt || 0)
  );

  const tokens = (Array.isArray(hints) ? hints : [hints])
    .flatMap((h) => String(h || '').toLowerCase().split(/[\s,/_\-|]+/))
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  if (tokens.length === 0) return { post: sorted[0], matched: false };

  let best = null;
  let bestScore = 0;

  for (const post of sorted) {
    const title = String(post.title || '').toLowerCase();
    const cat = String(post.category || '').toLowerCase();
    const tags = (Array.isArray(post.tags) ? post.tags : []).join(' ').toLowerCase();
    const excerpt = String(post.excerpt || '').toLowerCase();
    const slug = String(post.slug || '').toLowerCase();

    let score = 0;
    for (const tok of tokens) {
      if (title.includes(tok) || slug.includes(tok)) score += 4;
      if (tags.includes(tok)) score += 3;
      if (cat.includes(tok)) score += 2;
      if (excerpt.includes(tok)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      best = post;
    }
  }

  return bestScore > 0 ? { post: best, matched: true } : { post: sorted[0], matched: false };
}
