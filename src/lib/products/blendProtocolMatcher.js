/**
 * blendProtocolMatcher.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Strict Canonical Product-to-Protocol Matcher (Pure ESM — Server & Client safe).
 *
 * Fixes cross-contamination on multi-peptide blends (GLOW, KLOW, CagriSema,
 * BPC-157 + TB-500, CJC-1295 + Ipamorelin, BLT, etc.):
 * - Single-ingredient protocols (e.g. a Weight Management protocol containing BPC-157
 *   or GHK-Cu alone) MUST NEVER match a multi-active blend.
 * - Prose occurrences in protocol descriptions (e.g. "radiant skin glow") MUST
 *   NEVER match a blend slug/name.
 * - A protocol matches a blend ONLY if it explicitly targets the blend product
 *   ID/slug OR its compound/product list covers ALL required active ingredients.
 */

const PEPTIDE_ALIASES = [
  ['bpc-157', /\b(?:bpc[- ]?157|pl[- ]?14736)\b/i],
  ['tb-500', /\b(?:tb[- ]?500|tb[- ]?4|thymosin\s*beta[- ]?4)\b/i],
  ['ghk-cu', /\b(?:ghk[- ]?cu|copper\s*tripeptide|tripeptide[- ]?1)\b/i],
  ['kpv', /\bkpv\b/i],
  ['cjc-1295', /\b(?:cjc[- ]?1295(?:\s*\(?(?:no[- ]?dac|with\s*dac|dac)\)?)?|mod\s*grf(?:\s*1[- ]?29)?)\b/i],
  ['ipamorelin', /\bipamorelin\b/i],
  ['sermorelin', /\bsermorelin\b/i],
  ['tesamorelin', /\btesamorelin\b/i],
  ['dsip', /\bdsip\b/i],
  ['cagrilintide', /\b(?:cagrilintide|cagri)\b/i],
  ['semaglutide', /\b(?:semaglutide|ozempic|wegovy)\b/i],
  ['tirzepatide', /\b(?:tirzepatide|mounjaro|zepbound)\b/i],
  ['retatrutide', /\bretatrutide\b/i],
  ['epithalon', /\b(?:epithalon|epitalon)\b/i],
  ['mots-c', /\bmots[- ]?c\b/i],
  ['ss-31', /\b(?:ss[- ]?31|elamipretide)\b/i],
  ['nad+', /\bnad\+?\b/i],
  ['pt-141', /\b(?:pt[- ]?141|bremelanotide)\b/i],
  ['selank', /\bselank\b/i],
  ['semax', /\bsemax\b/i],
  ['oxytocin', /\boxytocin\b/i],
  ['methylene-blue', /\bmethylene\s*blue\b/i],
  ['benzocaine', /\bbenzocaine\b/i],
  ['lidocaine', /\blidocaine\b/i],
  ['tetracaine', /\btetracaine\b/i],
  ['edta', /\bedta\b/i],
  ['xylitol', /\bxylitol\b/i],
  ['bi-est', /\bbi[- ]?est\b/i],
  ['progesterone', /\bprogesterone\b/i],
  ['testosterone', /\btestosterone\b/i],
  ['dhea', /\bdhea\b/i],
];

const KNOWN_BLEND_ACTIVES = {
  glow: ['bpc-157', 'tb-500', 'ghk-cu'],
  'glow-peptide': ['bpc-157', 'tb-500', 'ghk-cu'],
  klow: ['bpc-157', 'tb-500', 'ghk-cu', 'kpv'],
  'klow-peptide': ['bpc-157', 'tb-500', 'ghk-cu', 'kpv'],
  cagrisema: ['cagrilintide', 'semaglutide'],
  blt: ['benzocaine', 'lidocaine', 'tetracaine'],
  'blt-anesthetic-compound-20-6-4': ['benzocaine', 'lidocaine', 'tetracaine'],
  wolverine: ['bpc-157', 'tb-500'],
};

