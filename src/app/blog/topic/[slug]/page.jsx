'use client';

import React, { useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Layers } from '@/lib/icons';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { useSavedBlogPosts } from '@/hooks/useSavedBlogPosts';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { BLOG_CATEGORIES, normalizeBlogCategory, getB2BNextStepForCategory } from '@/config/blogCategories';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import BlogCard from '@/components/blog/BlogCard';
import PageHeroCard from '@/components/ui/PageHeroCard';
import '@/styles/blog.css';

export default function BlogTopicHubPage() {
  const { slug } = useParams();
  const workspace = usePublicWorkspace?.() || null;
  const isEs = workspace?.lang === 'es';
  const { posts: blogPosts, loading } = useBlogPosts();
  const { isSaved, toggleSaved } = useSavedBlogPosts();

  const category = useMemo(() => {
    const raw = decodeURIComponent(String(slug || ''));
    return BLOG_CATEGORIES.find((c) => c.id === raw) || normalizeBlogCategory(raw);
  }, [slug]);

  const topicPosts = useMemo(() => {
    const list = blogPosts.filter((p) => normalizeBlogCategory(p.category).id === category.id);
    // Guided reading order: shorter/introductory articles first ("Start Here -> Deep Dive")
    return [...list].sort((a, b) => (Number(a.readTime) || 6) - (Number(b.readTime) || 6));
  }, [blogPosts, category.id]);

  const topicLabel = isEs && category.labelEs ? category.labelEs : category.label;
  const topicSummary = getB2BNextStepForCategory(category.id, isEs);

  usePageMeta({
    title: `${topicLabel} — Atlas Blog Topic Hub`,
    description: topicSummary.desc,
    path: `/blog/topic/${category.id}`,
  });

  return (
    <div className="page-shell" style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: 72 }}>
      <PublicUnifiedHeader
        breadcrumb={[
          { label: 'Home', href: '/' },
          { label: 'Atlas Blog', href: '/blog' },
          { label: topicLabel },
        ]}
        hideCurrencySelector
        inquiryContextType="general"
        mobileTitle={topicLabel}
        mobileSubtitle="Atlas Blog Topic Hub"
      />

      <main className="page-container" style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 16px' }}>
        <div style={{ marginBottom: 14 }}>
          <Link
            href="/blog"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600, color: '#1a73e8', textDecoration: 'none' }}
          >
            <ArrowLeft size={14} />
            <span>{isEs ? 'Volver a Atlas Blog' : 'Back to Atlas Blog'}</span>
          </Link>
        </div>

        <PageHeroCard
          brandRight="TOPIC HUB"
          badges={[
            `${topicPosts.length} ${isEs ? 'Artículos' : 'Articles'}`,
            isEs ? 'Ruta Guiada: Inicio → Profundización' : 'Guided Path: Start Here → Deep Dive',
          ]}
          metaItems={[
            { label: isEs ? 'TEMA:' : 'TOPIC:', value: topicLabel },
            { label: isEs ? 'AUDIENCIA:' : 'AUDIENCE:', value: isEs ? 'Todos los perfiles' : 'All Profiles' },
          ]}
          title={topicLabel}
          subtitle={topicSummary.desc}
        />

        <div
          style={{
            marginTop: 18,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 700, color: '#003666' }}>
            <BookOpen size={15} color="#1a73e8" />
            <span>{isEs ? 'Lecturas ordenadas de nivel básico a avanzado' : 'Reading path ordered from foundational to deep dive'}</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Layers size={14} color="#5f6368" />
            {BLOG_CATEGORIES.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href={`/blog/topic/${c.id}`}
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  border: c.id === category.id ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: c.id === category.id ? '#e8f0fe' : '#fff',
                  color: c.id === category.id ? '#1a73e8' : '#5f6368',
                }}
              >
                {isEs && c.shortLabelEs ? c.shortLabelEs : c.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>Loading topic…</div>
        ) : (
          <div className="blog-grid" style={{ padding: 0 }}>
            {topicPosts.map((post) => (
              <BlogCard
                key={post.slug}
                post={post}
                isEs={isEs}
                saved={isSaved(post.slug)}
                onToggleSave={toggleSaved}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
