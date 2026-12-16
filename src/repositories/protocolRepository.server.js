/**
 * protocolRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-Side Isomorphic Protocol Repository for Next.js Server Components and API Routes.
 * Executes bounded queries directly via Firebase Admin SDK (`adminDb`).
 */

import { adminDb } from '@/lib/firebaseAdmin';

export const protocolRepositoryServer = {
  /**
   * Fetches clinical protocols associated with a product (bounded by Golden Rule #1)
   * and ranks them by clinical relevance.
   */
  async getAssociatedProtocolsForProduct(productId, productSlug, productName, { maxLimit = 100 } = {}) {
    if (!adminDb) return [];
    try {
      const safeLimit = Math.min(Math.max(Number(maxLimit) || 100, 1), 150);
      const snap = await adminDb
        .collection('protocols')
        .where('status', 'in', ['active', 'published'])
        .limit(safeLimit)
        .get()
        .catch(() => null);

      if (!snap || snap.empty) return [];

      const matched = [];
      const pIdLower = String(productId || '').toLowerCase().trim();
      const pSlugLower = String(productSlug || '').toLowerCase().trim();
      const pNameLower = String(productName || '').toLowerCase().trim();

      snap.forEach((doc) => {
        const data = doc.data();
        const rawPhases =
          Array.isArray(data.phases) && data.phases.length > 0
            ? data.phases
            : Array.isArray(data.phase_blueprints)
              ? data.phase_blueprints
              : [];

        const allItems = [
          ...(Array.isArray(data.bom) ? data.bom : []),
          ...(Array.isArray(data.items) ? data.items : []),
          ...(Array.isArray(data.products) ? data.products : []),
          ...(Array.isArray(data.peptides) ? data.peptides : []),
          ...(Array.isArray(data.compounds) ? data.compounds : []),
          ...rawPhases.flatMap((ph) => [
            ...(ph.compounds || []),
            ...(ph.drugs || []),
            ...(ph.drugs_used || []),
            ...(ph.items || []),
            ...(ph.products || []),
          ]),
        ];

        const hasItemMatch = allItems.some((it) => {
          const itId = String(it.productId || it.product_id || it.id || '').toLowerCase();
          const itSlug = String(it.slug || it.product_slug || '').toLowerCase();
          const itName = String(
            it.product_name || it.product_title || it.name || it.title || it.canonicalName || ''
          ).toLowerCase();
          return (
            (itId && (itId === pIdLower || itId.includes(pSlugLower) || pSlugLower.includes(itId))) ||
            (itSlug && (itSlug === pSlugLower || pSlugLower.includes(itSlug))) ||
            (itName && (itName.includes(pNameLower) || pNameLower.includes(itName)))
          );
        });

        const protoNameLower = String(data.name || data.title || '').toLowerCase();
        const protoDescLower = String(
          data.overview_summary ||
            data.summary ||
            data.description ||
            data.clinicalRationale ||
            data.metadata?.description ||
            ''
        ).toLowerCase();
        const protoSlugLower = String(data.protocol_slug || data.slug || '').toLowerCase();

        const hasTextMatch =
          (pSlugLower && (protoNameLower.includes(pSlugLower) || protoSlugLower.includes(pSlugLower) || protoDescLower.includes(pSlugLower))) ||
          (pNameLower && protoNameLower.includes(pNameLower));

        if (hasItemMatch || hasTextMatch) {
          let clinicalScore = 0;
          if (data.isFlagship || data.featured) clinicalScore += 60;
          if (protoNameLower.includes(pNameLower) || protoNameLower.includes(pSlugLower)) clinicalScore += 35;
          if (protoNameLower.startsWith(pNameLower)) clinicalScore += 25;
          if (
            protoNameLower.includes('titration') ||
            protoNameLower.includes('recomposition') ||
            protoNameLower.includes('metabolic')
          ) {
            clinicalScore += 20;
          }
          const phasesCount = rawPhases.length || 1;
          clinicalScore += phasesCount * 8;

          const calculatedDuration = rawPhases.reduce((acc, ph) => {
            const w = Number(ph.durationWeeks || ph.duration_weeks || ph.default_duration_weeks || ph.duration) || 0;
            return acc + w;
          }, 0);
          const durWeeks =
            calculatedDuration > 0
              ? calculatedDuration
              : Number(data.durationWeeks || data.duration_weeks) || parseInt(data.duration, 10) || 12;
          clinicalScore += Math.min(durWeeks, 30);

          let cleanDesc = (
            data.overview_summary ||
            data.summary ||
            data.description ||
            data.clinicalRationale ||
            ''
          ).trim();
          if (durWeeks > 8 && cleanDesc.includes('8-week')) {
            cleanDesc = cleanDesc.replace(/\b8-week\b/gi, `${durWeeks}-week`);
          }

          matched.push({
            id: doc.id,
            slug: data.slug || data.protocol_slug || doc.id,
            name: data.name || data.title || 'Clinical Pathway',
            category: data.category || data.goal || data.therapeutic_category || 'Clinical Protocol',
            duration: `${durWeeks} Weeks`,
            durationWeeks: durWeeks,
            phasesCount,
            description: cleanDesc,
            clinicalScore,
            phases: rawPhases,
            bom: Array.isArray(data.bom) ? data.bom : [],
            dosage_schedule: data.dosage_schedule || [],
            phasesSummary: rawPhases.slice(0, 4).map((ph, idx) => {
              const firstDrug = Array.isArray(ph.drugs) && ph.drugs.length > 0 ? ph.drugs[0] : null;
              const doseLogic = firstDrug?.dose_logic || {};
              let doseStr = ph.dose || ph.dosage || null;
              if (!doseStr && doseLogic.starting_weekly_dose) {
                doseStr = `${doseLogic.starting_weekly_dose} ${doseLogic.dose_unit || 'mg'}`;
              } else if (!doseStr && doseLogic.dose_per_administration) {
                doseStr = `${doseLogic.dose_per_administration} ${doseLogic.dose_unit || 'mcg'}`;
              }
              return {
                label: ph.phase_title || ph.phaseLabel || ph.name || `Phase ${idx + 1}`,
                dose: doseStr,
                unit: ph.unit || doseLogic.dose_unit || 'mg',
              };
            }),
          });
        }
      });

      matched.sort((a, b) => b.clinicalScore - a.clinicalScore);

      return matched.slice(0, 20).map((item, idx) => ({
        ...item,
        isPrimary: idx === 0,
      }));
    } catch (err) {
      console.warn('[protocolRepositoryServer.getAssociatedProtocolsForProduct] Error:', err);
      return [];
    }
  },
};