export function extractCanonicalActiveTokens(text = '') {
  const s = String(text || '');
  if (!s.trim()) return [];
  const found = new Set();
  for (const [canonical, regex] of PEPTIDE_ALIASES) {
    if (regex.test(s)) found.add(canonical);
  }
  return Array.from(found);
}

/**
 * Resolves whether a product represents a multi-ingredient blend and returns
 * its normalized required component tokens.
 */
export function resolveProductBlendSpec(product = {}) {
  const idLower = String(product?.id || '').toLowerCase().trim();
  const slugLower = String(product?.slug || '').toLowerCase().trim();
  const nameRaw = String(product?.canonicalName || product?.name || '');
  const nameLower = nameRaw.toLowerCase().trim();

  for (const key of [slugLower, idLower]) {
    if (key && KNOWN_BLEND_ACTIVES[key]) {
      return {
        isBlend: true,
        actives: KNOWN_BLEND_ACTIVES[key],
        idLower,
        slugLower,
        nameLower,
      };
    }
  }

  for (const [aliasKey, actives] of Object.entries(KNOWN_BLEND_ACTIVES)) {
    const aliasRe = new RegExp(`\\b${aliasKey}\\b`, 'i');
    if (aliasRe.test(nameLower) || aliasRe.test(slugLower) || aliasRe.test(idLower)) {
      return { isBlend: true, actives, idLower, slugLower, nameLower };
    }
  }

  const combinedText = `${nameRaw} ${slugLower.replace(/-/g, ' ')}`;
  const extracted = extractCanonicalActiveTokens(combinedText);
  const explicitBlendSignal = Boolean(
    product?.isBlend ||
    extracted.length >= 2 ||
    (/\b(?:blend|stack|combo|complex)\b/i.test(`${nameLower} ${slugLower}`) && extracted.length >= 1)
  );

  return {
    isBlend: explicitBlendSignal && extracted.length >= 2,
    actives: extracted,
    idLower,
    slugLower,
    nameLower,
  };
}

/**
 * Collects all normalized active tokens and explicit product IDs/slugs from a protocol.
 */
export function collectProtocolSignature(protocol = {}) {
  const rawPhases = Array.isArray(protocol?.phases)
    ? protocol.phases
    : Array.isArray(protocol?.protocol_phases)
      ? protocol.protocol_phases
      : [];

  const items = [
    ...(Array.isArray(protocol?.products) ? protocol.products : []),
    ...(Array.isArray(protocol?.peptides) ? protocol.peptides : []),
    ...(Array.isArray(protocol?.compounds) ? protocol.compounds : []),
    ...(Array.isArray(protocol?.bom) ? protocol.bom : []),
    ...rawPhases.flatMap((ph) => [
      ...(ph?.compounds || []),
      ...(ph?.drugs || []),
      ...(ph?.drugs_used || []),
      ...(ph?.items || []),
      ...(ph?.products || []),
    ]),
  ];

  const itemIds = new Set();
  const itemSlugs = new Set();
  const compoundTokens = new Set();

  if (Array.isArray(protocol?.targetProductIds)) {
    for (const tid of protocol.targetProductIds) {
      if (tid) itemIds.add(String(tid).toLowerCase().trim());
    }
  }
  if (Array.isArray(protocol?.targetSlugs)) {
    for (const ts of protocol.targetSlugs) {
      if (ts) itemSlugs.add(String(ts).toLowerCase().trim());
    }
  }

  for (const it of items) {
    if (!it) continue;
    const itId = String(it.productId || it.product_id || it.id || it.catalogRef?.productId || '').toLowerCase().trim();
    const itSlug = String(it.slug || it.product_slug || '').toLowerCase().trim();
    const itName = String(
      it.product_name || it.product_title || it.name || it.title || it.canonicalName || ''
    ).trim();

    if (itId) itemIds.add(itId);
    if (itSlug) itemSlugs.add(itSlug);

    // If an item references a blend directly (e.g. productId 'glow' or name 'GLOW'), expand its actives too
    if (KNOWN_BLEND_ACTIVES[itId]) {
      KNOWN_BLEND_ACTIVES[itId].forEach((a) => compoundTokens.add(a));
    }
    if (KNOWN_BLEND_ACTIVES[itSlug]) {
      KNOWN_BLEND_ACTIVES[itSlug].forEach((a) => compoundTokens.add(a));
    }

    for (const tok of extractCanonicalActiveTokens(`${itName} ${itId} ${itSlug}`)) {
      compoundTokens.add(tok);
    }
  }

  const titleAndSlug = `${protocol?.name || protocol?.title || ''} ${protocol?.slug || protocol?.protocol_slug || ''}`;
  const titleTokens = new Set(extractCanonicalActiveTokens(titleAndSlug));

  return {
    itemIds,
    itemSlugs,
    compoundTokens,
    titleTokens,
    titleLower: String(protocol?.name || protocol?.title || '').toLowerCase().trim(),
    slugLower: String(protocol?.slug || protocol?.protocol_slug || '').toLowerCase().trim(),
  };
}

