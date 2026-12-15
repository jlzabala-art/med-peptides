import React from 'react';
import BlogPostPage from '../../../templates/BlogPostPage';
import AtlasMdxRenderer from '@/components/blog/AtlasMdxRenderer';
import { extractMdxHeadings } from '@/lib/blog/mdxClinicalUtils';
import { adminDb } from '@/lib/firebaseAdmin';

export default async function BlogPost({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug ? String(resolvedParams.slug) : '';
  let mdxNode = null;
  let mdxHeadings = [];

  if (slug && adminDb) {
    try {
      let postData = null;
      const directSnap = await adminDb.collection('blog_posts').doc(slug).get();
      if (directSnap.exists) {
        postData = directSnap.data();
      } else {
        const querySnap = await adminDb
          .collection('blog_posts')
          .where('slug', '==', slug)
          .limit(1)
          .get();
        if (!querySnap.empty) {
          postData = querySnap.docs[0].data();
        }
      }
      const mdxSource =
        (typeof postData?.bodyMdx === 'string' && postData.bodyMdx.trim())
          ? postData.bodyMdx
          : (typeof postData?.markdown === 'string' && postData.markdown.trim())
            ? postData.markdown
            : '';
      if (mdxSource) {
        mdxNode = <AtlasMdxRenderer source={mdxSource} />;
        mdxHeadings = extractMdxHeadings(mdxSource);
      }
    } catch (err) {
      console.warn('[blog/[slug]/page] Server MDX preload skipped:', err?.message || err);
    }
  }

  return <BlogPostPage mdxNode={mdxNode} mdxHeadings={mdxHeadings} />;
}
