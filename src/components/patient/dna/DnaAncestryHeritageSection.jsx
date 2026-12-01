'use client';

import React from 'react';
import {
  Globe,
  Sparkles,
  Clock,
  Compass,
  ArrowRight,
  Layers,
  HeartPulse,
  Dna,
} from 'lucide-react';
import { getLocalizedField, tDna } from '@/utils/genomics/dnaPortalI18n';

/**
 * Chapter 2: Ancestral Nutrigenomics & Evolutionary Metabolic Heritage
 * 100% data-driven from clinicalProfile.ancestralMetabolicProfile (zero hardcoded patient data)
 * with native EN / ES / AR + RTL logical layout support.
 */
export default function DnaAncestryHeritageSection({
  clinicalProfile,
  language = 'en',
  arData = null,
}) {
  if (!clinicalProfile) return null;

  const isEs = language === 'es';
  const isAr = language === 'ar';

  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const dairy = ancestry.dairyAdaptation || {};
  const carbs = ancestry.carbohydrateAdaptation || {};
  const spices = ancestry.spiceMatrix || {};
  const mito = ancestry.mitochondrialProfile || {};

  // Dynamic Biomarker Card 1: Autosomal Origins
  const primaryOriginHeadline = [
    ancestry.primaryPercent != null ? `${ancestry.primaryPercent}%` : null,
    ancestry.primaryRegion || (isAr ? 'الملف الجغرافي الحيوي' : isEs ? 'Perfil Biogeográfico Ancestral' : 'Ancestral Regional Profile'),
  ]
    .filter(Boolean)
    .join(' ');

  const breakdownList = Array.isArray(ancestry.regionalBreakdown) && ancestry.regionalBreakdown.length > 0
    ? ancestry.regionalBreakdown
    : Array.isArray(ancestry.ethnicBreakdown)
      ? ancestry.ethnicBreakdown.map((e) => ({ region: e.group, percent: e.percent }))
      : [];

  const breakdownSummary =
    breakdownList.length > 0
      ? breakdownList
          .slice(0, 3)
          .map((item) => {
            const pct = item.percent ?? item.percentage ?? '';
            const lbl = item.region || item.country || item.group || '';
            return `${pct}% ${lbl}`.trim();
          })
          .join(' · ')
      : isAr
        ? arData?.clinicalSynthesisAr || ancestry.clinicalSynthesisEn
        : getLocalizedField(ancestry, 'clinicalSynthesis', language);

  // Dynamic Biomarker Card 2: Maternal / Paternal Lineages
  const haplogroupHeadline = ancestry.maternalHaplogroup
    ? `${isAr ? 'المجموعة الفردانية' : 'Haplogroup'} ${ancestry.maternalHaplogroup}`
    : isAr
      ? 'تحليل السلالة الأمومية'
      : isEs
        ? 'Linaje Mitocondrial Materno'
        : 'Maternal Mitochondrial Lineage';

  const lineageSubtitle = [
    ancestry.paternalHaplogroup ? `Y-DNA: ${ancestry.paternalHaplogroup}` : null,
    mito.rootLineage || null,
  ]
    .filter(Boolean)
    .join(' · ');

  // Dynamic Biomarker Card 3: Archaeological Roots & Archaic Fraction
  const topArch = ancestry.archaeologicalAffinities?.[0] || null;
  const archHeadline = topArch
    ? `${topArch.culture} (${Number(topArch.percent ?? topArch.affinityPercent ?? 0).toFixed(1)}%)`
    : ancestry.neanderthalRule?.status ||
      (isAr ? 'جذور أثرية وزراعية متكيفة' : isEs ? 'Raíces Agrarias Arqueológicas' : 'Holocene Regional Roots');

  const archOtherEras = (ancestry.archaeologicalAffinities || [])
    .slice(1, 3)
    .map((a) => `${(a.era || a.period || '').split(' (')[0]}: ${a.culture}`)
    .filter(Boolean)
    .join(' · ');

  const neanderthalLabel =
    ancestry.neanderthalPercent != null
      ? `${ancestry.neanderthalPercent}% Neanderthal`
      : null;

  const archSubtitle = [archOtherEras, neanderthalLabel]
    .filter(Boolean)
    .join(' · ') || (isAr ? 'تكيف زراعي وغذائي تاريخي' : 'Ancestral dietary & ecological adaptation');

  const synthesisText = isAr
    ? arData?.clinicalSynthesisAr || ancestry.clinicalSynthesisEn
    : getLocalizedField(ancestry, 'clinicalSynthesis', language);

  const dairyContext = isAr
    ? arData?.dairyEvolutionContextAr || arData?.dairyStatusAr || dairy.evolutionaryContextEn
    : getLocalizedField(dairy, 'evolutionaryContext', language);

  const dairyProtocol = isAr && Array.isArray(arData?.dairyProtocolAr) && arData.dairyProtocolAr.length > 0
    ? arData.dairyProtocolAr
    : isEs && Array.isArray(dairy.dietaryProtocolEs)
      ? dairy.dietaryProtocolEs
      : dairy.dietaryProtocolEn || [];

  const carbContext = isAr
    ? arData?.carbEvolutionContextAr || arData?.carbStatusAr || carbs.evolutionaryContextEn
    : getLocalizedField(carbs, 'evolutionaryContext', language);

  const carbProtocol = isAr && Array.isArray(arData?.carbProtocolAr) && arData.carbProtocolAr.length > 0
    ? arData.carbProtocolAr
    : isEs && Array.isArray(carbs.dietaryProtocolEs)
      ? carbs.dietaryProtocolEs
      : carbs.dietaryProtocolEn || [];

  const mitoRelevance = isAr
    ? arData?.mitoRelevanceAr || mito.clinicalRelevanceEn
    : getLocalizedField(mito, 'clinicalRelevance', language);

  const isDairyPersistent = Boolean(dairy.status && dairy.status.includes('Persistence'));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* ── Top Executive Banner ── */}
      <div
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#1a73e8',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {tDna(language, 'ancestryKicker', 'CHAPTER 2 · ANCESTRAL NUTRIGENOMICS & METABOLIC HERITAGE')}
              </span>
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 600,
                  color: '#137333',
                  backgroundColor: '#e6f4ea',
                  border: '1px solid #ceead6',
                  padding: '1px 6px',
                  borderRadius: '4px',
                }}
              >
                {isAr ? 'تسلسل الأصول والحيوية الجينية' : isEs ? 'Secuenciación Bio-Histórica' : 'Bio-Historical Sequencing'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '3px 0 0 0' }}>
              {tDna(language, 'ancestryTitle', 'Your Evolutionary Metabolic Blueprint')}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {(ancestry.maternalHaplogroup || ancestry.primaryRegion) && (
              <span
                className="dna-bidi-ltr"
                style={{
                  fontSize: '0.72rem',
                  color: '#1a73e8',
                  backgroundColor: '#e8f0fe',
                  padding: '4px 10px',
                  borderRadius: '4px',
                  border: '1px solid #d2e3fc',
                  fontWeight: 600,
                }}
              >
                {ancestry.maternalHaplogroup ? (
                  <>
                    mtDNA: <strong>{ancestry.maternalHaplogroup}</strong>
                    {ancestry.paternalHaplogroup ? (
                      <>
                        {' '}· Y-DNA: <strong>{ancestry.paternalHaplogroup}</strong>
                      </>
                    ) : null}
                    {ancestry.primaryRegion ? ` · ${ancestry.primaryRegion}` : ''}
                  </>
                ) : (
                  ancestry.primaryRegion
                )}
              </span>
            )}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.84rem', color: '#3c4043', lineHeight: 1.65 }}>
          {synthesisText}
        </p>
      </div>

      {/* ── 3 Key Ancestral Biomarkers Cards (Symmetric GCP 3-col Grid) ── */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-odd-grid--3">
          {/* Card 1: Geographic Origins */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderInlineStart: '4px solid #1a73e8',
              borderRadius: '6px',
              padding: '14px',
              boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Globe size={15} style={{ color: '#1a73e8', flexShrink: 0 }} />
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
                {isAr ? 'الأصول الجغرافية الجينية' : isEs ? 'Orígenes Autosómicos' : 'Autosomal Origins'}
              </span>
            </div>
            <div style={{ fontSize: '1.10rem', fontWeight: 600, color: '#202124', fontVariantNumeric: 'tabular-nums' }}>
              {primaryOriginHeadline}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.45 }}>
              {breakdownSummary}
            </div>
          </div>

          {/* Card 2: Maternal Mitochondrial Lineage */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderInlineStart: '4px solid #1e8e3e',
              borderRadius: '6px',
              padding: '14px',
              boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Compass size={15} style={{ color: '#137333', flexShrink: 0 }} />
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#137333', textTransform: 'uppercase' }}>
                {isAr ? 'السلالة الأمومية (mtDNA)' : isEs ? 'Linaje Materno (mtDNA)' : 'Maternal Lineage (mtDNA)'}
              </span>
            </div>
            <div className="dna-bidi-ltr" style={{ fontSize: '1.10rem', fontWeight: 600, color: '#202124' }}>
              {haplogroupHeadline}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.45 }}>
              {lineageSubtitle || mitoRelevance}
            </div>
          </div>

          {/* Card 3: Deep Archaeological Heritage */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderInlineStart: '4px solid #f29900',
              borderRadius: '6px',
              padding: '14px',
              boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Layers size={15} style={{ color: '#b06000', flexShrink: 0 }} />
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#b06000', textTransform: 'uppercase' }}>
                {isAr ? 'الجذور الأثرية والتاريخية' : isEs ? 'Raíces Arqueológicas' : 'Archaeological Heritage'}
              </span>
            </div>
            <div style={{ fontSize: '1.10rem', fontWeight: 600, color: '#202124', fontVariantNumeric: 'tabular-nums' }}>
              {archHeadline}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.45 }}>
              {archSubtitle}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2 Main Pillars: Dairy Evolution & Carbohydrate Heritage ── */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-even-grid--2">
          {/* Dairy Evolution Pillar */}
          <div
            className="dna-section-card"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              padding: '18px',
              boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: isDairyPersistent ? '#137333' : '#c5221f', textTransform: 'uppercase' }}>
                {isAr ? 'الركيزة أ · تطور استهلاك الألبان' : 'PILLAR A · '}
                {!isAr && (dairy.status || 'DAIRY ADAPTATION')}
              </span>
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 600,
                  color: isDairyPersistent ? '#137333' : '#c5221f',
                  backgroundColor: isDairyPersistent ? '#e6f4ea' : '#fce8e6',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  border: `1px solid ${isDairyPersistent ? '#ceead6' : '#fad2cf'}`,
                }}
              >
                {isDairyPersistent
                  ? isAr ? 'هضم طبيعي للاكتوز' : isEs ? 'Persistencia de Lactasa' : 'Lactase Persistent'
                  : isAr ? 'يفضل ألبان الماعز/الغنم A2' : isEs ? 'A2 / Fermentados Preferidos' : 'Fermented A2 Preferred'}
              </span>
            </div>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? isDairyPersistent
                  ? 'التكيف الجيني مع منتجات الألبان'
                  : 'لماذا قد تسبب ألبان البقر التجارية التهاباً هضمياً'
                : isEs
                  ? 'Evolución y Tolerancia a Lácteos'
                  : isDairyPersistent
                    ? 'Pastoral Dairy Adaptation'
                    : 'Why Commercial Cow Dairy is an Evolutionary Mismatch'}
            </h4>
            <p style={{ margin: '0 0 10px 0', fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.55 }}>
              {dairyContext}
            </p>
            <div style={{ backgroundColor: '#f8f9fa', padding: '10px 12px', borderRadius: '4px', border: '1px solid #dadce0', marginBottom: '10px' }}>
              <div style={{ fontSize: '0.70rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
                {isAr ? 'البدائل العملية الموصى بها:' : isEs ? 'Sustituciones Prácticas:' : 'Actionable Evolutionary Swaps:'}
              </div>
              <ul style={{ margin: 0, paddingInlineStart: '18px', fontSize: '0.75rem', color: '#3c4043', lineHeight: 1.55 }}>
                {dairyProtocol.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Grain Evolution & Satiety Pillar */}
          <div
            className="dna-section-card"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              padding: '18px',
              boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
                {isAr ? 'الركيزة ب · استقلاب الحبوب والكربوهيدرات' : 'PILLAR B · '}
                {!isAr && (carbs.status || 'CARBOHYDRATE ADAPTATION')}
              </span>
              {ancestry.primaryRegion && (
                <span style={{ fontSize: '0.64rem', fontWeight: 600, color: '#1a73e8', backgroundColor: '#e8f0fe', padding: '1px 6px', borderRadius: '4px', border: '1px solid #d2e3fc' }}>
                  {ancestry.primaryRegion}
                </span>
              )}
            </div>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? 'الحبوب والبقوليات التقليدية مقابل الدقيق الأبيض المكرر'
                : isEs
                  ? 'Carbohidratos Ancestrales vs. Harinas Refinadas'
                  : 'Ancient Fiber-Rich Staples vs. Refined White Flours'}
            </h4>
            <p style={{ margin: '0 0 10px 0', fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.55 }}>
              {carbContext}
            </p>
            <div style={{ backgroundColor: '#f8f9fa', padding: '10px 12px', borderRadius: '4px', border: '1px solid #dadce0', marginBottom: '10px' }}>
              <div style={{ fontSize: '0.70rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
                {isAr ? 'القواعد العملية للتحكم بالسكر:' : isEs ? 'Reglas Glucémicas Prácticas:' : 'Actionable Glycemic Rules:'}
              </div>
              <ul style={{ margin: 0, paddingInlineStart: '18px', fontSize: '0.75rem', color: '#3c4043', lineHeight: 1.55 }}>
                {carbProtocol.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ── Botanical Spice Matrix ── */}
      {Array.isArray(spices.keyAllies) && spices.keyAllies.length > 0 && (
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Sparkles size={16} style={{ color: '#1a73e8', flexShrink: 0 }} />
            <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? 'درع الأعشاب والتوابل الحيوية الداعم للأيض'
                : getLocalizedField(spices, 'title', language) || 'Ancestral Pharmacological Spice & Polyphenol Shield'}
            </h4>
          </div>

          <div className="gcp-odd-grid-scope">
            <div className={spices.keyAllies.length === 5 ? 'gcp-odd-grid--5' : 'gcp-odd-grid--3'}>
              {spices.keyAllies.map((ally, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #dadce0',
                    borderRadius: '6px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#1a73e8' }}>
                    {ally.spice}
                  </div>
                  <div className="dna-bidi-ltr" style={{ fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase' }}>
                    Target: {ally.target}
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45 }}>
                    {getLocalizedField(ally, 'clinicalAction', language) || ally.clinicalActionEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Maternal Haplogroup & Mitochondrial Longevity ── */}
      {mito.haplogroup && (
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Dna size={16} style={{ color: '#1a73e8', flexShrink: 0 }} />
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#202124' }}>
                {isAr
                  ? `السلالة الأمومية وطول العمر الخلوي (${mito.haplogroup})`
                  : isEs
                    ? `Haplogrupo Materno y Longevidad Mitocondrial (${mito.haplogroup})`
                    : `Maternal Haplogroup & Mitochondrial Longevity (${mito.haplogroup})`}
              </h4>
            </div>
            {mito.rootLineage && (
              <span className="dna-bidi-ltr" style={{ fontSize: '0.70rem', color: '#5f6368', fontWeight: 500 }}>
                {mito.rootLineage}
              </span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '0.80rem', color: '#3c4043', lineHeight: 1.6 }}>
            {mitoRelevance}
          </p>
        </div>
      )}

      {/* ── Historical Archaeological Affinities Timeline ── */}
      {Array.isArray(ancestry.archaeologicalAffinities) && ancestry.archaeologicalAffinities.length > 0 && (
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Clock size={16} style={{ color: '#1a73e8', flexShrink: 0 }} />
            <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? 'التشابه التاريخي والأثري عبر العصور'
                : isEs
                  ? 'Afinidades Arqueológicas Históricas'
                  : 'Historical Archaeological Affinities (Paleolithic → Classical Antiquity)'}
            </h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ancestry.archaeologicalAffinities.map((era, idx) => {
              const pct = Number(era.percent ?? era.affinityPercent ?? 0);
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 600, color: '#202124', gap: '8px' }}>
                    <span>
                      {era.era || era.period} · <span style={{ color: '#1a73e8' }}>{era.culture}</span>
                    </span>
                    <span className="dna-bidi-ltr" style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: '#e8eaed', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', backgroundColor: '#1a73e8' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Genotype -> Precision Nutrition & Protocol Synergy ── */}
      {Array.isArray(ancestry.peptideSynergyMatches) && ancestry.peptideSynergyMatches.length > 0 && (
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <HeartPulse size={16} style={{ color: '#1a73e8', flexShrink: 0 }} />
            <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? 'التآزر الحيوي مع البروتوكولات الداعمة لصحتك'
                : isEs
                  ? 'Sinergia de Genotipo y Nutrición de Precisión'
                  : 'Genotype → Personalized Nutrition & Wellness Synergy'}
            </h4>
          </div>
          <div className="gcp-odd-grid-scope">
            <div className="gcp-odd-grid--3">
              {ancestry.peptideSynergyMatches.map((m, idx) => (
                <a
                  key={idx}
                  href={`/p/${encodeURIComponent(m.slug)}?view=patient`}
                  style={{
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #dadce0',
                    borderRadius: '6px',
                    padding: '12px',
                    textDecoration: 'none',
                    color: '#202124',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1a73e8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span>{m.name}</span>
                    <ArrowRight size={13} className="dna-rtl-flip" style={{ flexShrink: 0 }} />
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#3c4043', lineHeight: 1.4 }}>{m.rationale}</div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
