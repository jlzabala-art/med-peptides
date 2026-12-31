import React from 'react';
import BlogPage from '../../templates/BlogPage';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import { listPublishedBlogIndexServer } from '@/repositories/blogRepository.server';

export const revalidate = 600; // 10-min ISR cache

async function fetchBlogIndexPosts() {
  try {
    return await listPublishedBlogIndexServer({ maxLimit: 150 });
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
