'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, FlaskConical } from '@/lib/icons';
import { useStaticData } from '@/hooks/useStaticData';
import { useProtocols } from '@/hooks/shared/useProtocols';
import { COMPOUND_MATCHERS } from './InlineReferencedCompounds';
import { withBlogReferral } from '@/utils/blogReferral';

/**
 * ArticleRelatedCatalog — "Related products & protocols" closing block for blog posts.
 * ─────────────────────────────────────────────────────────────────────────────
 * - Max 3 products + max 3 protocols, ranked by relevance to the article.
 * - NEVER renders prices, SKUs or add-to-cart: each card is a clean link to the
 *   public detail page (/p/[slug] · /proto/[slug]), where role-aware pricing applies.
 * - Data: Firestore via cached repositories (useStaticData → React Query 30 min,
 *   useProtocols → in-memory cache). Editors can pin items with
 *   `post.relatedProducts` / `post.relatedProtocols` (arrays of slugs).
 * - Layout: 3-col grid on laptop, horizontal snap-scroll carousel on mobile.
 */

const MAX_ITEMS = 3;

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
  const tags = Array.isArray(post.tags) ? post.tags.join(' ') : '';
  return {
    title: norm(`${post.title || ''} ${tags}`),
    full: norm(`${post.title || ''} ${post.excerpt || ''} ${tags} ${body}`),
  };
}

const productSlug = (p) => p?.slug || p?.id || '';
const productImage = (p) => p?.image || p?.imageUrl || p?.thumbnail || (Array.isArray(p?.images) ? p.images[0] : '') || '';
const protocolSlug = (p) => p?.slug || p?.protocol_slug || p?.protocol_id || p?.id || '';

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

