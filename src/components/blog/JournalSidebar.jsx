"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ChevronDown, ArrowRight, Sparkles, BookOpen } from '@/lib/icons';
import { groupPostsByCategory, normalizeBlogCategory } from '@/config/blogCategories';
import './JournalSidebar.css';

/** Mobile collapsible Table of Contents rendered above the article on < 960px. */
export function MobileArticleToc({ headings = [], activeId, isEs = false }) {
  const [open, setOpen] = useState(false);
  if (!headings.length) return null;
  return (
    <div className="jrn-mobile-toc">
      <button type="button" className="jrn-mobile-toc-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={15} color="#1a73e8" /> {isEs ? 'En este artículo' : 'In this article'} ({headings.length})
        </span>
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>
      {open && (
        <div className="jrn-mobile-toc-body">
          <ul className="jrn-toc-list">
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className={`jrn-toc-link ${h.level === 3 ? 'is-sub' : ''} ${activeId === h.id ? 'is-active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * JournalSidebar — B2B Clinical Journal right rail for /blog/[slug]
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Search within the Journal
 * 2. In this article (TOC with active section tracking)
 * 3. Categorized posts accordion (current category open by default)
 * 4. Related articles (3 compact cards)
 * 5. B2B Pricing CTA
 * 6. Optional ClinicAI & subject tags
 */
export default function JournalSidebar({
  post,
  allPosts = [],
  headings = [],
  activeHeadingId = null,
  onAskAi,
  resourcesSlot = null,
  isEs = false,
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const currentCat = useMemo(() => normalizeBlogCategory(post?.category), [post?.category]);
  const [openCatId, setOpenCatId] = useState(currentCat.id);
  useEffect(() => {
    setOpenCatId(currentCat.id);
  }, [currentCat.id]);

  const categories = useMemo(() => groupPostsByCategory(allPosts), [allPosts]);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return allPosts
      .filter((p) => p && p.status !== 'draft' && (p.title?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)))
      .slice(0, 5);
  }, [allPosts, query]);

  const related = useMemo(() => {
    const published = allPosts.filter((p) => p && p.status !== 'draft' && p.slug !== post?.slug);
    const explicitSlugs = Array.isArray(post?.relatedPosts) ? post.relatedPosts : [];
    const byExplicit = published.filter((p) => explicitSlugs.includes(p.slug));
    if (byExplicit.length >= 3) return byExplicit.slice(0, 3);

    const seen = new Set(byExplicit.map((p) => p.slug));
    const sameCat = published.filter(
      (p) => !seen.has(p.slug) && normalizeBlogCategory(p.category).id === currentCat.id
    );
    const rest = published.filter((p) => !seen.has(p.slug) && normalizeBlogCategory(p.category).id !== currentCat.id);
    return [...byExplicit, ...sameCat, ...rest].slice(0, 3);
  }, [allPosts, post?.slug, post?.relatedPosts, currentCat.id]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/blog?q=${encodeURIComponent(q)}`);
  };

  return (
    <aside className="jrn-aside" aria-label="Clinical Journal navigation">
      {/* 1. Journal search */}
      <div className="jrn-card">
        <form onSubmit={handleSearchSubmit} className="jrn-search" role="search">
          <Search size={15} color="#5f6368" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEs ? 'Buscar en Atlas Blog…' : 'Search Atlas Blog…'}
            aria-label={isEs ? 'Buscar en Atlas Blog' : 'Search Atlas Blog'}
          />
        </form>
        {searchHits.length > 0 && (
          <div className="jrn-search-results">
            {searchHits.map((hit) => (
              <Link key={hit.slug} href={`/blog/${hit.slug}`} className="jrn-search-item">
                {hit.title}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 2. In this article (desktop TOC) */}
      {headings.length > 0 && (
        <div className="jrn-card jrn-toc-desktop">
          <h3 className="jrn-card-title">{isEs ? 'En este artículo' : 'In this article'}</h3>
          <ul className="jrn-toc-list">
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className={`jrn-toc-link ${h.level === 3 ? 'is-sub' : ''} ${activeHeadingId === h.id ? 'is-active' : ''}`}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 3. Categorized posts accordion */}
      {categories.length > 0 && (
        <div className="jrn-card">
          <h3 className="jrn-card-title">
            <span>{isEs ? 'Temas y Artículos' : 'Topics & Articles'}</span>
            <Link href="/blog" className="jrn-cat-all" style={{ padding: 0 }}>
              {isEs ? 'Todos' : 'All'} ({allPosts.filter((p) => p.status !== 'draft').length})
            </Link>
          </h3>
          {categories.map((cat) => {
            const isOpen = openCatId === cat.id;
            const isCurrent = currentCat.id === cat.id;
            return (
              <div key={cat.id} className="jrn-cat">
                <button
                  type="button"
                  className={`jrn-cat-btn ${isCurrent ? 'is-current' : ''}`}
                  aria-expanded={isOpen}
                  onClick={() => setOpenCatId(isOpen ? null : cat.id)}
                >
                  <span>
                    {cat.emoji} {isEs && cat.shortLabelEs ? cat.shortLabelEs : cat.shortLabel}
                  </span>
                  <span className="jrn-cat-count">{cat.posts.length}</span>
                  <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s', flexShrink: 0 }} />
                </button>
                {isOpen && (
                  <ul className="jrn-cat-posts">
                    {cat.posts.slice(0, 5).map((item) => (
                      <li key={item.slug}>
                        <Link
                          href={`/blog/${item.slug}`}
                          className={`jrn-post-link ${item.slug === post?.slug ? 'is-active' : ''}`}
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                    {cat.posts.length > 5 && (
                      <li>
                        <Link href={`/blog?category=${encodeURIComponent(cat.label)}`} className="jrn-cat-all">
                          {isEs ? `Ver los ${cat.posts.length} artículos →` : `View all ${cat.posts.length} articles →`}
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Contextual Next Steps (GCP UX — Patients & Physicians) */}
      <div className="jrn-card" style={{ background: '#ffffff', border: '1px solid #dadce0' }}>
        <h3 className="jrn-card-title" style={{ color: '#202124', marginBottom: 6 }}>
          {isEs ? 'Aplicar esta Evidencia' : 'Apply This Clinical Evidence'}
        </h3>
        <p style={{ margin: '0 0 12px', fontSize: '0.79rem', color: '#5f6368', lineHeight: 1.5 }}>
          {isEs
            ? 'Conecta este tema con un triaje personalizado para pacientes o protocolos clínicos GMP para médicos.'
            : 'Connect this topic with a personalized patient triage or GMP clinical protocols for physicians.'}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link
            href="/discover"
            className="gcp-btn-primary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', minHeight: '38px', textDecoration: 'none', background: '#1a73e8', borderColor: '#1a73e8', color: '#ffffff' }}
          >
            {isEs ? 'Triaje B2C y Clínicas' : '60s Triage & Clinics'} <ArrowRight size={13} />
          </Link>
          <Link
            href="/partners/doctors"
            className="gcp-btn-secondary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', minHeight: '38px', textDecoration: 'none' }}
          >
            {isEs ? 'Portal Médicos y Compounding' : 'Physicians & Compounding'}
          </Link>
        </div>
      </div>

      {resourcesSlot}

      {Array.isArray(post?.tags) && post.tags.length > 0 && (
        <div className="jrn-card">
          <h3 className="jrn-card-title">{isEs ? 'Áreas Temáticas' : 'Subject Areas'}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?q=${encodeURIComponent(tag)}`}
                className="tag-pill"
                style={{ textTransform: 'capitalize', fontSize: '0.72rem', padding: '3px 9px', textDecoration: 'none' }}
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
