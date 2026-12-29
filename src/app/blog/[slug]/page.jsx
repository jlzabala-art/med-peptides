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
  const hay = `${slug} ${postData?.title || ''} ${postData?.category || ''}`.toLowerCase();
  const isEternaWearables = hay.includes('wearable') || hay.includes('ring');
  const isEterna = isEternaWearables || hay.includes('eterna') || hay.includes('longevity clinic') || hay.includes('b2b');
  const isEs = lang === 'es';
  const nextStep = isEternaWearables
    ? {
        badge: isEs ? 'ECOSISTEMA ETERNA®' : 'ETERNA® ECOSYSTEM',
        title: isEs ? '¿Usas Garmin, Oura, Apple Health o Fitbit?' : 'Using Garmin, Oura, Apple Health or Fitbit?',
        desc: isEs
          ? 'Explora los 8 wearables compatibles y cómo llegan los datos al panel clínico.'
          : 'Explore all 8 compatible wearables and see how telemetry lands in the clinic dashboard.',
        cta: isEs ? 'Ver wearables compatibles →' : 'Explore compatible wearables →',
        href: '/eterna?view=wearables&utm_source=blog&utm_medium=internal&utm_campaign=article_cta',
      }
    : isEterna
      ? {
          badge: isEs ? 'PARA CLÍNICAS · B2B' : 'FOR CLINICS · B2B',
          title: isEs ? 'Prueba la demo interactiva de 7 pasos' : 'Try the interactive 7-step clinic demo',
          desc: isEs
            ? 'Explora cómo las clínicas unifican ADN, analíticas, wearables y pautas en un solo panel. Beta gratuita hasta 31 ene 2027.'
            : 'See how clinics unify DNA, blood labs, wearables and action plans in one light-mode workspace. Free Beta until 31 Jan 2027.',
          cta: isEs ? 'Abrir Portal Clínico B2B →' : 'Open B2B Clinic Demo →',
          href: '/eterna?module=b2b&utm_source=blog&utm_medium=internal&utm_campaign=article_cta',
        }
      : {
          badge: isEs ? 'CATÁLOGO ATLAS' : 'ATLAS CATALOG',
          title: isEs ? 'Explora péptidos, protocolos y diagnósticos' : 'Explore verified peptides, protocols & diagnostics',
          desc: isEs
            ? 'Consulta fichas técnicas, guías clínicas y paneles disponibles para profesionales.'
            : 'Review technical specifications, clinical protocols and diagnostic panels for professionals.',
          cta: isEs ? 'Explorar catálogo →' : 'Browse catalog →',
          href: '/catalog?utm_source=blog&utm_medium=internal&utm_campaign=article_cta',
        };

  return (
    <>
      {blogJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
        />
      )}
      <BlogPostPage mdxNode={mdxNode} mdxHeadings={mdxHeadings} />
      <aside
        aria-label={isEs ? 'Siguiente paso recomendado' : 'Recommended next step'}
        style={{
          maxWidth: '900px',
          margin: '0 auto 48px',
          padding: '0 20px',
        }}
      >
        <div
          style={{
            backgroundColor: '#f0f9ff',
            border: '1px solid #bae6fd',
            borderRadius: '12px',
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0369a1', letterSpacing: '0.05em' }}>
              {nextStep.badge}
            </span>
            <strong style={{ fontSize: '1rem', color: '#003666' }}>{nextStep.title}</strong>
            <span style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.45 }}>{nextStep.desc}</span>
          </div>
          <a
            href={nextStep.href}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '42px',
              padding: '0 16px',
              borderRadius: '8px',
              backgroundColor: '#003666',
              color: '#ffffff',
              fontSize: '0.84rem',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {nextStep.cta}
          </a>
        </div>
      </aside>
    </>
  );
}
