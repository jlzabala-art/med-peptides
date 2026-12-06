import { buildBilingualMetadata, normalizeMetaLang } from '@/utils/metadataHelper';
import { dbAdmin } from '@/lib/firebaseAdmin';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

function formatSlugTitle(slug) {
  if (!slug) return '';
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

async function fetchBlogPostMeta(slug) {
  if (!slug || !dbAdmin) return null;
  try {
    const directSnap = await dbAdmin.collection('blogPosts').doc(slug).get();
    if (directSnap.exists) return directSnap.data();

    const querySnap = await dbAdmin
      .collection('blogPosts')
      .where('slug', '==', slug)
      .limit(1)
      .get();
    if (!querySnap.empty) return querySnap.docs[0].data();
  } catch (err) {
    console.warn('[blog/[slug]/layout] Metadata lookup failed:', err?.message);
  }
  return null;
}

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const slug = resolvedParams?.slug || '';
  const post = await fetchBlogPostMeta(slug);

  const fallbackTopic = formatSlugTitle(slug);
  const realTitle = post?.title ? `${post.title} | Atlas Health` : null;
  const realDesc = post?.excerpt || post?.summary || null;
  const heroImage = resolveAbsoluteImageUrl(post?.heroImageUrl || post?.imageUrl);

  return buildBilingualMetadata({
    lang,
    path: `/blog/${slug}`,
    type: 'article',
    siteName: 'Atlas Clinical Journal',
    ...(heroImage
      ? {
          images: [
            {
              url: heroImage,
              width: 1200,
              height: 630,
              alt: post?.imageAlt || post?.title || fallbackTopic || 'Atlas Clinical Journal',
            },
          ],
        }
      : {}),
    en: {
      title:
        realTitle ||
        (fallbackTopic
          ? `${fallbackTopic} — Clinical Research Brief | Atlas Health`
          : 'Clinical Research Brief | Atlas Health'),
      description:
        realDesc ||
        (fallbackTopic
          ? `Evidence-based clinical review on ${fallbackTopic}: pharmacology, safety profile, and institutional compounding standards.`
          : 'Evidence-based clinical research, peptide pharmacology, and regenerative medicine briefs.'),
    },
    es: {
      title:
        realTitle ||
        (fallbackTopic
          ? `${fallbackTopic} — Artículo de Investigación Clínica | Atlas Health`
          : 'Artículo de Investigación Clínica | Atlas Health'),
      description:
        realDesc ||
        (fallbackTopic
          ? `Revisión clínica basada en evidencia sobre ${fallbackTopic}: farmacología, perfil de seguridad y estándares de formulación magistral.`
          : 'Investigación clínica basada en evidencia, farmacología de péptidos y medicina regenerativa.'),
    },
  });
}

export default function BlogSlugLayout({ children }) {
  return children;
}
