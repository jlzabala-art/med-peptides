"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ArrowRight } from '@/lib/icons';
import blogRepository from '@/repositories/blogRepository';
import { findBestMatchingPost } from '@/config/blogCategories';
import { useAtlasContext } from '@/context/AtlasContextProvider';
import './JournalSidebar.css';

/**
 * SidebarBlogLink — discreet Clinical Journal entry point for public sidebars.
 * Prioritizes an article matching `topic` / `hints` (falling back to the
 * current AtlasContext / URL slug), or the most recent published article.
 */
export default function SidebarBlogLink({ topic = '', hints = [], lang = 'en' }) {
  const pathname = usePathname() || '';
  const { screenContext } = useAtlasContext();
  const [posts, setPosts] = useState([]);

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

  const pick = useMemo(() => {
    const contextName = screenContext?.contextAnchor?.name || screenContext?.label || '';
    const pathTokens = pathname.split('/').filter((s) => s && s.length > 2);
    const allHints = [topic, ...(Array.isArray(hints) ? hints : [hints]), contextName, ...pathTokens].filter(Boolean);
    return findBestMatchingPost(posts, allHints);
  }, [posts, topic, hints, screenContext, pathname]);

  const isEs = lang === 'es';
  const href = pick?.post ? `/blog/${pick.post.slug}` : '/blog';
  const kicker = pick?.matched
    ? isEs
      ? 'Artículo relacionado'
      : 'Related reading'
    : 'Clinical Journal';
  const title = pick?.post?.title || (isEs ? 'Explorar artículos clínicos' : 'Read clinical briefs');

  return (
    <div className="sbl-wrap">
      <Link href={href} className="sbl-link" title={title}>
        <div style={{ minWidth: 0 }}>
          <div className="sbl-kicker">
            <BookOpen size={11} />
            <span>{kicker}</span>
          </div>
          <div className="sbl-title">{title}</div>
        </div>
        <ArrowRight size={13} style={{ flexShrink: 0, marginTop: 14, opacity: 0.6 }} />
      </Link>
    </div>
  );
}
