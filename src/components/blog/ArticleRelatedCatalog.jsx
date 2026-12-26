'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Dna,
  Droplets,
  FlaskConical,
  Layers,
  Pill,
  Sparkles,
  Syringe,
} from '@/lib/icons';
import { useStaticData } from '@/hooks/useStaticData';
import { useProtocols } from '@/hooks/shared/useProtocols';
import { COMPOUND_MATCHERS } from './InlineReferencedCompounds';
import { withBlogReferral } from '@/utils/blogReferral';
import { isApiOrRawMaterialVariant } from '@/utils/strictFilterEngine';

/**
 * ArticleRelatedCatalog — "Related products & protocols" closing block for blog posts.
 * ─────────────────────────────────────────────────────────────────────────────
 * - Max 3 finished products/diagnostics (strictly ZERO raw APIs or bulk powders)
 *   + max 3 protocols, ranked by relevance to the article.
 * - NEVER renders prices, SKUs or add-to-cart: each card is a clean link to the
 *   public detail page (/p/[slug] · /proto/[slug]), where role-aware pricing applies.
 * - Shares unified 108px visual card anatomy with Related Reading in ArticleContextualFooter.
 */

const MAX_ITEMS = 3;

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const FINISHED_PRESENTATION_RE = /\b(vial|pen|capsule|tablet|spray|nasal|cream|gel|kit|test|bottle|drops|solution)\b/i;

export function isFinishedBlogCatalogProduct(p) {
  if (!p || typeof p !== 'object') return false;
  const id = String(p.id || p.slug || '').toLowerCase().trim();
  const type = String(p.productType || p.primaryType || p.type || p.category || '').toLowerCase();
  const name = String(p.name || p.canonicalName || p.displayName || '').toLowerCase();
  const pres = String(p.presentation || p.format || '').toLowerCase();

  if (p.is_raw_api === true || p.isApi === true) return false;
  if (id.startsWith('api-') || id.endsWith('-bulk')) return false;
  if (
    type.includes('raw_api') ||
    type.includes('raw_material') ||
    type.includes('api_raw_material') ||
    type === 'api' ||
    type.includes('bulk')
  ) {
    return false;
  }
  if (
    name.includes('bulk api') ||
    name.includes('(bulk api)') ||
    name.includes('raw powder') ||
    name.includes('bulk powder')
  ) {
    return false;
  }

  const hasFinishedPres = FINISHED_PRESENTATION_RE.test(`${pres} ${name}`);
  if (isApiOrRawMaterialVariant({}, p) && !hasFinishedPres) return false;

  return true;
}

/** Builds a tolerant word-boundary regex: "BPC-157" matches "bpc 157", "bpc157", "BPC-157". */
function termRegex(term) {
  const t = norm(term).trim();
  if (t.length < 3) return null;
  const pattern = t
    .split(/[\s\-_/]+/)
    .filter(Boolean)
    .map(escapeRe)
    .join('[\\s\\-_/]?');
  try {
    return new RegExp(`(^|[^a-z0-9])${pattern}($|[^a-z0-9])`, 'i');
  } catch {
    return null;
  }
}

function postHaystack(post) {
  if (!post) return { title: '', full: '' };
  const body = Array.isArray(post.body)
    ? post.body
        .map((b) => [b?.content, b?.heading, Array.isArray(b?.items) ? b.items.join(' ') : ''].filter(Boolean).join(' '))
        .join(' ')
    : typeof post.content === 'string'
      ? post.content
      : '';
  const mdx = [post.bodyMdx, post.markdown, post.translations?.es?.bodyMdx]
    .filter((v) => typeof v === 'string' && v.trim())
    .join(' ');
  const tags = Array.isArray(post.tags) ? post.tags.join(' ') : '';
  return {
    title: norm(`${post.title || ''} ${tags}`),
    full: norm(`${post.title || ''} ${post.excerpt || ''} ${tags} ${body} ${mdx}`),
  };
}

const productSlug = (p) => p?.slug || p?.id || '';
const protocolSlug = (p) => p?.slug || p?.protocol_slug || p?.protocol_id || p?.id || '';

const COMPOUND_CANONICAL_ALIASES = {
  bpc: 'bpc157',
  bpc157: 'bpc157',
  tb4: 'tb500',
  tb500: 'tb500',
  thymosinbeta4: 'tb500',
  ghk: 'ghkcu',
  ghkcu: 'ghkcu',
  glowtriplepeptide: 'glow',
  glow: 'glow',
  nad: 'nadplus',
  nadplus: 'nadplus',
};

function canonicalProductDedupeKey(p) {
  const raw = norm(p?.canonicalKey || p?.canonicalName || p?.name || productSlug(p)).replace(/[^a-z0-9]/g, '');
  return COMPOUND_CANONICAL_ALIASES[raw] || raw;
}

