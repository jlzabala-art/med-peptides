"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ArrowRight, ChevronDown } from '@/lib/icons';
import blogRepository from '@/repositories/blogRepository';
import { findTopMatchingPosts, normalizeBlogCategory } from '@/config/blogCategories';
import { useAtlasContext } from '@/context/AtlasContextProvider';
import './JournalSidebar.css';

/**
 * SidebarBlogLink — Google Cloud UX collapsible Related Posts rail section.
 * Reuses cached `blogRepository.getAllBlogPosts(40, { slimOnly: true })` and ranks
 * up to `maxItems` relevant Clinical Journal articles for the active entity/topic.
 */
export default function SidebarBlogLink({
  topic = '',
  hints = [],
  lang = 'en',
  maxItems = 3,
  defaultOpen = true,
}) {
  const pathname = usePathname() || '';
  const { screenContext } = useAtlasContext();
  const [posts, setPosts] = useState([]);
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    let cancelled = false;
    blogRepository
      .getAllBlogPosts(40, { slimOnly: true })
      .then((list) => {
        if (!cancelled && Array.isArray(list)) setPosts(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const related = useMemo(() => {
    const contextName = screenContext?.contextAnchor?.name || screenContext?.label || '';
    const pathTokens = pathname.split('/').filter((s) => s && s.length > 2);
    const excludeSlug = pathname.startsWith('/blog/') ? pathname.replace(/^\/blog\//, '').split('/')[0] : '';
    const allHints = [topic, ...(Array.isArray(hints) ? hints : [hints]), contextName, ...pathTokens].filter(Boolean);
    return findTopMatchingPosts(posts, allHints, { limit: maxItems, excludeSlug });
  }, [posts, topic, hints, screenContext, pathname, maxItems]);

  const isEs = lang === 'es';
  const items = related.posts || [];
  const headerLabel = isEs ? 'Artículos relacionados' : 'Related Posts';

  return (
    <div className="sbl-wrap">
      <button
        type="button"
        className="sbl-header"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
      >
        <span className="sbl-header-left">
          <BookOpen size={12} aria-hidden="true" />
          <span>{headerLabel}</span>
          {items.length > 0 && <span className="sbl-count">{items.length}</span>}
        </span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          style={{
            flexShrink: 0,
            transition: 'transform .15s ease',
            transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
          }}
        />
      </button>

      {isOpen && (
        <>
          {items.length > 0 ? (
            <div className="sbl-list" role="list">
              {items.map((post) => {
                const title = (isEs && post.translations?.es?.title) || post.title || post.slug;
                const cat = normalizeBlogCategory(post.category);
                const catLabel = (isEs && cat.labelEs) || cat.label || 'Journal';
                const readMin = String(post.readTime || 6).replace(/\s*min(\s*read)?$/i, '').trim() || '6';
                const href = isEs ? `/blog/${post.slug}?lang=es` : `/blog/${post.slug}`;
                return (
                  <Link
                    key={post.slug}
                    href={href}
                    scroll={true}
                    className="sbl-item"
                    role="listitem"
                    title={title}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="sbl-title">{title}</div>
                      <div className="sbl-meta">
                        {readMin} min · {catLabel}
                      </div>
                    </div>
                    <ArrowRight size={12} className="sbl-arrow" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="sbl-list">
              <Link href={isEs ? '/blog?lang=es' : '/blog'} scroll={true} className="sbl-item">
                <span className="sbl-title">
                  {isEs ? 'Explorar artículos clínicos' : 'Read clinical briefs'}
                </span>
                <ArrowRight size={12} className="sbl-arrow" aria-hidden="true" />
              </Link>
            </div>
          )}
          <Link href={isEs ? '/blog?lang=es' : '/blog'} scroll={true} className="sbl-all">
            <span>{isEs ? 'Explorar Journal →' : 'Explore Journal →'}</span>
          </Link>
        </>
      )}
    </div>
  );
}
