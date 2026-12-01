'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import {
  COMMERCIAL_LOCAL_SUPPLEMENTS,
  PRESCRIPTION_COMPARISON
} from '@/data/genomics/clinicalNutrigenomicEngine';

/**
 * Chapter 6 · Option A: Local Retail Pharmacy Supplements (OTC)
 * Google Cloud Console UX for Doha retail pharmacies (Boots, Wellcare, Kulud, Aster).
 */
export default function DnaLocalPharmacyOptionA() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header Banner */}
      <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '8px' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              CHAPTER 6 · OPTION A · LOCAL COMMERCIAL OTC SUPPLEMENTS
            </span>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '6px 0 2px 0' }}>
              Personalized Multivitamin &amp; Retail Supplement Recommendation
            </h3>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368', lineHeight: 1.5 }}>
          Based on your genetic profile, these commercially available supplements can be purchased directly in retail pharmacies in Doha (Boots, Wellcare, Kulud, Aster). Make sure to purchase the exact active chemical forms specified below to bypass your metabolic bottlenecks.
        </p>
      </div>

      {/* Safety Warning (GCP Danger Callout) */}
      <div style={{ backgroundColor: '#fce8e6', border: '1px solid #fad2cf', borderLeft: '4px solid #ea4335', borderRadius: '6px', padding: '14px 16px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#c5221f', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={15} />
          <span>IMPORTANT NUTRITION DIRECTIVE: MUTUALLY EXCLUSIVE PATHWAYS (CHOOSE ONE ONLY)</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
          <strong>Do NOT combine Option A and Option B concurrently.</strong> They are alternative clinical tracks designed to resolve the same genetic targets. If taking the local commercial OTC supplements below, do not take compounded formulations to prevent micronutrient excess.
        </p>
      </div>

      {/* Dual Strategy Comparison (2 cards -> 2 cols / 1 col) */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-even-grid--2">
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #1a73e8', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 7px', borderRadius: '4px' }}>
                CURRENT VIEW
              </span>
              <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, color: '#202124' }}>
                {PRESCRIPTION_COMPARISON.pathwayA.title}
              </h4>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#5f6368', margin: '0 0 10px 0' }}>
              {PRESCRIPTION_COMPARISON.pathwayA.subtitle}
            </p>
            <div style={{ fontSize: '0.74rem', color: '#137333', fontWeight: 600, marginBottom: '6px' }}>Advantages:</div>
            <ul style={{ margin: '0 0 10px 0', paddingLeft: '18px', fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayA.pros.map((pro, i) => (
                <li key={i}>{pro}</li>
              ))}
            </ul>
            <div style={{ fontSize: '0.74rem', color: '#c5221f', fontWeight: 600, marginBottom: '6px' }}>Considerations:</div>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.76rem', color: '#5f6368', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayA.cons.map((con, i) => (
                <li key={i}>{con}</li>
              ))}
            </ul>
          </div>

          <div style={{ backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #dadce0', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '2px 7px', borderRadius: '4px' }}>
                OPTION B ALTERNATIVE
              </span>
              <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, color: '#202124' }}>
                {PRESCRIPTION_COMPARISON.pathwayB.title}
              </h4>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#5f6368', margin: '0 0 10px 0' }}>
              {PRESCRIPTION_COMPARISON.pathwayB.subtitle}
            </p>
            <div style={{ fontSize: '0.74rem', color: '#137333', fontWeight: 600, marginBottom: '6px' }}>Key Wellness Benefits:</div>
            <ul style={{ margin: '0 0 10px 0', paddingLeft: '18px', fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayB.pros.map((pro, i) => (
                <li key={i}>{pro}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Commercial Supplement Cards (5 items -> 3+2 symmetric Bento, zero orphans) */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-odd-grid--5">
          {COMMERCIAL_LOCAL_SUPPLEMENTS.map((supp, sIdx) => (
            <div key={sIdx} style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
                    {supp.category}
                  </span>
                  <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '1px 6px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
                    {supp.timing}
                  </span>
                </div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
                  {supp.productName}
                </h4>
                <div style={{ fontSize: '0.74rem', color: '#5f6368', marginBottom: '8px' }}>
                  Brand Example: <strong style={{ color: '#3c4043' }}>{supp.recommendedBrand}</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                  {supp.description}
                </p>
              </div>

              <div style={{ borderTop: '1px solid #e8eaed', paddingTop: '8px', marginTop: '10px', fontSize: '0.74rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', color: '#202124', fontWeight: 600 }}>
                <span>Dose: {supp.dose}</span>
                <span style={{ color: supp.availInQatar ? '#137333' : '#5f6368' }}>
                  {supp.availInQatar ? 'Available in Qatar' : 'Special Order'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
