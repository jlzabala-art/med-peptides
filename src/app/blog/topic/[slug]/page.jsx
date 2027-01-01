import React from 'react';
import { BLOG_CATEGORIES, normalizeBlogCategory, getB2BNextStepForCategory } from '@/config/blogCategories';
import BlogTopicClient from './BlogTopicClient';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const raw = decodeURIComponent(String(resolvedParams?.slug || ''));
  const category = BLOG_CATEGORIES.find((c) => c.id === raw) || normalizeBlogCategory(raw);
  const summary = getB2BNextStepForCategory(category.id, false);
  return {
    title: `${category.label} — Atlas Blog Topic Hub`,
    description: summary?.desc || `Explore Atlas Health clinical articles on ${category.label}.`,
    alternates: {
      canonical: `/blog/topic/${category.id}`,
    },
  };
}

export default async function BlogTopicHubPage({ params }) {
  const resolvedParams = await params;
  const slug = String(resolvedParams?.slug || '');
  return <BlogTopicClient initialSlug={slug} />;
}