/**
 * Determines whether a Firestore/canonical protocol strictly applies to a product.
 * For blends: REQUIRES explicit blend identity match OR ALL blend actives covered.
 */
export function matchProtocolForProduct(protocol, product = {}) {
  if (!protocol || typeof protocol !== 'object') return false;
  const spec = resolveProductBlendSpec(product);
  const sig = collectProtocolSignature(protocol);

  const exactIdMatch = Boolean(spec.idLower && sig.itemIds.has(spec.idLower));
  const exactSlugMatch = Boolean(spec.slugLower && (sig.itemIds.has(spec.slugLower) || sig.itemSlugs.has(spec.slugLower)));

  if (spec.isBlend) {
    // Prevent a 2-active blend (e.g. BPC-157 + TB-500) from matching a different fixed multi-blend SKU (e.g. GLOW with GHK-Cu)
    const specHasForeignCoformulated = ['glow', 'klow'].some(
      (coKey) => !spec.slugLower.includes(coKey) && !spec.idLower.includes(coKey) && (sig.itemIds.has(coKey) || sig.itemSlugs.has(coKey))
    );
    if (specHasForeignCoformulated && !exactIdMatch && !exactSlugMatch) {
      return false;
    }

    if (exactIdMatch || exactSlugMatch) return true;

    // Explicit blend alias in protocol title/slug (word boundary — never prose description)
    if (spec.slugLower && spec.slugLower.length >= 3) {
      const slugBoundaryRe = new RegExp(`(^|[^a-z0-9])${spec.slugLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
      if (slugBoundaryRe.test(sig.titleLower) || slugBoundaryRe.test(sig.slugLower)) {
        return true;
      }
    }

    // Strict ALL-active rule: every active in the blend must appear in the protocol's compounds
    if (spec.actives.length >= 2) {
      const allInCompounds = spec.actives.every((a) => sig.compoundTokens.has(a));
      if (allInCompounds) return true;

      const allInTitle = spec.actives.every((a) => sig.titleTokens.has(a));
      if (allInTitle) return true;
    }

    return false;
  }

  // Monocompound / non-blend matching (strict token / exact ID — no prose description substring)
  if (exactIdMatch || exactSlugMatch) return true;

  if (spec.actives.length === 1) {
    const targetTok = spec.actives[0];
    if (sig.compoundTokens.has(targetTok) || sig.titleTokens.has(targetTok)) {
      return true;
    }
  }

  if (spec.nameLower && spec.nameLower.length >= 4) {
    const cleanNameRe = new RegExp(`(^|[^a-z0-9])${spec.nameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
    if (cleanNameRe.test(sig.titleLower) || cleanNameRe.test(sig.slugLower)) {
      return true;
    }
  }

  return false;
}
