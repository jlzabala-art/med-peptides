import React from 'react';
import { PricingVisibilityProvider } from '@/context/PricingVisibilityContext';
import { isBlogReferral } from '@/utils/blogReferral';
import { resolveMetadataLang } from '@/utils/socialImageResolver';
import { headers, cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { adminDb } from '../../../lib/firebaseAdmin';
import { serializeFirestoreData } from '../../../lib/serializeFirestore';
import { sanitizePublicProtocol } from '../../../repositories/publicDataSanitizer';
import { generateProtocolJsonLd, generateBreadcrumbJsonLd } from '../../../utils/seoStructuredData';
import PublicProtocolPage from './PublicProtocolPage';

export const revalidate = 3600; // ⚡ Multi-Tier ISR (1 hour Edge Cache)
export const dynamicParams = true;

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

// ⚡ Layer 1 In-Memory Server RAM Cache (Golden Rule #2)
const PUBLIC_PROTOCOL_RAM_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function invalidatePublicProtocolCache(slug) {
  if (!slug) {
    PUBLIC_PROTOCOL_RAM_CACHE.clear();
  } else {
    const s = decodeURIComponent(slug).toLowerCase().trim();
    for (const key of PUBLIC_PROTOCOL_RAM_CACHE.keys()) {
      if (key.startsWith(s)) PUBLIC_PROTOCOL_RAM_CACHE.delete(key);
    }
  }
}

const KNOWN_PROTOCOL_ALIASES = {
  // Weight & Incretin Metabolism
  'weight-management-structured-12w': 'wm_001',
  'structured-weight-management': 'wm_001',
  'glp-1-gip-receptor-dual-agonist-titration-protocol': 'wm_001',
  'personalized-metabolic-weight-loss-12w': 'wm_001',
  'metabolic-optimization-10w': 'met_001',
  'advanced-glp-1-gip-metabolic-recomposition': 'u0b4lq4Ol664bfv2BscE',
  'tirzepatide': 'u0b4lq4Ol664bfv2BscE',
  'tirzepatide-protocol': 'u0b4lq4Ol664bfv2BscE',
  'tirzepatide-standard-titration': 'u0b4lq4Ol664bfv2BscE',
  'tirzepatide-moderate-maintenance': 'wm_001',
  'tirzepatide-intensive-response': 'u0b4lq4Ol664bfv2BscE',
  'semaglutide': 'wm_001',
  'semaglutide-protocol': 'wm_001',
  'semaglutide-standard-titration': 'wm_001',
  'retatrutide': 'wm_001',
  'retatrutide-protocol': 'wm_001',
  // Cognitive & Neuro
  'cognitive-support-structured': 'cog_001',
  'cognitive-support-6w': 'cog_001',
  'focus-resilience-8w': 'cog_002',
  'lxv-neuro-restoration-12w': '3GocJWVon5tKgOASM3it',
  // Longevity & Bioenergetics
  'longevity-foundation-structured': 'lon_001',
  'longevity-foundation-12w': 'lon_001',
  'mitochondrial-energy-10w': 'energy_001',
  'mitochondrial-metabolic-support': 'energy_001',
  'nad-cellular-restoration-protocol': 'Ks2ThxuWoPmWzc3UW06R',
  'nad-cellular-restoration': 'Ks2ThxuWoPmWzc3UW06R',
  // Recovery & Tissue Repair
  'recovery-foundation-bpc-tb': 'rec_001',
  'injury-recovery-8w': 'rec_001',
  'bpc-157-tb-500-protocol': '1QR69jq0QQpu2NjCzpxg',
  // Hormonal & Endocrine Axis
  'hormonal-support-12w': 'horm_001',
  'kisspeptin-hpta-restart': 'horm_001',
  'gh-axis-support-12w': 'horm_002',
  'growth-hormone-optimization': 'horm_002',
  // Sleep & Circadian
  'sleep-restoration-8w': 'qmzQ9qVRiMGKwUS1x4LQ',
  'sleep-circadian-6w': 'LaK9aKR8CDhVLnBfxZYK',
  // Immune & Defense
  'immune-modulation-8w': 'immune_001',
  'immune-modulation-cellular': 'immune_001',
  'immune-defense-8w': 'immune_001',
  'thymosin-alpha-1-immune-resilience': '1k0p4FgSekpmUyAJhbsT',
};

async function getPublicProtocol(slug) {
  if (!adminDb || !slug) return null;
  const rawTarget = decodeURIComponent(slug).trim();
  const target = rawTarget.toLowerCase();

  // 1. Layer 1 Check: Instant RAM Cache (< 0.1ms)
  const cached = PUBLIC_PROTOCOL_RAM_CACHE.get(target);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let doc = null;

  // 0. Instant known alias resolution (O(1) doc ID lookup)
  if (KNOWN_PROTOCOL_ALIASES[target]) {
    const byAliasDoc = await adminDb.collection('protocols').doc(KNOWN_PROTOCOL_ALIASES[target]).get().catch(() => null);
    if (byAliasDoc?.exists) doc = byAliasDoc;
  }

  // 1. Try by exact raw doc ID (Firestore doc IDs are case-sensitive!)
  if (!doc) {
    const byExactId = await adminDb.collection('protocols').doc(rawTarget).get().catch(() => null);
    if (byExactId?.exists) doc = byExactId;
  }

  // 1b. Try by lowercased doc ID if different
  if (!doc && rawTarget !== target) {
    const byLowerId = await adminDb.collection('protocols').doc(target).get().catch(() => null);
    if (byLowerId?.exists) doc = byLowerId;
  }

  // 2. Try by slug field
  if (!doc) {
    const bySlug = await adminDb.collection('protocols').where('slug', '==', target).limit(1).get().catch(() => null);
    if (bySlug && !bySlug.empty) doc = bySlug.docs[0];
  }

  // 2b. Try by protocol_slug
  if (!doc) {
    const byProtoSlug = await adminDb.collection('protocols').where('protocol_slug', '==', target).limit(1).get().catch(() => null);
    if (byProtoSlug && !byProtoSlug.empty) doc = byProtoSlug.docs[0];
  }

  // 2c. Try by protocol_id
  if (!doc) {
    const byProtoId = await adminDb.collection('protocols').where('protocol_id', '==', target).limit(1).get().catch(() => null);
    if (byProtoId && !byProtoId.empty) doc = byProtoId.docs[0];
  }

  // 2d. Try by aliases array-contains
  if (!doc) {
    const byAlias = await adminDb.collection('protocols').where('aliases', 'array-contains', target).limit(1).get().catch(() => null);
    if (byAlias && !byAlias.empty) doc = byAlias.docs[0];
  }

  // 2e. Try by legacy_slug
  if (!doc) {
    const byLegacy = await adminDb.collection('protocols').where('legacy_slug', '==', target).limit(1).get().catch(() => null);
    if (byLegacy && !byLegacy.empty) doc = byLegacy.docs[0];
  }

  // 3. Fallback: Search all active/published protocols by slugified name, title, or stored aliases
  if (!doc) {
    const allActive = await adminDb.collection('protocols')
      .where('status', 'in', ['active', 'published'])
      .limit(100)
      .get()
      .catch(() => null);
    if (allActive && !allActive.empty) {
      for (const d of allActive.docs) {
        const data = d.data();
        const slugName = String(data.name || data.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        if (
          slugName === target ||
          data.legacy_slug === target ||
          (Array.isArray(data.aliases) && data.aliases.includes(target)) ||
          slugName.includes(target) ||
          target.includes(slugName)
        ) {
          doc = d;
          break;
        }
      }
    }
  }

  // 4. Try PROTOCOL_BLUEPRINTS fallback (for specialized clinical cosmeceutical & trichology protocols)
  if (!doc) {
    const { PROTOCOL_BLUEPRINTS } = await import('../../../data/protocolBlueprints');
    const blueprintKey = Object.keys(PROTOCOL_BLUEPRINTS).find(k => {
      const bp = PROTOCOL_BLUEPRINTS[k];
      return (
        k.toLowerCase() === target ||
        (bp.slug && bp.slug.toLowerCase() === target) ||
        (bp.id && bp.id.toLowerCase() === target)
      );
    });

    if (blueprintKey) {
      const bp = PROTOCOL_BLUEPRINTS[blueprintKey];
      const blueprintProtocol = {
        id: bp.id || bp.slug || blueprintKey,
        slug: bp.slug || blueprintKey,
        name: bp.name || bp.title,
        title: bp.title || bp.name,
        category: bp.category,
        therapeutic_category: bp.therapeutic_category,
        description: bp.summary?.goal || bp.title,
        summary: bp.summary?.goal,
        duration: bp.summary?.duration,
        durationWeeks: bp.clinical_metadata?.duration_weeks || 12,
        benefits: bp.summary?.benefits || [],
        phases: bp.phases || [],
        items: bp.items || [],
        monitoring: bp.monitoring || [],
        safetyFlags: bp.safetyFlags || [],
        expectedResults: bp.expectedResults || {},
        lifestyle: bp.lifestyle || {},
        safety: bp.safety || {},
        clinical_metadata: bp.clinical_metadata || {},
        status: 'published'
      };

      const result = sanitizePublicProtocol(blueprintProtocol);
      PUBLIC_PROTOCOL_RAM_CACHE.set(target, {
        data: result,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return result;
    }
  }

  if (!doc) return null;

  const serializedDoc = serializeFirestoreData(doc.data() || {});
  const raw = { id: doc.id, slug: serializedDoc.slug || serializedDoc.protocol_slug || doc.id, ...serializedDoc };
  if (raw.status === 'archived' || raw.status === 'hidden') return null;

  // 🛡️ Zero-Trust Sanitization
  const result = sanitizePublicProtocol(raw);

  // Populate Layer 1 RAM Cache
  PUBLIC_PROTOCOL_RAM_CACHE.set(target, {
    data: result,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return result;
}

/**
 * Fetch top-3 protocols sharing the same therapeutic goal,
 * ordered by clinical evidence grade (A > B > C).
 * Excludes the current protocol slug.
 */
const EVIDENCE_RANK = { A: 1, B: 2, C: 3, D: 4 };

async function getSimilarProtocols(goal, excludeSlug) {
  if (!adminDb || !goal) return [];
  try {
    // Try primary_goal first, fallback to goal field
    let snapshot = await adminDb.collection('protocols')
      .where('primary_goal', '==', goal)
      .where('status', 'in', ['active', 'published'])
      .limit(20)
      .get()
      .catch(() => null);

    if (!snapshot || snapshot.empty) {
      snapshot = await adminDb.collection('protocols')
        .where('goal', '==', goal)
        .where('status', 'in', ['active', 'published'])
        .limit(20)
        .get()
        .catch(() => null);
    }

    if (!snapshot || snapshot.empty) {
      // Broader fallback: fetch active protocols and filter by category/goal fields
      snapshot = await adminDb.collection('protocols')
        .where('status', 'in', ['active', 'published'])
        .limit(50)
        .get()
        .catch(() => null);
    }

    if (!snapshot || snapshot.empty) return [];

    const goalNorm = String(goal).toLowerCase().trim();
    const excludeNorm = String(excludeSlug || '').toLowerCase().trim();
    const isColwayCurrent = excludeNorm.includes('colway');

    const similar = [];
    for (const doc of snapshot.docs) {
      const d = doc.data();
      const docSlug = (d.slug || d.protocol_slug || doc.id || '').toLowerCase();
      if (docSlug === excludeNorm) continue;

      // If viewing a Colway protocol, strictly recommend other Colway or non-injectable dermatological protocols
      const isDocColway = docSlug.includes('colway') || String(d.name || d.title || '').toLowerCase().includes('colway');
      if (isColwayCurrent && !isDocColway) continue;

      // Match by any goal-related field
      const docGoal = String(d.primary_goal || d.goal || d.category || d.therapeutic_category || '').toLowerCase();
      if (!isColwayCurrent && !docGoal.includes(goalNorm) && !goalNorm.includes(docGoal)) continue;

      // Extract evidence grade from metadata or root
      const grade = String(
        d.metadata?.evidence_grade || d.evidence_grade || 'D'
      ).trim().charAt(0).toUpperCase();

      similar.push({
        id: doc.id,
        slug: d.slug || d.protocol_slug || doc.id,
        name: d.name || d.title || d.protocol_title || 'Clinical Protocol',
        title: d.name || d.title || d.protocol_title || 'Clinical Protocol',
        durationWeeks: d.durationWeeks || d.duration_weeks || null,
        duration: d.duration || null,
        evidence_grade: grade,
        compoundCount: Array.isArray(d.items) ? d.items.length : (d.compoundCount || null),
      });
    }

    // Sort: A > B > C > D, then by name
    similar.sort((a, b) => {
      const ra = EVIDENCE_RANK[a.evidence_grade] || 99;
      const rb = EVIDENCE_RANK[b.evidence_grade] || 99;
      if (ra !== rb) return ra - rb;
      return (a.name || '').localeCompare(b.name || '');
    });

    return similar.slice(0, 3);
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const [headersList, cookieStore] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
  ]);
  const lang = resolveMetadataLang({
    searchParams: resolvedSearch,
    cookieLang: cookieStore?.get?.('atlas_lang')?.value || '',
    acceptLanguage: headersList?.get?.('accept-language') || '',
  });
  const isEs = lang === 'es';
  const slug = resolvedParams?.slug;
  const protocol = await getPublicProtocol(slug);

  if (!protocol) {
    return {
      title: isEs ? 'Protocolo Clínico No Encontrado | Atlas App' : 'Clinical Protocol Not Found | Atlas App',
      description: isEs ? 'El protocolo clínico solicitado no existe o no está disponible.' : 'The requested clinical protocol does not exist or is unavailable.',
    };
  }

  const name = protocol.name || (isEs ? 'Protocolo Clínico' : 'Clinical Protocol');
  const category = protocol.categoryId || (isEs ? 'Protocolo Clínico' : 'Clinical Protocol');
  const desc = (
    (isEs ? (protocol.es?.overview_summary || protocol.es?.description) : null) ||
    protocol.overview_summary ||
    protocol.description ||
    protocol.clinical_rationale ||
    (isEs ? 'Guía clínica detallada de protocolo, dosificación y administración.' : 'Detailed clinical protocol schedule and administration guidance.')
  ).substring(0, 160);

  // Dynamic PNG OpenGraph preview card (WhatsApp/Telegram compatible)
  const ogImageUrl = `${BASE_URL}/api/og-card?type=protocol&lang=${lang}&title=${encodeURIComponent(name)}&badge=${encodeURIComponent(category)}&subtitle=${encodeURIComponent(`${protocol.duration_weeks || 8} ${isEs ? 'Semanas · Guía de Protocolo Clínico' : 'Weeks · Clinical Protocol Guide'}`)}`;
  const pageTitle = isEs ? `${name} — Guía de Protocolo | Atlas App` : `${name} — Protocol Guide | Atlas App`;
  const canonicalUrl = `${BASE_URL}/proto/${slug}${isEs ? '?lang=es' : ''}`;

  return {
    title: pageTitle,
    description: desc,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${BASE_URL}/proto/${slug}?lang=en`,
        es: `${BASE_URL}/proto/${slug}?lang=es`,
      },
    },
    openGraph: {
      title: pageTitle,
      description: desc,
      url: canonicalUrl,
      siteName: isEs ? 'Atlas Health Clínica' : 'Atlas Health Clinical',
      locale: isEs ? 'es_ES' : 'en_US',
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: isEs ? `${name} Guía de Protocolo Clínico` : `${name} Clinical Protocol Guide`,
        }
      ],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: isEs ? `${name} — Guía de Protocolo` : `${name} — Protocol Guide`,
      description: desc,
      images: [ogImageUrl],
    },
    robots: { index: true, follow: true },
  };
}

async function PublicProtocolRouteInner({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
  const protocol = await getPublicProtocol(slug);

  if (!protocol) {
    notFound();
  }

  // Fetch similar protocols by the same therapeutic goal
  const protocolGoal = (protocol.goals && protocol.goals[0]) || protocol.categoryId || null;
  const similarProtocols = protocolGoal ? await getSimilarProtocols(protocolGoal, slug) : [];

  const jsonLd = generateProtocolJsonLd(protocol, BASE_URL);
  const protocolTitle = protocol.name || slug;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Protocols', url: '/protocols' },
    { name: protocolTitle, url: `/proto/${slug}` }
  ], BASE_URL);

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}
      <PublicProtocolPage protocol={protocol} slug={slug} baseUrl={BASE_URL} similarProtocols={similarProtocols} />
    </>
  );
}

// Blog referrals (?from=blog) never display prices or order controls
export default async function PublicProtocolRoute(props) {
  const resolvedSearch = await props.searchParams;
  const content = await PublicProtocolRouteInner(props);
  return (
    <PricingVisibilityProvider hidden={isBlogReferral(resolvedSearch)}>
      {content}
    </PricingVisibilityProvider>
  );
}
