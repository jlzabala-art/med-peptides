"use client";

import React, { useState } from 'react';
import {
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import { getPeptideReferenceDossier } from '@/data/peptideReferenceDossiers';
import { getCuratedClinicalEvidence } from '@/data/peptideClinicalEvidence';
import { resolvePeptideMonographProfile } from '@/lib/products/peptideMonographAdapter';

function getDatabaseSourceLabel(type = '', isEs = false) {
  const normalized = String(type || '').toLowerCase();
  if (normalized === 'fda') return isEs ? 'Ficha FDA / DailyMed' : 'FDA / DailyMed';
  if (normalized === 'ema') return isEs ? 'Evaluación EMA' : 'EMA EPAR';
  if (normalized === 'pubchem') return 'NCBI PubChem';
  if (normalized === 'clinicaltrials') return 'ClinicalTrials.gov';
  return 'NCBI PubMed';
}

export default function ReferencesTab({ product = {}, slug = '', lang = 'en' }) {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const [activeRefCategory, setActiveRefCategory] = useState('regulatory'); // 'regulatory' | 'pharmacology' | 'literature' | 'safety'

  const monographProfile = resolvePeptideMonographProfile(product, slug, lang);
  const resolvedSlug = slug || product?.slug || product?.canonicalName || product?.name || '';
  const activeData = getPeptideReferenceDossier({ ...product, slug: resolvedSlug });
  const isBlendProduct = Boolean(activeData?.isBlend);

  const officialLinks = Array.isArray(activeData?.regulatory?.officialLinks)
    ? activeData.regulatory.officialLinks
    : [];
  const blendOfficialLinks = officialLinks.filter((lk) => lk?.scope === 'blend');
  const componentOfficialLinks = officialLinks.filter((lk) => lk?.scope !== 'blend');

  const rawLiteratureList = (activeData.literature && activeData.literature.length > 0)
    ? activeData.literature
    : (getCuratedClinicalEvidence(product?.canonicalName || product?.name || resolvedSlug) || []).map((s, idx) => ({
        id: `curated-${idx}`,
        pmid: s.pmid,
        title: s.title,
        authors: s.authors,
        journal: s.journal,
        year: s.pubdate,
        summary: s.clinicalSummary || s.summary,
      }));

  // Ensure blend citations strictly precede constituent component studies
  const blendLiterature = rawLiteratureList.filter((item) => item?.scope === 'blend');
  const componentLiterature = rawLiteratureList.filter((item) => item?.scope !== 'blend');
  const literatureList = [...blendLiterature, ...componentLiterature];

  const topPubmedSearchUrl = (isBlendProduct && blendOfficialLinks.find((lk) => lk.type === 'pubmed')?.url)
    || `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(activeData.canonicalName || product?.canonicalName || product?.name || resolvedSlug)}`;

  const renderDatabaseLinkCard = (link, idx, isBlendCard = false) => {
    const localizedSummary = (isEs ? (link.summaryEs || link.summary) : link.summary)
      || (isEs
        ? `Consulta directa de referencia clínica y técnica para ${link.componentLabel || activeData.canonicalName}.`
        : `Official technical and clinical reference record for ${link.componentLabel || activeData.canonicalName}.`);

    return (
      <article
        key={`${link.url}-${idx}`}
        className={`pds-ref-link-card ${isBlendCard ? 'is-blend' : ''}`}
      >
        <div className="pds-ref-link-top">
          <span className={`pds-ref-scope-badge ${isBlendCard ? 'is-blend' : 'is-component'}`}>
            {isBlendCard
              ? (isEs ? 'Referencia del Blend' : 'Blend Co-Formulation')
              : (link.componentLabel || (isEs ? 'Referencia del Activo' : 'Active Reference'))}
          </span>
          <span className="pds-ref-source-type">
            {getDatabaseSourceLabel(link.type, isEs)}
          </span>
        </div>

        <h4 className="pds-ref-link-title">{link.label}</h4>

        <p className="pds-ref-link-summary">{localizedSummary}</p>

        <div className="pds-ref-link-footer">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="pds-ref-link-cta"
          >
            <span>{isEs ? 'Ir a la referencia oficial' : 'Open Reference'}</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </article>
    );
  };

  const renderStudyCard = (study) => {
    const isBlendStudy = study?.scope === 'blend';
    const localizedSummary = (isEs ? (study.summaryEs || study.summary) : study.summary)
      || (isEs
        ? `Publicación indexada sobre la farmacología y resultados clínicos de ${study.componentLabel || activeData.canonicalName}.`
        : `Peer-reviewed publication evaluating clinical pharmacology and outcomes for ${study.componentLabel || activeData.canonicalName}.`);
    const primaryHref = study.customUrl
      || (study.pmid && study.pmid !== 'NCBI'
        ? `https://pubmed.ncbi.nlm.nih.gov/${study.pmid}/`
        : topPubmedSearchUrl);
    const primaryLabel = study.isBlendIndex
      ? (isEs ? 'Abrir búsqueda combinada en PubMed' : 'Open Combined PubMed Search')
      : (study.pmid && study.pmid !== 'NCBI'
        ? `PMID: ${study.pmid}`
        : (isEs ? 'Consultar en NCBI PubMed' : 'View in NCBI PubMed'));

    return (
      <article
        key={study.id}
        className={`pds-ref-study-card ${isBlendStudy ? 'is-blend' : ''}`}
      >
        <div className="pds-ref-link-top">
          <span className={`pds-ref-scope-badge ${isBlendStudy ? 'is-blend' : 'is-component'}`}>
            {isBlendStudy
              ? (isEs ? 'Evidencia Combinada (Blend)' : 'Blend Co-Formulation')
              : (study.componentLabel ? `${isEs ? 'Componente' : 'Component'}: ${study.componentLabel}` : (isEs ? 'Estudio Clínico' : 'Peer-Reviewed Study'))}
          </span>
          <span className="pds-ref-source-type">
            {study.journal}{study.year ? ` · ${study.year}` : ''}
          </span>
        </div>

        <h3 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.38 }}>
          {study.title}
        </h3>

        {study.authors && (
          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
            {study.authors}
          </div>
        )}

        <p className="pds-ref-link-summary">{localizedSummary}</p>

        <div className="pds-ref-study-actions">
          <a
            href={primaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="pds-ref-link-cta"
            title={isEs ? 'Abrir publicación en NCBI PubMed' : 'Open publication directly in NCBI PubMed'}
          >
            <span>{primaryLabel}</span>
            <ExternalLink size={12} />
          </a>

          {study.clinicalTrialId && (
            <a
              href={`https://clinicaltrials.gov/study/${study.clinicalTrialId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pds-ref-link-cta"
            >
              <span>{study.clinicalTrialId}</span>
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="pds-tab-content pds-references-tab">
      
      {/* ── Sub-navigation Filter Bar ── */}
      <div className="pds-ref-filter-bar">
        {[
          { id: 'regulatory', label: isEs ? '1. Regulatorio y Farmacopea' : '1. Regulatory & Pharmacopoeia' },
          { id: 'pharmacology', label: isEs ? '2. Farmacología y Mecanismo' : '2. Receptor Pharmacology & MOA' },
          { id: 'literature', label: isEs ? '3. Literatura Clínica y PubMed' : '3. Clinical Literature & PubMed' },
          { id: 'safety', label: isEs ? '4. Contraindicaciones y Precauciones' : '4. Contraindications & Precautions' }
        ].map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setActiveRefCategory(cat.id);
            }}
            className={`pds-ref-filter-btn ${activeRefCategory === cat.id ? 'is-active' : ''}`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* ── Section 1: Regulatory & Reference Dossier ── */}
      {(activeRefCategory === 'regulatory' || activeRefCategory === 'all') && (
        <section className="pds-ref-section">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '0.85rem'
          }}>
            <h2 style={{
              margin: 0,
              fontSize: '0.92rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              1. Official Regulatory & Reference Dossier
            </h2>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: '#f0fdf4',
              color: '#15803d',
              border: '1px solid #bbf7d0',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '0.68rem',
              fontWeight: 700
            }}>
              <CheckCircle2 size={11} /> Verified Government & Clinical Index
            </span>
          </div>

          {/* Dossier Master Card */}
          <div style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '1rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.85rem',
            marginBottom: '1rem'
          }}>
            <div>
              <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Reference Brand</span>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px' }}>
                {activeData.regulatory.brandUrl ? (
                  <a
                    href={activeData.regulatory.brandUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#1e3a8a', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    title="View official prescription label in DailyMed"
                  >
                    <span>{activeData.regulatory.brand}</span>
                    <ExternalLink size={12} color="#2563eb" />
                  </a>
                ) : (
                  activeData.regulatory.brand
                )}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Reference / Reg Number</span>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px', fontFamily: 'monospace' }}>
                {activeData.pubChemUrl ? (
                  <a
                    href={activeData.pubChemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#1e3a8a', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    title="View chemical compound and bioactivity in PubChem"
                  >
                    <span>{activeData.regulatory.appNumber}</span>
                    <ExternalLink size={12} color="#2563eb" />
                  </a>
                ) : (
                  activeData.regulatory.appNumber
                )}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Approval / Status</span>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#15803d', marginTop: '2px' }}>
                {activeData.regulatory.approvalDate}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Authorizing Body / Holder</span>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px' }}>
                {activeData.regulatory.holder}
              </div>
            </div>
          </div>

          {/* Official Verification Links (Blend-First with Summary Before Link) */}
          {officialLinks.length > 0 && (
            <div className="pds-ref-links-group">
              {isBlendProduct && blendOfficialLinks.length > 0 ? (
                <>
                  <div className="pds-ref-group-heading">
                    <span className="pds-ref-group-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <FlaskConical size={12} />
                      {isEs ? '1. Referencias de la Combinación (Blend)' : '1. Co-Formulation & Blend References'}
                    </span>
                  </div>
                  <div className="pds-ref-links-grid">
                    {blendOfficialLinks.map((link, idx) => renderDatabaseLinkCard(link, idx, true))}
                  </div>

                  {componentOfficialLinks.length > 0 && (
                    <details className="pds-ref-component-details">
                      <summary className="pds-ref-component-summary-toggle">
                        <span>
                          {isEs
                            ? `2. Bases de datos por componente individual (${componentOfficialLinks.length})`
                            : `2. Supporting Individual Component Databases (${componentOfficialLinks.length})`}
                        </span>
                        <ChevronDown size={14} />
                      </summary>
                      <div className="pds-ref-links-grid">
                        {componentOfficialLinks.map((link, idx) => renderDatabaseLinkCard(link, idx, false))}
                      </div>
                    </details>
                  )}
                </>
              ) : (
                <>
                  <div className="pds-ref-group-heading">
                    <span className="pds-ref-group-label">
                      {isEs ? 'Bases de Datos Oficiales' : 'Official Databases'}
                    </span>
                  </div>
                  <div className="pds-ref-links-grid">
                    {officialLinks.map((link, idx) => renderDatabaseLinkCard(link, idx, false))}
                  </div>
                </>
              )}
            </div>
          )}

          <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155', lineHeight: 1.6 }}>
            <strong>Regulatory Guidance:</strong> {activeData.regulatory.guidance}
          </p>
        </section>
      )}

      {/* ── Section 2: Receptor Pharmacology & Mechanism ── */}
      {(activeRefCategory === 'pharmacology' || activeRefCategory === 'all') && (
        <section className="pds-ref-section">
          <h2 style={{
            margin: '0 0 0.85rem 0',
            fontSize: '0.92rem',
            fontWeight: 800,
            color: '#003666',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            2. Pharmacodynamics & Receptor Affinity
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem', marginBottom: '0.85rem' }}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
              <strong style={{ fontSize: '0.80rem', color: '#003666' }}>{activeData.pharmacology.title}:</strong>
              <ul style={{ margin: '6px 0 0 0', paddingLeft: '1.2rem', fontSize: '0.76rem', color: '#475569', lineHeight: 1.5 }}>
                {activeData.pharmacology.affinities.map((aff, i) => (
                  <li key={i}><strong>{aff.name}</strong> {aff.desc}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
              <strong style={{ fontSize: '0.80rem', color: '#003666' }}>Molecular Mechanism of Action:</strong>
              <p style={{ margin: '6px 0 0 0', fontSize: '0.76rem', color: '#475569', lineHeight: 1.5 }}>
                {monographProfile.mechanismOfAction || activeData.pharmacology.moa}
              </p>
              {monographProfile.casNumber && (
                <div style={{ marginTop: '6px', fontSize: '0.70rem', color: '#64748b', fontFamily: 'monospace' }}>
                  CAS: {monographProfile.casNumber}
                  {monographProfile.molecularFormula ? ` · Formula: ${monographProfile.molecularFormula}` : ''}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Section 3: Peer-Reviewed Clinical Literature ── */}
      {(activeRefCategory === 'literature' || activeRefCategory === 'all') && (
        <section className="pds-ref-section">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #f1f5f9',
            paddingBottom: '0.5rem',
            marginBottom: '0.75rem'
          }}>
            <h2 style={{
              margin: 0,
              fontSize: '0.92rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              3. Peer-Reviewed Clinical Trials (PubMed Indexed)
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.70rem', color: '#64748b' }}>
                {literatureList.length} Primary Citations
              </span>
              <a
                href={topPubmedSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  color: '#0284c7',
                  textDecoration: 'none'
                }}
              >
                <span>{isEs ? 'Buscar en PubMed' : 'Search PubMed'}</span>
                <ExternalLink size={10} />
              </a>
            </div>
          </div>

          {isBlendProduct && blendLiterature.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <span className="pds-ref-group-label">
                  {isEs ? '1. Referencias de la Combinación (Blend)' : '1. Co-Formulation & Combination Evidence'}
                </span>
                {blendLiterature.map((study) => renderStudyCard(study))}
              </div>

              {componentLiterature.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <span className="pds-ref-group-label" style={{ color: '#475569' }}>
                    {isEs
                      ? `2. Estudios de Apoyo por Componente (${componentLiterature.length})`
                      : `2. Supporting Individual Component Studies (${componentLiterature.length})`}
                  </span>
                  {componentLiterature.map((study) => renderStudyCard(study))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {literatureList.map((study) => renderStudyCard(study))}
            </div>
          )}
        </section>
      )}

      {/* ── Section 4: Clinical Safety & Contraindications ── */}
      {(activeRefCategory === 'safety' || activeRefCategory === 'all') && (
        <section className="pds-ref-section">
          <h2 style={{
            margin: '0 0 0.85rem 0',
            fontSize: '0.92rem',
            fontWeight: 800,
            color: '#991b1b',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            4. Clinical Contraindications & Safety Warnings
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 14px' }}>
              <strong style={{ fontSize: '0.80rem', color: '#991b1b' }}>Absolute Contraindications:</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: '1.2rem', fontSize: '0.76rem', color: '#7f1d1d', lineHeight: 1.4 }}>
                {activeData.contraindications.map((ci, i) => (
                  <li key={i}>{ci}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 14px' }}>
              <strong style={{ fontSize: '0.80rem', color: '#92400e' }}>Reported Adverse Reactions Profile:</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.76rem', color: '#78350f', lineHeight: 1.4 }}>
                {activeData.adverseReactions}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
