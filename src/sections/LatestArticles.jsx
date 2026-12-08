'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen } from '@/lib/icons';
import React, { useMemo } from 'react';
import { useBlogPosts } from '../hooks/useBlogPosts';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import BlogCard from '../components/blog/BlogCard';

import './LatestArticles.css';

export default function LatestArticles() {
  const { posts: blogPosts } = useBlogPosts();
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';

  const latestPosts = useMemo(() => {
    return [...blogPosts]
      .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
      .slice(0, 2);
  }, [blogPosts]);

  if (latestPosts.length === 0) return null;

  return (
    <section style={{ padding: '0 16px' }}>
      <div
        style={{
          maxWidth: '1160px',
          margin: '0 auto',
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '16px',
            marginBottom: '18px',
            borderBottom: '1px solid #e8eaed',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#1a73e8',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <BookOpen size={13} aria-hidden="true" />
              {isEs ? 'Academia Científica' : 'Academy Insights'}
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>
              {isEs ? 'Últimas Investigaciones y Artículos' : 'Latest Research & Insights'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#5f6368' }}>
              {isEs
                ? 'Artículos científicos revisados, mecanismos fisiológicos y guías clínicas.'
                : 'Peer-reviewed scientific articles, physiological mechanisms, and clinical insights.'}
            </p>
          </div>

          <Link
            href="/blog"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '44px',
              padding: '0 16px',
              borderRadius: '8px',
              background: '#1a73e8',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
            }}
          >
            {isEs ? 'Explorar Todos los Artículos' : 'Explore All Articles'}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
          }}
        >
          {latestPosts.map((post) => (
            <BlogCard key={post.slug} post={post} isEs={isEs} />
          ))}
        </div>
      </div>
    </section>
  );
}
