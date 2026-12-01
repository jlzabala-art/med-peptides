'use client';

import React from 'react';
import { Utensils, Pill, Printer } from 'lucide-react';

/**
 * Chapter 7: Official PDF Dossiers & Clinical Downloads
 * Google Cloud Console Linear Artifact List (Golden Rule #70 — zero odd-card orphans).
 */
export default function DnaDownloadsSection({
  mealPlanPdfUrl,
  pdfDownloadUrl,
  mealPlanPdfUrlLight,
  pdfDownloadUrlLight,
  audienceMode = 'patient'
}) {
  const isNutritionist = audienceMode === 'nutritionist';

  const artifactRows = [
    {
      id: 'patient-meal-guide',
      badge: 'PATIENT EDITION (11 PAGES)',
      meta: 'No Lab Annexes',
      title: 'Simple Meal Plan & Food Guide',
      description:
        'Spacious 11-page guide: Ancestry × Nutrition synthesis, 2-page 7-day meal plan, 17-family food matrix, targeted nutrients, and 1-page Fridge Cheat Sheet.',
      Icon: Printer,
      href: mealPlanPdfUrlLight,
      actionLabel: 'Download Patient Simple PDF (11 Pgs)',
      isPrimary: !isNutritionist,
      secondaryHref: pdfDownloadUrlLight || null,
      secondaryLabel: 'Simple Supplement Guide',
    },
    ...(isNutritionist
      ? [
          {
            id: 'nutritionist-meal-dossier',
            badge: 'NUTRITIONIST DOSSIER (MERGED)',
            meta: 'Includes 24Genetics',
            title: 'Nutritionist Meal & 24Genetics Dossier',
            description:
              'Complete nutritionist document: 5-page planning guide, 17-family matrix, 24h routine, merged with the original 24Genetics CE-IVD report.',
            Icon: Utensils,
            href: mealPlanPdfUrl,
            actionLabel: 'Download Nutritionist Dossier (Merged)',
            isPrimary: true,
          },
          {
            id: 'nutritionist-formulation-dossier',
            badge: 'FORMULATION & SNPS (MERGED)',
            meta: 'Nutritionist & Lab',
            title: 'Nutrigenomics & Formulation Dossier',
            description:
              'Full SNP/rsID interpretation, OTC vs. compounded formula plan, Ancestry × Nutrition fusion, and merged original 24Genetics report.',
            Icon: Pill,
            href: pdfDownloadUrl,
            actionLabel: 'Download Formulation Dossier (Merged)',
            isPrimary: false,
          },
        ]
      : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '8px' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isNutritionist ? 'CHAPTER 7 · NUTRITIONIST & PATIENT PDF ARCHIVE' : 'CHAPTER 7 · YOUR PERSONALIZED NUTRITION PDF'}
            </span>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '3px 0 0 0' }}>
              {isNutritionist ? 'Download Nutritionist & Patient PDFs' : 'Download Simple Patient Guide (No Annexes)'}
            </h3>
          </div>
          <span style={{ fontSize: '0.70rem', color: '#137333', backgroundColor: '#e6f4ea', padding: '4px 10px', borderRadius: '4px', border: '1px solid #ceead6', fontWeight: 600 }}>
            {isNutritionist ? 'Nutritionist Edition · Merged 24Genetics' : 'Lightweight Edition · Ready for Mobile'}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368', lineHeight: 1.5 }}>
          {isNutritionist
            ? 'Nutritionist dossiers merge the 11-page executive plan with the complete original 24Genetics Nutrition & Ancestry reports. Patient PDFs omit raw lab annexes for clarity.'
            : 'Clean, spacious 11-page PDF with your 2-step Ancestry + Nutrition methodology, 7-day meal plan, 17-family food traffic light, and Fridge Cheat Sheet—without heavy lab annexes.'}
        </p>
      </div>

      {/* GCP Linear Artifact List */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        {artifactRows.map((row, idx) => {
          const RowIcon = row.Icon;
          return (
            <div
              key={row.id}
              className="dna-download-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                padding: '16px 20px',
                flexWrap: 'wrap',
                borderBottom: idx < artifactRows.length - 1 ? '1px solid #e8eaed' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 320px', minWidth: 0 }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '6px',
                    backgroundColor: row.isPrimary ? '#e8f0fe' : '#f1f3f4',
                    color: row.isPrimary ? '#1a73e8' : '#5f6368',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  <RowIcon size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        backgroundColor: row.isPrimary ? '#e8f0fe' : '#f1f3f4',
                        color: row.isPrimary ? '#1a73e8' : '#3c4043',
                        border: `1px solid ${row.isPrimary ? '#d2e3fc' : '#dadce0'}`,
                        padding: '1px 7px',
                        borderRadius: '4px',
                      }}
                    >
                      {row.badge}
                    </span>
                    <span style={{ fontSize: '0.70rem', fontWeight: 500, color: '#5f6368' }}>
                      {row.meta}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '0.96rem', fontWeight: 600, color: '#202124', margin: '0 0 3px 0' }}>
                    {row.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.45 }}>
                    {row.description}
                  </p>
                </div>
              </div>

              <div className="dna-download-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
                {row.secondaryHref && (
                  <a
                    href={row.secondaryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gcp-btn-secondary"
                    style={{ textDecoration: 'none', fontSize: '0.76rem', color: '#3c4043' }}
                  >
                    <Pill size={14} />
                    <span>{row.secondaryLabel}</span>
                  </a>
                )}
                <a
                  href={row.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={row.isPrimary ? 'gcp-btn-primary' : 'gcp-btn-secondary'}
                  style={{
                    textDecoration: 'none',
                    fontSize: '0.78rem',
                    ...(row.isPrimary ? {} : { color: '#3c4043' }),
                  }}
                >
                  <RowIcon size={14} />
                  <span>{row.actionLabel}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <style jsx>{`
        @media (max-width: 640px) {
          .dna-download-row {
            padding: 14px !important;
          }
          .dna-download-actions {
            width: 100%;
          }
          .dna-download-actions a {
            width: 100%;
            min-height: 44px;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
