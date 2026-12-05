'use client';

import React from 'react';
import { BookOpen, ExternalLink, ShieldCheck, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

/**
 * RxClinicalEvidenceCard
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders two high-trust patient-facing blocks on `/rx/[code]` whenever present
 * on a prescription document in Firestore:
 *   1. Detailed Step-by-Step Application Guide (`rx.applicationGuide`)
 *   2. Peer-Reviewed Clinical Evidence & PubMed References (`rx.clinicalEvidence`)
 *
 * Mobile-first, monochrome-neutral GCP surface with clickable PubMed citations.
 */
export default function RxClinicalEvidenceCard({ rx, isEs = false }) {
  const guide = rx?.applicationGuide || null;
  const evidence = rx?.clinicalEvidence || null;

  if (!guide && !evidence) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
      {/* ── Block 1: Step-by-Step Application & Safety Guide ── */}
      {guide && (
        <section
          id="sec-application-guide"
          style={{
            background: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="#003666" />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                {guide.title || (isEs ? 'Instrucciones de Aplicación y Seguridad' : 'How to Apply Your Compounded Cream')}
              </h3>
            </div>
            {guide.badge && (
              <span style={{
                fontSize: '0.70rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
              }}>
                {guide.badge}
              </span>
            )}
          </div>

          {guide.intro && (
            <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: '#334155', lineHeight: 1.55 }}>
              {guide.intro}
            </p>
          )}

          {/* Key Parameters (Frequency, Sites, Rotation) */}
          {Array.isArray(guide.keyPoints) && guide.keyPoints.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
              marginBottom: '16px',
            }}>
              {guide.keyPoints.map((kp, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '12px',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '4px' }}>
                    {kp.label}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#1e293b', lineHeight: 1.5 }}>
                    {kp.text}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Numbered Steps */}
          {Array.isArray(guide.steps) && guide.steps.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                {isEs ? 'Cómo aplicar (paso a paso):' : 'How to Apply:'}
              </div>
              <ol style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {guide.steps.map((step, idx) => (
                  <li key={idx} style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Safety Precautions */}
          {Array.isArray(guide.safetyPrecautions) && guide.safetyPrecautions.length > 0 && (
            <div style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '8px',
              padding: '12px 14px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: '#92400e', marginBottom: '6px' }}>
                <AlertTriangle size={14} color="#d97706" />
                <span>{isEs ? 'Precauciones Importantes de Seguridad' : 'Important Safety Precautions'}</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {guide.safetyPrecautions.map((item, idx) => (
                  <li key={idx} style={{ fontSize: '0.81rem', color: '#78350f', lineHeight: 1.48 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Block 2: Scientific Rationale & Verified PubMed Clinical Evidence ── */}
      {evidence && (
        <section
          id="sec-clinical-evidence"
          style={{
            background: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={18} color="#003666" />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                {evidence.title || (isEs ? 'Evidencia Clínica y Referencias Científicas (PubMed)' : 'Clinical Evidence & Peer-Reviewed Science (PubMed)')}
              </h3>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.70rem',
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: '999px',
              background: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #bfdbfe',
            }}>
              <Sparkles size={12} />
              <span>{isEs ? 'Respaldo PubMed Verificado' : 'PubMed Peer-Reviewed'}</span>
            </span>
          </div>

          {evidence.patientSummary && (
            <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: '#334155', lineHeight: 1.6 }}>
              {evidence.patientSummary}
            </p>
          )}

          {/* Key Genetic / Clinical Biomarker Highlights */}
          {Array.isArray(evidence.biomarkerHighlights) && evidence.biomarkerHighlights.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '8px',
              marginBottom: '16px',
            }}>
              {evidence.biomarkerHighlights.map((bm, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    {bm.label}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                    {bm.value}
                  </div>
                  {bm.note && (
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                      {bm.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Why Each Active Matters */}
          {Array.isArray(evidence.clinicalPillars) && evidence.clinicalPillars.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {evidence.clinicalPillars.map((pillar, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '10px 12px',
                    background: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <CheckCircle2 size={16} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontSize: '0.82rem', color: '#1e293b', lineHeight: 1.5 }}>
                    <strong style={{ color: '#0f172a' }}>{pillar.ingredient}:</strong> {pillar.benefit}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Verified PubMed Citations */}
          {Array.isArray(evidence.pubmedReferences) && evidence.pubmedReferences.length > 0 && (
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>
                {isEs ? 'Publicaciones Científicas de Referencia (PubMed / NCBI)' : 'Peer-Reviewed References (PubMed / NCBI)'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {evidence.pubmedReferences.map((ref, idx) => (
                  <a
                    key={ref.pmid || idx}
                    href={ref.url || `https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '3px' }}>
                        {ref.ingredient && (
                          <span style={{
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: '#f1f5f9',
                            color: '#003666',
                          }}>
                            {ref.ingredient}
                          </span>
                        )}
                        <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#475569' }}>
                          {ref.journal} ({ref.year})
                        </span>
                        {ref.pmid && (
                          <span style={{ fontSize: '0.68rem', color: '#1a73e8', fontWeight: 600 }}>
                            PMID: {ref.pmid}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>
                        {ref.title}
                      </div>
                      {ref.takeaway && (
                        <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '3px', lineHeight: 1.45 }}>
                          {ref.takeaway}
                        </div>
                      )}
                    </div>
                    <ExternalLink size={14} color="#64748b" style={{ flexShrink: 0, marginTop: '3px' }} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