function resolveCatalogItemIcon(item, isProtocol = false) {
  if (isProtocol) return <ClipboardList size={28} strokeWidth={1.75} />;
  const hay = norm(`${item?.title || ''} ${item?.kind || ''} ${item?.meta || ''}`);
  if (/\b(glow|klow|blend|stack)\b|\+/.test(hay)) return <Layers size={28} strokeWidth={1.75} />;
  if (/\b(diagnostic|dna|genetic|epigenetic|test)\b/.test(hay)) return <Dna size={28} strokeWidth={1.75} />;
  if (/\b(cream|serum|gel|skin|dermal|cosmeceutical|collagen|ghk)\b/.test(hay)) return <Sparkles size={28} strokeWidth={1.75} />;
  if (/\b(spray|drops|water|solution|nasal)\b/.test(hay)) return <Droplets size={28} strokeWidth={1.75} />;
  if (/\b(capsule|tablet|oral|supplement|nutraceutical)\b/.test(hay)) return <Pill size={28} strokeWidth={1.75} />;
  if (/\b(pen|epipen|syringe|injectable)\b/.test(hay)) return <Syringe size={28} strokeWidth={1.75} />;
  if (/\b(nad|longevity|mitochondrial|metabolic|glp|sema|tirz|reta)\b/.test(hay)) return <Activity size={28} strokeWidth={1.75} />;
  return <FlaskConical size={28} strokeWidth={1.75} />;
}

function protocolCompounds(p) {
  const phases = p?.phase_blueprints?.length ? p.phase_blueprints : p?.phases || [];
  return [
    ...new Set(
      phases
        .flatMap((ph) => ph?.drugs || ph?.drugs_used || ph?.compounds || ph?.peptides || [])
        .map((d) => (typeof d === 'string' ? d : d?.product_title || d?.name || d?.compound || d?.peptide_name || d?.product_slug))
        .filter(Boolean)
    ),
  ];
}

