'use client';

import React from 'react';
import DataTable from '@/components/ui/DataTable';
import { Sun, Moon, Clock } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';

const compoundingColumns = [
  {
    key: 'apiEn',
    label: 'Active Ingredient (Generic API)',
    width: '28%',
    render: (val) => <span style={{ fontWeight: 600, color: '#202124' }}>{val}</span>
  },
  {
    key: 'chemicalSpec',
    label: 'Chemical Specification / Grade',
    width: '24%',
    render: (val) => <span style={{ color: '#5f6368' }}>{val}</span>
  },
  {
    key: 'dose',
    label: 'Dose / Cap',
    width: '14%',
    render: (val) => <span style={{ fontWeight: 600, color: '#1a73e8', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
  },
  {
    key: 'batchQty',
    label: 'Batch Qty (60 Caps)',
    width: '16%',
    render: (val) => <span style={{ fontWeight: 600, color: '#202124', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
  },
  {
    key: 'purposeEn',
    label: 'Pharmaceutical Role',
    width: '18%',
    render: (val) => <span style={{ color: '#3c4043' }}>{val}</span>
  }
];

export default function DnaCompoundingPrescription({
  threeCapsuleProtocol,
  treatmentCycle,
  language = 'en',
}) {
  const isAr = language === 'ar';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── Prescription Header Card (Option B Compounding) ── */}
      <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {tDna(language, 'compoundingKicker', 'CHAPTER 6 · OPTION B · 3-CAPSULE CUSTOM PHARMACY ORDER')}
              </span>
              <span style={{ fontSize: '0.68rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '2px 8px', borderRadius: '4px' }}>
                {isAr ? '3 كبسولات يومية دقيقة التركيب' : 'Single Daily Delivery · Non-Commercial Galenic Formula'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              {tDna(language, 'compoundingTitle', 'Magistral Compounded Formulation Order (Fórmula Magistral)')}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              {isAr
                ? 'تدمج 14 مكوناً نشطاً في 3 كبسولات يومية فقط متوافقة حيوياً لتحقيق أقصى امتصاص.'
                : 'Consolidates all 14 targeted active ingredients into exactly 3 daily capsules formulated with compatible vehicles.'}
            </p>
          </div>
        </div>

        {/* Prescription Metadata Grid (4 fields -> 4x1 / 2x2 / 1x4) */}
        <div className="gcp-odd-grid-scope">
          <div className="gcp-even-grid--4" style={{ padding: '12px 14px', backgroundColor: '#f8f9fa', borderRadius: '6px', border: '1px solid #dadce0', fontSize: '0.78rem' }}>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>Protocol Type</span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px' }}>{threeCapsuleProtocol?.protocolTitle || 'Precision Nutrigenomic Triad'}</div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>Duration &amp; Batch</span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>{treatmentCycle?.durationDays || 60} Days · 60 Capsules per formula</div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>Galenic Vehicle</span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px' }}>Hypromellose (HPMC) Acid-Resistant DRcaps</div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>Dispensing Rule</span>
              <div style={{ fontWeight: 600, color: '#1a73e8', marginTop: '2px' }}>Official Medical Prescription Required</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3 Formulation Blocks ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {threeCapsuleProtocol?.capsules?.map((capsule, cIdx) => {
          const tableRows = capsule.ingredients.map((ing, idx) => {
            const batchQty =
              cIdx === 0 && idx === 0 ? '900 B. CFU' :
              cIdx === 0 && idx === 1 ? '30.00 g' :
              cIdx === 0 && idx === 2 ? '540,000 ALU' :
              cIdx === 1 && idx === 0 ? '9.00 g' :
              cIdx === 1 && idx === 1 ? '6.00 mg' :
              cIdx === 1 && idx === 2 ? '30.00 mg' :
              cIdx === 1 && idx === 3 ? '30.00 mg' :
              cIdx === 1 && idx === 4 ? '300,000 IU' :
              cIdx === 1 && idx === 5 ? '6.00 mg' :
              cIdx === 2 && idx === 0 ? '6.00 g' :
              cIdx === 2 && idx === 1 ? '6.00 mg' :
              cIdx === 2 && idx === 2 ? '30 mg each' :
              cIdx === 2 && idx === 3 ? '12.00 g' :
              cIdx === 2 && idx === 4 ? '6.00 g' : '—';

            return {
              id: `${capsule.capsuleNumber || cIdx + 1}-${idx}`,
              apiEn: ing.apiEn,
              chemicalSpec: ing.chemicalSpec,
              dose: ing.dose,
              batchQty,
              purposeEn: ing.purposeEn
            };
          });

          return (
            <div
              key={cIdx}
              className="dna-section-card"
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                borderInlineStart: '4px solid #1a73e8',
                padding: '20px',
                boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
              }}
            >
              {/* Capsule Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e8eaed', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ backgroundColor: '#e8f0fe', color: '#1a73e8', padding: '8px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {cIdx === 0 ? <Sun size={18} /> : cIdx === 1 ? <Clock size={18} /> : <Moon size={18} />}
                  </div>
                  <div>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Capsule {capsule.capsuleNumber} · {capsule.timingEn}
                    </span>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#202124', margin: '1px 0 0 0' }}>
                      {capsule.nameEn}
                    </h4>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '3px 8px', borderRadius: '4px', fontVariantNumeric: 'tabular-nums' }}>
                    {capsule.ingredients.length} Active APIs
                  </span>
                  <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '3px 8px', borderRadius: '4px' }}>
                    1 Cap Daily
                  </span>
                </div>
              </div>

              {/* Galenic Vehicle & Rationale */}
              <div style={{ backgroundColor: '#f8f9fa', padding: '10px 14px', borderRadius: '6px', fontSize: '0.78rem', color: '#3c4043', marginBottom: '1rem', border: '1px solid #dadce0', lineHeight: 1.5 }}>
                <div><strong>Galenic Delivery Vehicle:</strong> {capsule.galenicVehicleEn}</div>
                <div style={{ marginTop: '3px' }}><strong>Compounding Rationale:</strong> {capsule.rationaleEn}</div>
              </div>

              {/* Formulation Table (Golden Rule #3 & #23: Unified DataTable with Mobile Cards) */}
              <DataTable
                columns={compoundingColumns}
                data={tableRows}
                keyField="id"
                pagination={false}
                hidePagination={true}
                mobileView="cards"
                emptyTitle="No ingredients defined"
              />
            </div>
          );
        })}
      </div>

      {/* Prescribing Physician Authorization & Official Medical Signature */}
      <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid #e8eaed', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              MEDICAL PRESCRIPTION AUTHORIZATION · EXCLUSIVE FOR PRESCRIBING PHYSICIAN
            </span>
            <h4 style={{ fontSize: '1.0rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
              Prescribing Physician Sign-Off &amp; Official Validation (Firma Médica)
            </h4>
          </div>
          <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '3px 8px', borderRadius: '4px' }}>
            Single-Patient Non-Transferable Rx · Valid for 60 Days
          </span>
        </div>

        <div className="gcp-odd-grid-scope">
          <div className="gcp-even-grid--2" style={{ gap: '1.5rem', alignItems: 'start' }}>
            {/* Doctor's Identification Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.78rem', color: '#3c4043' }}>
              <div>
                <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Prescribing Physician (Full Name / Nombre y Apellidos del Médico):
                </span>
                <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
              </div>

              <div>
                <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Medical License / Collegiate Reg. No. (Nº Colegiado / Licencia Médica):
                </span>
                <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
              </div>

              <div className="gcp-even-grid--2" style={{ gap: '12px' }}>
                <div>
                  <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Clinic / Healthcare Institution:
                  </span>
                  <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Date (Fecha):
                  </span>
                  <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
                </div>
              </div>
            </div>

            {/* Signature & Professional Stamp Box */}
            <div style={{ backgroundColor: '#f8f9fa', border: '1px dashed #80868b', borderRadius: '6px', padding: '1rem', minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#202124', textTransform: 'uppercase' }}>
                  Physician&apos;s Signature &amp; Professional Stamp (Firma y Sello Oficial):
                </span>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#5f6368' }}>
                  I hereby certify that the magistral compounded formula prescribed above is clinically necessary and tailored to the patient&apos;s genomic profile.
                </p>
              </div>
              <div style={{ textAlign: 'center', color: '#80868b', fontSize: '0.74rem', fontStyle: 'italic', padding: '16px 0 4px 0' }}>
                [ Affix Signature and Professional Stamp Here ]
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
