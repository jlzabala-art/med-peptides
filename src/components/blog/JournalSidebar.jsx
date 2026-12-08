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
    <aside className="jrn-aside" aria-label="Article table of contents">
      {/* Minimalist In This Article TOC (distraction-free reading) */}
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
    </aside>
  );
}
