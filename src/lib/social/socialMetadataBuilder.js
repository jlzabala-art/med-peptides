/**
 * Unified Social Media & OpenGraph Metadata Builder (SSOT)
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralizes Next.js App Router `generateMetadata` output across public routes
 * (/d/[code], /p/[slug], /proto/[slug], /blog/[slug], /c/[id], /collection/[slug],
 * /raw/[slug], /verify/[code]) so WhatsApp, Telegram, LinkedIn, X, and Google
 * always receive localized EN/ES metadata and WhatsApp-compatible PNG/JPEG images.
 */

import { resolveMetadataLang } from '../../utils/socialImageResolver.js';

export const ATLAS_PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

const DEFAULT_IMAGE_TOPIC_BY_TYPE = {
  article: 'peptides',
  product: 'peptides',
  protocol: 'compendium',
  verify: 'compendium',
  catalog: 'compendium',
  profile: 'doctors',
  website: 'peptides',
};

/**
 * Ensures any OpenGraph image URL is absolute HTTPS, raster PNG/JPEG (never SVG),
 * and replaces missing legacy `/images/og-*` paths with dynamic bilingual PNGs.
 */
export function resolveSafeSocialImageUrl({
  imageUrl = '',
  topic = 'peptides',
  lang = 'en',
  baseUrl = ATLAS_PUBLIC_BASE_URL,
} = {}) {
  const normalizedLang = String(lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const safeTopic = topic || 'peptides';
  const raw = String(imageUrl || '').trim();

  if (
    !raw ||
    raw.toLowerCase().includes('.svg') ||
    raw.includes('/images/og-') ||
    raw.endsWith('/og-catalog.png')
  ) {
    return `${baseUrl}/api/og?topic=${encodeURIComponent(safeTopic)}&lang=${normalizedLang}`;
  }

  return /^https?:\/\//i.test(raw)
    ? raw
    : `${baseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

/**
 * Builds normalized Next.js Metadata (`openGraph`, `twitter`, `alternates`, `robots`)
 * ready for WhatsApp, LinkedIn, Telegram, X, and Google.
 */
export function buildAtlasSocialMetadata({
  title,
  description,
  canonicalPath = '/',
  canonicalUrl = '',
  lang = 'en',
  type = 'article',
  siteName = '',
  imageUrl = '',
  imageTopic = '',
  imageAlt = '',
  imageWidth = 1200,
  imageHeight = 630,
  indexable = true,
  follow = true,
  section = '',
  alternateLanguages = true,
} = {}) {
  const normalizedLang = String(lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const isEs = normalizedLang === 'es';

  const resolvedUrl = canonicalUrl
    ? canonicalUrl
    : `${ATLAS_PUBLIC_BASE_URL}${canonicalPath.startsWith('/') ? '' : '/'}${canonicalPath}${
        isEs && !canonicalPath.includes('lang=') ? `${canonicalPath.includes('?') ? '&' : '?'}lang=es` : ''
      }`;

  const cleanBaseUrl = resolvedUrl.split('?')[0];
  const topic = imageTopic || DEFAULT_IMAGE_TOPIC_BY_TYPE[type] || 'peptides';
  const finalImageUrl = resolveSafeSocialImageUrl({
    imageUrl,
    topic,
    lang: normalizedLang,
  });

  const isPng =
    finalImageUrl.toLowerCase().endsWith('.png') ||
    finalImageUrl.includes('/api/og');
  const imageType = isPng ? 'image/png' : 'image/jpeg';

  const resolvedTitle = String(title || (isEs ? 'Atlas Health Services' : 'Atlas Health Services')).trim();
  const resolvedDesc = String(
    description ||
      (isEs
        ? 'Documentación clínica verificada, formulaciones y protocolos médicos.'
        : 'Verified clinical documentation, medical formulations, and therapeutic protocols.')
  )
    .trim()
    .slice(0, 220);

  const resolvedSiteName =
    siteName ||
    (isEs ? 'Atlas Health Services · Referencia Clínica' : 'Atlas Health Services · Clinical Reference');

  const metadata = {
    title: resolvedTitle,
    description: resolvedDesc,
    alternates: {
      canonical: resolvedUrl,
      ...(alternateLanguages
        ? {
            languages: {
              en: `${cleanBaseUrl}?lang=en`,
              es: `${cleanBaseUrl}?lang=es`,
            },
          }
        : {}),
    },
    openGraph: {
      title: resolvedTitle,
      description: resolvedDesc,
      url: resolvedUrl,
      siteName: resolvedSiteName,
      locale: isEs ? 'es_ES' : 'en_US',
      type: type === 'catalog' || type === 'website' ? 'website' : type === 'profile' ? 'profile' : 'article',
      images: [
        {
          url: finalImageUrl,
          secureUrl: finalImageUrl,
          width: imageWidth,
          height: imageHeight,
          type: imageType,
          alt: imageAlt || resolvedTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDesc,
      images: [finalImageUrl],
    },
    robots: { index: Boolean(indexable), follow: Boolean(follow) },
  };

  if (section) {
    metadata.other = { 'article:section': section };
  }

  return metadata;
}

export { resolveMetadataLang };
