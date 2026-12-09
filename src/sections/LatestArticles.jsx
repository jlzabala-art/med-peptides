'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Dna, Sparkles, Microscope } from '@/lib/icons';
import React, { useMemo, useState } from 'react';
import { useBlogPosts } from '../hooks/useBlogPosts';
import { useHomeBootstrap } from '@/context/HomeBootstrapContext';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import BlogCard from '../components/blog/BlogCard';

import './LatestArticles.css';

const TOPIC_PILLARS = [
  {
    id: 'all',
    labelEn: 'All Topics',
    labelEs: 'Todos',
    match: () => true,
  },
  {
    id: 'nutrition',
    labelEn: 'Nutrition & DNA',
    labelEs: 'Nutrición y ADN',
    match: (p) => /nutri|celiac|lactose|diet|digest|vitamin/i.test(`${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')}`),
  },
  {
    id: 'trichology',
    labelEn: 'Hair & Skin',
    labelEs: 'Capilar y Piel',
    match: (p) => /trich|hair|alopecia|latanoprost|eczema|collagen|skin/i.test(`${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')}`),
  },
  {
    id: 'longevity',
    labelEn: 'Longevity & NAD+',
    labelEs: 'Longevidad y NAD+',
    match: (p) => /longev|aging|telomere|telotest|nad|epigen|biolog|mitochond/i.test(`${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')}`),
  },
  {
    id: 'peptides',
    labelEn: 'Peptides',
    labelEs: 'Péptidos',
    match: (p) => /peptid|bpc-157|tb-500|retatrutide|tirzepatide|epitalon|semax|thym/i.test(`${p.category || ''} ${p.title || ''} ${(p.tags || []).join(' ')}`),
  },
];

const FEATURED_SLUGS = new Set([
  'celiac-disease-genetics-and-24genetics-nutrition',
  'peptides-for-beginners',
  'biological-age',
  'how-to-use-the-trichotest',
]);

export default function LatestArticles() {
  const { initialBlogPosts } = useHomeBootstrap();
  const { posts: blogPosts } = useBlogPosts(false, initialBlogPosts);
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const [activeTopic, setActiveTopic] = useState('all');
  const [viewMode, setViewMode] = useState('latest'); // 'latest' | 'featured'

  const latestPosts = useMemo(() => {
    const topicDef = TOPIC_PILLARS.find((t) => t.id === activeTopic) || TOPIC_PILLARS[0];
    const filtered = (blogPosts || []).filter((p) => p && topicDef.match(p));
    if (viewMode === 'featured') {
      const featured = filtered.filter((p) => FEATURED_SLUGS.has(p.slug));
      if (featured.length > 0) return featured.slice(0, 3);
    }
    return [...filtered]
      .sort((a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0))
      .slice(0, 3);
  }, [blogPosts, activeTopic, viewMode]);

  if (!blogPosts || blogPosts.length === 0) return null;

  const entryPillars = [
    {
      icon: Dna,
      color: '#0d9488',
      bg: '#f0fdfa',
      title: isEs ? 'Nutrición y ADN' : 'Nutrition & DNA',
      sub: isEs ? '24Genomics × GeneBites® · Guías clínicas sin precios' : '24Genomics × GeneBites® · Educational guides',
      href: '/blog?q=24Genomics',
    },
    {
      icon: Sparkles,
      color: '#1a73e8',
      bg: '#eff6ff',
      title: isEs ? 'Capilar y Dermatología' : 'Hair & Dermatology',
      sub: isEs ? 'TrichoTest™ · Protocolos personalizados' : 'TrichoTest™ · Personalized protocols',
      href: '/blog?q=TrichoTest',
    },
    {
      icon: Microscope,
      color: '#003666',
      bg: '#f1f5f9',
      title: isEs ? 'Longevidad Celular' : 'Cellular Longevity',
      sub: isEs ? 'NAD+, telómeros y ciencia de péptidos' : 'NAD+, telomeres & peptide science',
      href: '/blog?q=Longevity',
    },
  ];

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
        {/* Role-Aware / Zero-Price Educational Entry Pillars */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '10px',
            marginBottom: '20px',
          }}
        >
          {entryPillars.map((ep) => {
            const Icon = ep.icon;
            return (
              <Link
                key={ep.title}
                href={ep.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  textDecoration: 'none',
                  color: '#0f172a',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '8px',
                    background: ep.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} color={ep.color} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>{ep.title}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {ep.sub}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '14px',
            marginBottom: '14px',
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
              Atlas Blog
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>
              {viewMode === 'featured'
                ? (isEs ? 'Guías Destacadas' : 'Featured Guides')
                : (isEs ? 'Últimos Artículos' : 'Latest Articles')}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#5f6368' }}>
              {isEs
                ? 'Guías claras y basadas en evidencia sobre longevidad, metabolismo y bienestar.'
                : 'Clear, evidence-backed guides on longevity, metabolism, and cellular wellness.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setViewMode('latest')}
                style={{
                  padding: '8px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: viewMode === 'latest' ? '#e8f0fe' : '#ffffff',
                  color: viewMode === 'latest' ? '#1a73e8' : '#5f6368',
                }}
              >
                {isEs ? 'Recientes' : 'Latest'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('featured')}
                style={{
                  padding: '8px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  border: 'none',
                  borderLeft: '1px solid #dadce0',
                  cursor: 'pointer',
                  background: viewMode === 'featured' ? '#e8f0fe' : '#ffffff',
                  color: viewMode === 'featured' ? '#1a73e8' : '#5f6368',
                }}
              >
                {isEs ? 'Destacados' : 'Featured'}
              </button>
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
        </div>

        {/* Topic Filter Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '18px' }}>
          {TOPIC_PILLARS.map((tp) => {
            const active = activeTopic === tp.id;
            return (
              <button
                key={tp.id}
                type="button"
                onClick={() => setActiveTopic(tp.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: active ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: active ? '#e8f0fe' : '#ffffff',
                  color: active ? '#1a73e8' : '#5f6368',
                }}
              >
                {isEs ? tp.labelEs : tp.labelEn}
              </button>
            );
          })}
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
