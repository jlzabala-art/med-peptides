import React from 'react';
import { adminDb } from '../../lib/firebaseAdmin';
import { serializeFirestoreData } from '../../lib/serializeFirestore';
import { sanitizePublicProtocol } from '../../repositories/publicDataSanitizer';
import { enrichProtocolForCatalog } from '../../utils/protocolCatalogTaxonomy';
import PublicProtocolsCatalogView from '../../components/protocol/PublicProtocolsCatalogView';

export const revalidate = 3600; // ⚡ Multi-Tier ISR (1 hour Edge Cache)

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

export const metadata = {
  title: 'Clinical Protocol Directory & Peptide Treatment Pathways',
  description: 'Atlas public clinical registry of evidence-based therapeutic protocols: GLP-1/GIP metabolism, cellular longevity, musculoskeletal recovery, neuroplasticity, and precision endocrinology.',
  alternates: {
    canonical: `${BASE_URL}/proto`,
  },
  openGraph: {
    title: 'Clinical Protocol Directory • Evidence-Based Pathways | Atlas Health',
    description: 'Evidence-based clinical protocol guidelines, dosing titration schedules, and synergistic biomarker pathways for certified medical practitioners.',
    url: `${BASE_URL}/proto`,
    siteName: 'Atlas Clinical Directory',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${BASE_URL}/og-catalog.png`,
        width: 1200,
        height: 630,
        alt: 'Atlas Clinical Protocol Directory',
        type: 'image/png'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Clinical Protocol Directory • Evidence-Based Pathways | Atlas Health',
    description: 'Evidence-based clinical protocols with dosing titration schedules and active formulation metrics.',
    images: [`${BASE_URL}/og-catalog.png`]
  },
};

/**
 * Fetches all authorized active/published clinical protocols from Firestore Single Source of Truth
 */
async function getAllProtocols() {
  if (!adminDb) return [];
  try {
    const snap = await adminDb.collection('protocols')
      .where('status', 'in', ['active', 'published'])
      .limit(100)
      .get();

    let docs = snap.docs;
    // Fallback for legacy protocols without an explicit status field, excluding drafts and archived
    if (!docs || docs.length === 0) {
      const allSnap = await adminDb.collection('protocols').limit(100).get();
      docs = (allSnap.docs || []).filter(d => {
        const s = d.data()?.status;
        return s === 'active' || s === 'published' || !s;
      });
    }

    const protocols = docs
      .map(d => {
        const data = serializeFirestoreData(d.data() || {});
        const sanitized = sanitizePublicProtocol(data);
        return enrichProtocolForCatalog({
          ...sanitized,
          id: d.id,
          name: sanitized.name || data.name || data.title || data.protocol_name,
          slug: sanitized.slug || data.slug || data.protocol_slug || d.id,
          duration: sanitized.duration || data.duration || `${data.durationWeeks || data.duration_weeks || 8} Weeks`,
          durationWeeks: sanitized.durationWeeks || data.durationWeeks || data.duration_weeks || 8,
          phases: sanitized.phases || data.phases || [],
          bom: sanitized.bom || data.bom || [],
          goals: sanitized.goals || data.goals || [data.goal || data.category || 'Healthy Aging'],
          overview_summary: sanitized.overview_summary || data.overview_summary || data.description || '',
          is_reference_standard: Boolean(sanitized.is_reference_standard ?? data.is_reference_standard),
          reference_order: sanitized.reference_order ?? data.reference_order ?? 99,
          reference_label_es: sanitized.reference_label_es || data.reference_label_es || 'Protocolo de Referencia Clínica',
          reference_label_en: sanitized.reference_label_en || data.reference_label_en || 'Primary Clinical Reference Standard',
          reference_standard_tier: sanitized.reference_standard_tier || data.reference_standard_tier || 'gold',
        });
      })
      .filter(Boolean);

    return protocols;
  } catch (err) {
    console.error('Error in getAllProtocols Server Component:', err);
    return [];
  }
}

export default async function PublicProtocolsPage() {
  const protocols = await getAllProtocols();

  // Structured Clinical Schema (Schema.org MedicalWebPage)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalWebPage',
    name: 'Directorio de Protocolos Clínicos de Péptidos',
    description: 'Catálogo de protocolos terapéuticos basados en evidencia para regeneración tisular, metabolismo, longevidad y cognición.',
    url: `${BASE_URL}/proto`,
    provider: {
      '@type': 'Organization',
      name: 'Atlas Health Technologies',
      url: BASE_URL,
    },
    about: protocols.slice(0, 15).map(p => ({
      '@type': 'MedicalTherapy',
      name: p.name,
      description: p.overview_summary || `Protocolo terapéutico de ${p.durationWeeks} semanas.`,
      url: `${BASE_URL}/proto/${p.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicProtocolsCatalogView initialProtocols={protocols} />
    </>
  );
}
