import React from 'react';
import BlogPage from '../../templates/BlogPage';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import { adminDb } from '@/lib/firebaseAdmin';

export const revalidate = 600; // 10-min ISR cache

async function fetchBlogIndexPosts() {
  try {
    const snap = await adminDb
      .collection('blogPosts')
      .select(
        'title',
        'slug',
        'excerpt',
        'summary',
        'category',
        'readTime',
        'publishDate',
        'createdAt',
        'heroImageUrl',
        'imageUrl',
        'imageAlt',
        'tags',
        'status',
        'author',
        'translations'
      )
      .limit(100)
      .get();

    return snap.docs
      .map((doc) => {
        const d = doc.data() || {};
        return {
          id: doc.id,
          slug: d.slug || doc.id,
          title: d.title || '',
          excerpt: d.excerpt || d.summary || '',
          category: d.category || 'Longevity & Anti-Aging',
          readTime: Number(d.readTime) || 6,
          publishDate: d.publishDate || (typeof d.createdAt === 'string' ? d.createdAt : ''),
          heroImageUrl: d.heroImageUrl || d.imageUrl || '',
          imageUrl: d.imageUrl || d.heroImageUrl || '',
          imageAlt: d.imageAlt || d.title || '',
          tags: Array.isArray(d.tags) ? d.tags : [],
          status: d.status || 'published',
          author: d.author || 'Atlas',
          translations: d.translations?.es
            ? {
                es: {
                  title: d.translations.es.title || '',
                  excerpt: d.translations.es.excerpt || '',
                },
              }
            : undefined,
        };
      })
      .filter((p) => p.status !== 'draft')
      .sort((a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0));
  } catch (err) {
    console.warn('[BlogIndex] SSR fetch fallback to client:', err?.message);
    return null;
  }
}

export const metadata = {
  title: 'Physiological Optimization Academy — Scientific Insights & Protocols | Atlas Health',
  description: 'Explore peer-reviewed scientific articles, clinical mechanisms, and precision peptide insights across recovery, longevity, and metabolic health.',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/blog',
  },
  openGraph: {
    title: 'Physiological Optimization Academy | Atlas Health',
    description: 'Peer-reviewed articles, clinical mechanisms, and peptide therapeutic protocols.',
    url: 'https://www.atlashealth-services.com/blog',
    siteName: 'Atlas Health',
    type: 'website',
  },
};

export default async function BlogIndex() {
  const initialPosts = await fetchBlogIndexPosts();
  return (
    <div className="atlas-page-bg">
      <PublicUnifiedHeader />
      <BlogPage initialPosts={initialPosts} />
      <PublicUnifiedFooter />
    </div>
  );
}