export default function ArticleRelatedCatalog({ post, isEs = false }) {
  const { products = [] } = useStaticData();
  const { protocols = [] } = useProtocols({ publicOnly: true });

  const hay = useMemo(() => postHaystack(post), [post]);

  // ── Products (max 3) ──
  const relatedProducts = useMemo(() => {
    if (!post) return [];
    const pinned = Array.isArray(post.relatedProducts) ? post.relatedProducts.map(String) : [];
    const visible = products.filter(
      (p) => p && productSlug(p) && !['hidden', 'archived', 'draft'].includes(String(p.status || '').toLowerCase())
    );

    const scored = [];
    const seenNames = new Set();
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
      // Avoid showing several variants of the same compound
      const key = norm(p.name || slug);
      if (seenNames.has(key) && score < 1000) continue;
      seenNames.add(key);
      scored.push({
        key: slug,
        href: withBlogReferral(`/p/${slug}`),
        title: p.name || p.displayName || slug,
        kind: p.category || (isEs ? 'Péptido' : 'Peptide'),
        desc: p.desc || p.shortDescription || p.tagline || '',
        image: productImage(p),
        score,
      });
    }
    scored.sort((a, b) => b.score - a.score);
    const out = scored.slice(0, MAX_ITEMS);

    // Fallback: curated monographs/diagnostics when catalog matching is thin
    if (out.length < MAX_ITEMS) {
      const used = new Set(out.map((o) => o.href));
      for (const m of COMPOUND_MATCHERS) {
        if (out.length >= MAX_ITEMS) break;
        if (used.has(m.url) || !m.re.test(hay.full)) continue;
        used.add(m.url);
        out.push({
          key: m.url,
          href: withBlogReferral(m.url),
          title: m.label,
          kind: m.kind === 'Diagnostic' ? (isEs ? 'Diagnóstico' : 'Diagnostic') : (isEs ? 'Monografía' : 'Monograph'),
          desc: '',
          image: '',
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
    <section className="arc-root" aria-label={isEs ? 'Productos y protocolos relacionados' : 'Related products and protocols'}>
      <style>{ARC_CSS}</style>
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

      {relatedProducts.length > 0 && (
        <ArcGroup
          icon={<FlaskConical size={13} />}
          label={isEs ? 'Productos' : 'Products'}
          allHref="/collection/peptides"
          allLabel={isEs ? 'Ver catálogo' : 'View catalog'}
          items={relatedProducts}
          cta={isEs ? 'Ver ficha' : 'View details'}
          accent="#1a73e8"
        />
      )}

      {relatedProtocols.length > 0 && (
        <ArcGroup
          icon={<ClipboardList size={13} />}
          label={isEs ? 'Protocolos' : 'Protocols'}
          allHref="/proto"
          allLabel={isEs ? 'Ver protocolos' : 'View protocols'}
          items={relatedProtocols}
          cta={isEs ? 'Ver protocolo' : 'View protocol'}
          accent="#0d9488"
        />
      )}
    </section>
  );
}

function ArcGroup({ icon, label, allHref, allLabel, items, cta, accent }) {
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
        {items.map((it) => (
          <Link key={it.key} href={it.href} className="arc-card" role="listitem">
            <div className="arc-card-top">
              {it.image ? (
                <img src={it.image} alt="" loading="lazy" className="arc-thumb" />
              ) : (
                <span className="arc-thumb arc-thumb-ph" style={{ color: accent }} aria-hidden="true">
                  {icon}
                </span>
              )}
              <div style={{ minWidth: 0 }}>
                <div className="arc-kind" style={{ color: accent }}>{it.kind}</div>
                <div className="arc-name">{it.title}</div>
              </div>
            </div>
            {it.desc && <p className="arc-desc">{it.desc}</p>}
            <div className="arc-foot">
              <span className="arc-meta">{it.meta || ''}</span>
              <span className="arc-cta">
                {cta} <ArrowRight size={13} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const ARC_CSS = `
.arc-root { margin: 2rem 0 1.5rem; padding: 18px 18px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.arc-head { margin-bottom: 12px; }
.arc-title { margin: 0; font-size: 1rem; font-weight: 700; color: #202124; letter-spacing: -0.01em; }
.arc-sub { margin: 2px 0 0; font-size: 0.75rem; color: #5f6368; }
.arc-group + .arc-group { margin-top: 14px; padding-top: 14px; border-top: 1px solid #f1f3f4; }
.arc-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.arc-group-label { display: inline-flex; align-items: center; gap: 6px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
.arc-all { font-size: 0.75rem; font-weight: 600; color: #5f6368; text-decoration: none; }
.arc-all:hover { color: #1a73e8; }
.arc-track { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.arc-card { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid #dadce0; border-radius: 10px; background: #fff; text-decoration: none; color: #202124; transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease; min-height: 44px; }
.arc-card:hover, .arc-card:focus-visible { border-color: #1a73e8; box-shadow: 0 2px 10px rgba(26,115,232,.10); transform: translateY(-1px); outline: none; }
.arc-card-top { display: flex; align-items: center; gap: 10px; }
.arc-thumb { width: 40px; height: 40px; border-radius: 8px; object-fit: contain; background: #f8f9fa; border: 1px solid #e8eaed; flex-shrink: 0; }
.arc-thumb-ph { display: inline-flex; align-items: center; justify-content: center; }
.arc-kind { font-size: 0.64rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arc-name { font-size: 0.88rem; font-weight: 700; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.arc-desc { margin: 0; font-size: 0.76rem; line-height: 1.4; color: #5f6368; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.arc-foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.arc-meta { font-size: 0.7rem; color: #80868b; }
.arc-cta { display: inline-flex; align-items: center; gap: 4px; font-size: 0.75rem; font-weight: 600; color: #1a73e8; white-space: nowrap; }
@media (max-width: 768px) {
  .arc-root { padding: 14px 0 12px; border-left: none; border-right: none; border-radius: 0; }
  .arc-head, .arc-group-head { padding: 0 14px; }
  .arc-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 10px; padding: 2px 14px 6px; scrollbar-width: none; }
  .arc-track::-webkit-scrollbar { display: none; }
  .arc-card { flex: 0 0 78%; scroll-snap-align: start; }
}
`;