export default function ArticleRelatedCatalog({ post, isEs = false, embedded = false, onItemClick = null }) {
  const { products = [] } = useStaticData();
  const { protocols = [] } = useProtocols({ publicOnly: true });

  const hay = useMemo(() => postHaystack(post), [post]);

  // ── Products (max 3 finished formulations/diagnostics — strictly zero raw APIs) ──
  const relatedProducts = useMemo(() => {
    if (!post) return [];
    const pinned = Array.isArray(post.relatedProducts) ? post.relatedProducts.map(String) : [];
    const visible = products.filter(
      (p) =>
        p &&
        productSlug(p) &&
        !['hidden', 'archived', 'draft'].includes(String(p.status || '').toLowerCase()) &&
        isFinishedBlogCatalogProduct(p)
    );

    const byCanonical = new Map();
    for (const p of visible) {
      const slug = productSlug(p);
      let score = pinned.includes(slug) ? 1000 - pinned.indexOf(slug) : 0;
      const names = [p.name, p.canonicalName, p.displayName].filter(Boolean);
      for (const n of names) {
        const re = termRegex(n);
        if (!re) continue;
        if (re.test(hay.title)) score += 10;
        else if (re.test(hay.full)) score += 5;
      }
      if (score <= 0) continue;

      const canonicalKey = canonicalProductDedupeKey(p);
      const variantCount = Array.isArray(p.variants) ? p.variants.length : 0;
      const title = p.name || p.displayName || slug;
      const kind = p.category || (isEs ? 'Formulación' : 'Formulation');
      const meta = p.purity || p.presentation || '';
      const candidate = {
        key: slug,
        href: withBlogReferral(`/p/${slug}`),
        title,
        kind,
        meta,
        desc: p.desc || p.shortDescription || p.tagline || '',
        iconNode: resolveCatalogItemIcon({ title, kind, meta }, false),
        variantCount,
        score,
      };

      const prev = byCanonical.get(canonicalKey);
      const isBetter =
        !prev ||
        candidate.score > prev.score ||
        (candidate.score === prev.score && candidate.variantCount > prev.variantCount) ||
        (candidate.score === prev.score &&
          candidate.variantCount === prev.variantCount &&
          candidate.title.length > prev.title.length);
      if (isBetter) {
        byCanonical.set(canonicalKey, candidate);
      }
    }
    const scored = Array.from(byCanonical.values()).sort((a, b) => b.score - a.score);
    const out = scored.slice(0, MAX_ITEMS);

    // Fallback: curated monographs/diagnostics when catalog matching is thin
    if (out.length < MAX_ITEMS) {
      const used = new Set(out.map((o) => o.href.split('?')[0]));
      for (const m of COMPOUND_MATCHERS) {
        if (out.length >= MAX_ITEMS) break;
        if (used.has(m.url) || !m.re.test(hay.full)) continue;
        used.add(m.url);
        out.push({
          key: m.url,
          href: withBlogReferral(m.url),
          title: m.label,
          kind: m.kind === 'Diagnostic' ? (isEs ? 'Diagnóstico' : 'Diagnostic') : (isEs ? 'Monografía' : 'Monograph'),
          meta: isEs ? 'Referencia clínica' : 'Clinical brief',
          desc: '',
          iconNode: resolveCatalogItemIcon({ title: m.label, kind: m.kind, meta: '' }, false),
        });
      }
    }
    return out;
  }, [post, products, hay, isEs]);

  // ── Protocols (max 3) ──
  const relatedProtocols = useMemo(() => {
    if (!post || !protocols.length) return [];
    const pinned = Array.isArray(post.relatedProtocols) ? post.relatedProtocols.map(String) : [];
    const postTags = new Set((post.tags || []).map((t) => norm(t).trim()).filter(Boolean));
    const productNames = relatedProducts.map((p) => norm(p.title));

    return protocols
      .map((p) => {
        const slug = protocolSlug(p);
        if (!slug) return null;
        let score = pinned.includes(slug) ? 1000 - pinned.indexOf(slug) : 0;
        const compounds = protocolCompounds(p);
        for (const c of compounds) {
          const re = termRegex(c);
          if (re && re.test(hay.full)) score += 4;
          if (productNames.includes(norm(c))) score += 2;
        }
        for (const t of p.tags || []) {
          if (postTags.has(norm(t).trim())) score += 3;
        }
        const goal = p.primary_goal || p.category;
        const goalRe = goal ? termRegex(goal) : null;
        if (goalRe && goalRe.test(hay.full)) score += 2;
        const titleRe = termRegex(p.title);
        if (titleRe && titleRe.test(hay.full)) score += 6;
        if (score <= 0) return null;
        return {
          key: slug,
          href: withBlogReferral(`/proto/${slug}`),
          title: p.title,
          kind: p.primary_goal || p.category || (isEs ? 'Protocolo clínico' : 'Clinical protocol'),
          desc: p.tagline || p.overview_summary || '',
          meta: [
            p.duration_weeks ? `${p.duration_weeks} ${isEs ? 'semanas' : 'weeks'}` : null,
            p.phase_count ? `${p.phase_count} ${isEs ? 'fases' : 'phases'}` : null,
          ].filter(Boolean).join(' · '),
          score,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ITEMS);
  }, [post, protocols, hay, relatedProducts, isEs]);

  if (!relatedProducts.length && !relatedProtocols.length) return null;

  return (
    <section
      className={embedded ? 'arc-root arc-embedded' : 'arc-root'}
      aria-label={isEs ? 'Productos y protocolos relacionados' : 'Related products and protocols'}
    >
      {!embedded && <style>{ARC_CSS}</style>}
      {!embedded && (
        <header className="arc-head">
          <div>
            <h2 className="arc-title">{isEs ? 'Relacionado con este artículo' : 'Related to this article'}</h2>
            <p className="arc-sub">
              {isEs
                ? 'Fichas educativas. Consulta siempre con tu especialista.'
                : 'Educational reference. Always consult your clinician.'}
            </p>
          </div>
        </header>
      )}

      {relatedProducts.length > 0 && (
        <ArcGroup
          icon={<FlaskConical size={13} />}
          label={isEs ? 'Formulaciones recomendadas' : 'Recommended Formulations'}
          allHref="/collection/peptides"
          allLabel={isEs ? 'Ver catálogo' : 'View catalog'}
          items={relatedProducts}
          cta={isEs ? 'Ver ficha' : 'View details'}
          accent="#1a73e8"
          tintBg="linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)"
          onItemClick={onItemClick}
        />
      )}

      {relatedProtocols.length > 0 && (
        <ArcGroup
          icon={<ClipboardList size={13} />}
          label={isEs ? 'Protocolos clínicos' : 'Clinical Protocols'}
          allHref="/proto"
          allLabel={isEs ? 'Ver protocolos' : 'View protocols'}
          items={relatedProtocols}
          cta={isEs ? 'Ver protocolo' : 'View protocol'}
          accent="#0d9488"
          tintBg="linear-gradient(135deg, #f0fdfa 0%, #f8fafc 100%)"
          onItemClick={onItemClick}
        />
      )}
    </section>
  );
}

const GENERIC_PEPTIDE_EDITORIAL_HERO =
  'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/khavinson-short-peptide-bioregulators-cartalax-thymogen-testagen-cardiogen.jpg';

function ArcGroup({ icon, label, allHref, allLabel, items, cta, accent, tintBg, onItemClick }) {
  return (
    <div className="arc-group">
      <div className="arc-group-head">
        <span className="arc-group-label" style={{ color: accent }}>
          {icon}
          {label}
        </span>
        <Link href={allHref} className="arc-all">
          {allLabel} →
        </Link>
      </div>
      <div className="arc-track" role="list">
        {items.map((it) => {
          const isPeptideCard = /peptide/i.test(String(it.kind || ''));
          return (
            <Link
              key={it.key}
              href={it.href}
              scroll={true}
              className="arc-card"
              role="listitem"
              onClick={() => onItemClick?.(it)}
            >
              <div
                className="arc-media"
                style={
                  isPeptideCard
                    ? {
                        backgroundImage: `url(${GENERIC_PEPTIDE_EDITORIAL_HERO})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        padding: 0,
                      }
                    : { background: tintBg }
                }
                role={isPeptideCard ? 'img' : undefined}
                aria-label={isPeptideCard ? 'Generic peptide laboratory illustration' : undefined}
              >
                {!isPeptideCard && (
                  <span className="arc-media-ph" style={{ color: accent }} aria-hidden="true">
                    {it.iconNode || icon}
                  </span>
                )}
                <span className="arc-kind-pill" style={{ color: accent }}>
                  {it.kind}
                </span>
                {it.meta && <span className="arc-meta-pill">{it.meta}</span>}
              </div>
              <div className="arc-card-body">
                <div className="arc-name">{it.title}</div>
                {it.desc && <p className="arc-desc">{it.desc}</p>}
                <div className="arc-foot">
                  <span className="arc-cta" style={{ color: accent }}>
                    {cta} <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export const ARC_CSS = `
.arc-root { margin: 2rem 0 1.5rem; padding: 18px 18px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.arc-root.arc-embedded { margin: 0; padding: 0; background: transparent; border: none; border-radius: 0; }
.arc-head { margin-bottom: 12px; }
.arc-title { margin: 0; font-size: 1rem; font-weight: 700; color: #202124; letter-spacing: -0.01em; }
.arc-sub { margin: 2px 0 0; font-size: 0.75rem; color: #5f6368; }
.arc-group + .arc-group { margin-top: 16px; }
.arc-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.arc-group-label { display: inline-flex; align-items: center; gap: 6px; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
.arc-all { font-size: 0.75rem; font-weight: 600; color: #5f6368; text-decoration: none; }
.arc-all:hover { color: #1a73e8; }
.arc-track { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.arc-card { display: flex; flex-direction: column; border: 1px solid #dadce0; border-radius: 10px; background: #fff; text-decoration: none; color: #202124; overflow: hidden; transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease; min-height: 44px; }
.arc-card:hover, .arc-card:focus-visible { border-color: #1a73e8; box-shadow: 0 4px 14px rgba(26,115,232,.12); transform: translateY(-2px); outline: none; }
.arc-media { position: relative; height: 116px; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #eef2f6; overflow: hidden; padding: 8px; }
.arc-media-ph { width: 60px; height: 60px; border-radius: 16px; background: #ffffff; border: 1px solid #dbe4f0; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 0 0 1px rgba(26, 115, 232, 0.06); }
.arc-kind-pill { position: absolute; top: 8px; left: 8px; font-size: 0.64rem; font-weight: 700; background: rgba(255,255,255,0.94); border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 999px; max-width: 62%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arc-meta-pill { position: absolute; top: 8px; right: 8px; font-size: 0.64rem; font-weight: 600; color: #475569; background: rgba(255,255,255,0.94); border: 1px solid #e2e8f0; padding: 2px 7px; border-radius: 999px; max-width: 34%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arc-card-body { display: flex; flex-direction: column; gap: 6px; padding: 12px; flex: 1; }
.arc-name { font-size: 0.88rem; font-weight: 700; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.arc-desc { margin: 0; font-size: 0.76rem; line-height: 1.4; color: #5f6368; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.arc-foot { margin-top: auto; padding-top: 4px; display: flex; align-items: center; justify-content: flex-start; }
.arc-cta { display: inline-flex; align-items: center; gap: 4px; font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
@media (max-width: 768px) {
  .arc-root { padding: 14px 0 12px; border-left: none; border-right: none; border-radius: 0; }
  .arc-root.arc-embedded { padding: 0; }
  .arc-head, .arc-group-head { padding: 0 2px; }
  .arc-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 10px; padding: 2px 2px 6px; scrollbar-width: none; }
  .arc-track::-webkit-scrollbar { display: none; }
  .arc-card { flex: 0 0 80%; scroll-snap-align: start; }
}
`;
