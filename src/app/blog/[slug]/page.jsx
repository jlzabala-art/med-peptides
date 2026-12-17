import React from 'react';
import { headers, cookies } from 'next/headers';
import BlogPostPage from '../../../templates/BlogPostPage';
import AtlasMdxRenderer from '@/components/blog/AtlasMdxRenderer';
import { extractMdxHeadings } from '@/lib/blog/mdxClinicalUtils';
import { adminDb } from '@/lib/firebaseAdmin';
import { buildAtlasSocialMetadata, ATLAS_PUBLIC_BASE_URL, resolveMetadataLang } from '@/lib/social/socialMetadataBuilder';
import { generateBlogPostJsonLd } from '@/utils/seoStructuredData';

async function loadBlogPostRecord(slug) {
  if (!slug || !adminDb) return null;

  for (const collectionName of ['blogPosts', 'blog_posts']) {
    try {
      const directSnap = await adminDb.collection(collectionName).doc(slug).get();
      if (directSnap.exists) {
        return { id: directSnap.id, ...directSnap.data() };
      }
      const querySnap = await adminDb
        .collection(collectionName)
        .where('slug', '==', slug)
        .limit(1)
        .get();
      if (!querySnap.empty) {
        const first = querySnap.docs[0];
        return { id: first.id, ...first.data() };
      }
    } catch {
      // Fallback to alternate collection name
    }
  }
  return null;
}

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const slug = resolvedParams?.slug ? String(resolvedParams.slug) : '';

  const [headersList, cookieStore, postData] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
    loadBlogPostRecord(slug),
  ]);

  const lang = resolveMetadataLang({
    searchParams: resolvedSearch,
    linkData: postData,
    cookieLang: cookieStore?.get?.('atlas_lang')?.value || '',
    acceptLanguage: headersList?.get?.('accept-language') || '',
  });
  const isEs = lang === 'es';

  if (!postData) {
    return buildAtlasSocialMetadata({
      title: isEs ? 'Journal Clínico | Atlas Health Services' : 'Clinical Journal | Atlas Health Services',
      description: isEs
        ? 'Revisiones clínicas, protocolos de péptidos y medicina de longevidad basada en evidencia.'
        : 'Evidence-based clinical reviews, peptide protocols, and longevity medicine insights.',
      canonicalPath: slug ? `/blog/${slug}` : '/blog',
      lang,
      type: 'article',
      imageTopic: 'peptides',
    });
  }

  const esTranslation = postData.translations?.es || {};
  const title =
    (isEs ? esTranslation.title || postData.titleEs : null) ||
    postData.title ||
    (isEs ? 'Artículo Clínico' : 'Clinical Brief');
  const rawDesc =
    (isEs ? esTranslation.excerpt || esTranslation.summary || postData.excerptEs || postData.summaryEs : null) ||
    postData.excerpt ||
    postData.summary ||
    (isEs ? 'Artículo técnico y revisión clínica en Atlas Clinical Journal.' : 'Technical brief and clinical evidence review in Atlas Clinical Journal.');
  const rawHero = postData.heroImageUrl || postData.imageUrl || postData.image || '';

  return buildAtlasSocialMetadata({
    title: `${title} | Atlas Clinical Journal`,
    description: String(rawDesc).slice(0, 200),
    canonicalPath: `/blog/${postData.slug || slug}`,
    lang,
    type: 'article',
    siteName: isEs ? 'Atlas Clinical Journal · Investigación Médica' : 'Atlas Clinical Journal · Medical Briefs',
    imageUrl: rawHero,
    imageTopic: 'peptides',
    section: postData.category || 'Clinical Science',
    indexable: postData.publishToBlog !== false && postData.status !== 'draft',
  });
}

export default async function BlogPost({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const slug = resolvedParams?.slug ? String(resolvedParams.slug) : '';
  const postData = await loadBlogPostRecord(slug);

  const [headersList, cookieStore] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
  ]);
  const lang = resolveMetadataLang({
    searchParams: resolvedSearch,
    linkData: postData,
    cookieLang: cookieStore?.get?.('atlas_lang')?.value || '',
    acceptLanguage: headersList?.get?.('accept-language') || '',
  });

  const localizedMdx = lang === 'es' ? postData?.translations?.es?.bodyMdx : null;
  const mdxSource =
    (typeof localizedMdx === 'string' && localizedMdx.trim())
      ? localizedMdx
      : (typeof postData?.bodyMdx === 'string' && postData.bodyMdx.trim())
        ? postData.bodyMdx
        : (typeof postData?.markdown === 'string' && postData.markdown.trim())
          ? postData.markdown
          : '';
  let mdxHeadings = [];

  if (mdxSource) {
    try {
      mdxHeadings = extractMdxHeadings(mdxSource);
    } catch (err) {
      console.warn('[blog/[slug]/page] Server MDX heading parse skipped:', err?.message || err);
    }
  }

  const mdxNode = mdxSource ? <AtlasMdxRenderer source={mdxSource} /> : null;

  const blogJsonLd = postData ? generateBlogPostJsonLd(postData, ATLAS_PUBLIC_BASE_URL, lang) : null;

  return (
    <>
      {blogJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
        />
      )}
      <BlogPostPage mdxNode={mdxNode} mdxHeadings={mdxHeadings} />
    </>
  );
}
