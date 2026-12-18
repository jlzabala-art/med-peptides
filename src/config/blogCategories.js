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
    labelEs: 'Recuperación y Reparación',
    shortLabel: 'Recovery',
    shortLabelEs: 'Recuperación',
    emoji: '⚡',
    aliases: ['recovery & repair', 'recovery', 'tissue repair', 'performance', 'peptide therapeutics', 'peptides', 'education'],
  },
  {
    id: 'metabolic',
    label: 'Metabolic & Weight',
    labelEs: 'Metabolismo y Peso',
    shortLabel: 'Metabolic',
    shortLabelEs: 'Metabólico',
    emoji: '🔥',
    aliases: ['metabolic & weight', 'metabolic', 'metabolism', 'glp-1', 'weight management'],
  },
  {
    id: 'longevity',
    label: 'Longevity & Anti-Aging',
    labelEs: 'Longevidad y Antienvejecimiento',
    shortLabel: 'Longevity',
    shortLabelEs: 'Longevidad',
    emoji: '✨',
    aliases: ['longevity & anti-aging', 'longevity', 'anti-aging', 'cellular renewal', 'cellular health'],
  },
  {
    id: 'hormonal',
    label: 'Hormonal Optimization',
    labelEs: 'Optimización Hormonal',
    shortLabel: 'Hormonal',
    shortLabelEs: 'Hormonal',
    emoji: '⚖️',
    aliases: ['hormonal optimization', 'hormone optimization', 'hormonal health', 'bhrt', 'pellets'],
  },
  {
    id: 'immune',
    label: 'Immune Support',
    labelEs: 'Soporte Inmunológico',
    shortLabel: 'Immunity',
    shortLabelEs: 'Inmunidad',
    emoji: '🛡️',
    aliases: ['immune support', 'immunity', 'immunology', 'thymic'],
  },
  {
    id: 'cognitive',
    label: 'Cognitive & Mood',
    labelEs: 'Cognitivo y Estado de Ánimo',
    shortLabel: 'Cognitive',
    shortLabelEs: 'Cognitivo',
    emoji: '🧠',
    aliases: ['cognitive & mood', 'cognitive', 'brain & focus', 'neurology', 'nootropics'],
  },
  {
    id: 'sleep',
    label: 'Sleep & Circadian',
    labelEs: 'Sueño y Ritmo Circadiano',
    shortLabel: 'Sleep',
    shortLabelEs: 'Sueño',
    emoji: '🌙',
    aliases: ['sleep & circadian', 'sleep & recovery', 'circadian', 'sleep'],
  },
  {
    id: 'clinical-ops',
    label: 'Quality & Operations',
    labelEs: 'Calidad y Operaciones',
    shortLabel: 'Ops & Quality',
    shortLabelEs: 'Calidad',
    emoji: '🔬',
    aliases: ['clinical operations', 'clinical research', 'quality & operations', 'b2b', 'supply', 'compounding', 'regulatory'],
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

/**
 * Returns up to `limit` published blog posts ranked by semantic relevance to `hints`,
 * filling any remaining slots with the most recent published articles so sidebars
 * always surface useful reading without extra Firestore calls.
 */
export function findTopMatchingPosts(posts = [], hints = [], { limit = 3, excludeSlug = '' } = {}) {
  const excluded = String(excludeSlug || '').trim().toLowerCase();
  const published = (posts || []).filter(
    (p) => p && p.status !== 'draft' && p.slug && String(p.slug).trim().toLowerCase() !== excluded
  );
  if (published.length === 0) return { posts: [], matchedCount: 0 };

  const sorted = [...published].sort(
    (a, b) => new Date(b.publishDate || b.createdAt || 0) - new Date(a.publishDate || a.createdAt || 0)
  );

  const tokens = Array.from(
    new Set(
      (Array.isArray(hints) ? hints : [hints])
        .flatMap((h) => String(h || '').toLowerCase().split(/[\s,/_\-|]+/))
        .map((t) => t.trim())
        .filter((t) => t.length >= 3)
    )
  );

  if (tokens.length === 0) {
    return { posts: sorted.slice(0, limit), matchedCount: 0 };
  }

  const scored = sorted.map((post, idx) => {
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
    return { post, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, limit);
  return {
    posts: picked.map((s) => s.post),
    matchedCount: picked.filter((s) => s.score > 0).length,
  };
}

/** Contextual B2B next-step destination for a given canonical category. */
export function getB2BNextStepForCategory(catId, isEs = false) {
  const map = {
    hormonal: {
      href: '/pricing/pellets',
      title: isEs ? 'Pellets Hormonales EU GMP y BHRT' : 'EU GMP Hormone Pellets & BHRT',
      desc: isEs
        ? 'Consulta las presentaciones disponibles, trazabilidad GMP y tarifas institucionales para clínicas.'
        : 'Review available strengths, EU GMP traceability and institutional clinic pricing.',
      cta: isEs ? 'Explorar Pellets EU GMP' : 'Explore EU GMP Pellets',
    },
    longevity: {
      href: '/discover',
      title: isEs ? 'Paneles Genómicos y Longevidad Celular' : 'Genomic Panels & Cellular Longevity',
      desc: isEs
        ? 'Explora biomarcadores de longevidad y cofactores celulares para optimizar hábitos y bienestar.'
        : 'Explore longevity biomarkers and cellular cofactors to personalize wellness and longevity goals.',
      cta: isEs ? 'Explorar Longevidad' : 'Explore Longevity',
    },
    metabolic: {
      href: '/discover',
      title: isEs ? 'Guías de Ciencia Metabólica' : 'Metabolic Science Guides',
      desc: isEs
        ? 'Accede a fichas técnicas, guías de conservación y recursos de investigación metabólica.'
        : 'Access datasheets, storage guides, and metabolic research resources.',
      cta: isEs ? 'Explorar Ciencia Metabólica' : 'Explore Metabolic Science',
    },
  };
  return (
    map[catId] || {
      href: '/discover',
      title: isEs ? 'Biblioteca de Compuestos y Calidad' : 'Compounds & Quality Library',
      desc: isEs
        ? 'Consulta certificados de análisis (COA), guías técnicas y trazabilidad de laboratorio.'
        : 'Review certificates of analysis (COAs), technical guides, and laboratory traceability.',
      cta: isEs ? 'Explorar Biblioteca' : 'Explore Library',
    }
  );
}

/**
 * Derive clinical evidence tier (Examine / UpToDate style) from explicit
 * `post.evidenceLevel` or article text cues.
 */
export function deriveEvidenceLevel(post = {}, isEs = false) {
  const explicit = String(post.evidenceLevel || '').toLowerCase();
  const text = explicit || `${post.title || ''} ${post.excerpt || ''} ${JSON.stringify(post.body || '').slice(0, 2000)}`.toLowerCase();

  if (/randomized|rct|phase\s?(ii|iii|iv)|double-blind|placebo-controlled|human\s+clinical|clinical\s+trial/i.test(text)) {
    return {
      id: 'human-rct',
      label: isEs ? 'Evidencia: Estudios en Humanos' : 'Evidence: Human Studies',
      color: '#166534',
      bg: '#f0fdf4',
      border: '#bbf7d0',
    };
  }
  if (/cohort|observational|retrospective|meta-analysis|systematic\s+review|real-world/i.test(text)) {
    return {
      id: 'observational',
      label: isEs ? 'Evidencia: Revisión y Cohortes' : 'Evidence: Review & Cohort Data',
      color: '#1d4ed8',
      bg: '#eff6ff',
      border: '#bfdbfe',
    };
  }
  return {
    id: 'mechanistic',
    label: isEs ? 'Evidencia: Mecanística / Preclínica' : 'Evidence: Mechanistic & Preclinical',
    color: '#92400e',
    bg: '#fffbeb',
    border: '#fde68a',
  };
}
