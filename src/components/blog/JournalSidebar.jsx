"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ChevronDown, ArrowRight, Sparkles, BookOpen } from '@/lib/icons';
import { groupPostsByCategory, normalizeBlogCategory } from '@/config/blogCategories';
import './JournalSidebar.css';

/** Mobile collapsible Table of Contents rendered above the article on < 960px. */
export function MobileArticleToc({ headings = [], activeId }) {
  const [open, setOpen] = useState(false);
  if (!headings.length) return null;
  return (
    <div className="jrn-mobile-toc">
      <button type="button" className="jrn-mobile-toc-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={15} color="#1a73e8" /> In this article ({headings.length})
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
            placeholder="Search Clinical Journal…"
            aria-label="Search Clinical Journal"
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
          <h3 className="jrn-card-title">In this article</h3>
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
            <span>Topics &amp; Articles</span>
            <Link href="/blog" className="jrn-cat-all" style={{ padding: 0 }}>
              All ({allPosts.filter((p) => p.status !== 'draft').length})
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
                    {cat.emoji} {cat.shortLabel}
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
                          View all {cat.posts.length} articles →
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

      {/* 4. Related articles */}
      {related.length > 0 && (
        <div className="jrn-card">
          <h3 className="jrn-card-title">Related Reading</h3>
          <div className="jrn-rel-list">
            {related.map((rel) => (
              <Link key={rel.slug} href={`/blog/${rel.slug}`} className="jrn-rel-item">
                {rel.heroImageUrl ? (
                  <img className="jrn-rel-thumb" src={rel.heroImageUrl} alt="" loading="lazy" />
                ) : (
                  <div className="jrn-rel-thumb" aria-hidden="true" />
                )}
                <div style={{ minWidth: 0 }}>
                  <div className="jrn-rel-title">{rel.title}</div>
                  <div className="jrn-rel-cat">{normalizeBlogCategory(rel.category).shortLabel}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 5. B2B CTA */}
      <div className="jrn-cta">
        <h4>For Clinics &amp; Physicians</h4>
        <p>Access GMP-grade peptide monographs, clinical protocols and institutional B2B price schedules.</p>
        <Link href="/pricing">
          Explore B2B Price Schedules <ArrowRight size={14} />
        </Link>
      </div>

      {/* 6. Compact ClinicAI + linked resources + subject tags */}
      {onAskAi && (
        <div className="jrn-card">
          <h3 className="jrn-card-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#003666' }}>
              <Sparkles size={14} /> ClinicAI Synthesis
            </span>
          </h3>
          <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.45 }}>
            Get a clinical summary and relevant catalog protocols for this paper.
          </p>
          <button
            type="button"
            onClick={onAskAi}
            className="gcp-btn-secondary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem' }}
          >
            Ask ClinicAI Expert <ArrowRight size={13} />
          </button>
        </div>
      )}

      {resourcesSlot}

      {Array.isArray(post?.tags) && post.tags.length > 0 && (
        <div className="jrn-card">
          <h3 className="jrn-card-title">Subject Areas</h3>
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
