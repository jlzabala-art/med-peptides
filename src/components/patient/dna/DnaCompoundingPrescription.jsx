'use client';

import React from 'react';
import DataTable from '@/components/ui/DataTable';
import { Sun, Moon, Clock, AlertCircle } from 'lucide-react';
import {
  THREE_CAPSULE_PROTOCOL,
  OPTIONAL_MODULE_D,
} from '@/data/genomics/clinicalNutrigenomicEngine';
import { tDna } from '@/utils/genomics/dnaPortalI18n';
import { DnaSupplementPhasesStrip } from './DnaVisualEnhancementsSuite';

function resolveCapsulesArray(protocol) {
  if (Array.isArray(protocol) && protocol.length > 0) return protocol;
  if (Array.isArray(protocol?.capsules) && protocol.capsules.length > 0) return protocol.capsules;
  return THREE_CAPSULE_PROTOCOL;
}

function estimateBatchQty(doseStr = '', days = 60) {
  const s = String(doseStr || '');
  const billionMatch = s.match(/(\d+(?:[.,]\d+)?)\s*Billion\s*CFU/i);
  if (billionMatch) {
    const val = parseFloat(billionMatch[1].replace(',', '.')) * days;
    return `${Math.round(val).toLocaleString()}B CFU`;
  }
  const iuMatch = s.match(/(\d[\d,]*)\s*IU/i);
  if (iuMatch) {
    const val = parseFloat(iuMatch[1].replace(/,/g, '')) * days;
    return `${Math.round(val).toLocaleString()} IU`;
  }
  const mcgMatch = s.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:µg|mcg)/i);
  if (mcgMatch) {
    const mgTotal = (parseFloat(mcgMatch[1].replace(/,/g, '')) * days) / 1000;
    return `${mgTotal >= 10 ? mgTotal.toFixed(1) : mgTotal.toFixed(2)} mg`;
  }
  const mgMatch = s.match(/(\d[\d,]*(?:\.\d+)?)\s*mg/i);
  if (mgMatch) {
    const mgTotal = parseFloat(mgMatch[1].replace(/,/g, '')) * days;
    return mgTotal >= 1000 ? `${(mgTotal / 1000).toFixed(2)} g` : `${Math.round(mgTotal)} mg`;
  }
  return `${days} doses`;
}

export default function DnaCompoundingPrescription({
  clinicalProfile = null,
  threeCapsuleProtocol,
  treatmentCycle,
  language = 'en',
  arData = null,
}) {
  const isAr = language === 'ar';
  const isEs = language === 'es';
  const capsules = resolveCapsulesArray(threeCapsuleProtocol);
  const durationDays = treatmentCycle?.days || treatmentCycle?.durationDays || 60;
  const totalActives = capsules.reduce((sum, cap) => sum + (cap.ingredients?.length || 0), 0);

  const compoundingColumns = [
    {
      key: 'api',
      label: isAr ? 'المكون النشط' : isEs ? 'Principio Activo (API)' : 'Active Ingredient (Generic API)',
      width: '26%',
      render: (val) => <span style={{ fontWeight: 600, color: '#202124' }}>{val}</span>,
    },
    {
      key: 'chemicalSpec',
      label: isAr ? 'المواصفة الكيميائية' : isEs ? 'Especificación / Grado' : 'Chemical Specification / Grade',
      width: '26%',
      render: (val) => <span style={{ color: '#5f6368', fontSize: '0.76rem' }}>{val}</span>,
    },
    {
      key: 'dose',
      label: isAr ? 'الجرعة اليومية' : isEs ? 'Dosis / Día' : 'Daily Dose',
      width: '16%',
      render: (val) => (
        <span style={{ fontWeight: 600, color: '#1a73e8', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
      ),
    },
    {
      key: 'batchQty',
      label: isAr ? `إجمالي ${durationDays} يوماً` : isEs ? `Lote (${durationDays} días)` : `Batch Qty (${durationDays}d)`,
      width: '12%',
      render: (val) => (
        <span style={{ fontWeight: 600, color: '#202124', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
      ),
    },
    {
      key: 'purpose',
      label: isAr ? 'الدور الصيدلاني' : isEs ? 'Función Clínica' : 'Clinical Role',
      width: '20%',
      render: (val) => <span style={{ color: '#3c4043' }}>{val}</span>,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* #5 — 3-Phase Dynamic Supplement Roadmap Strip */}
      {clinicalProfile && (
        <DnaSupplementPhasesStrip clinicalProfile={clinicalProfile} language={language} />
      )}
      {/* ── Prescription Header Card (Option B Compounding) ── */}
      <div
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  backgroundColor: '#e8f0fe',
                  color: '#1a73e8',
                  border: '1px solid #d2e3fc',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {tDna(
                  language,
                  'compoundingKicker',
                  isEs
                    ? 'CAPÍTULO 6 · OPCIÓN B · ORDEN DE FORMULACIÓN MAGISTRAL (3 CÁPSULAS)'
                    : 'CHAPTER 6 · OPTION B · 3-CAPSULE CUSTOM PHARMACY ORDER'
                )}
              </span>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  backgroundColor: '#e6f4ea',
                  color: '#137333',
                  border: '1px solid #ceead6',
                  padding: '2px 8px',
                  borderRadius: '4px',
                }}
              >
                {isAr
                  ? '3 تركيبات يومية دقيقة متوافقة جالينياً'
                  : isEs
                  ? 'Entrega Diaria Compartimentada · Fórmula Galénica Personalizada'
                  : 'Chronobiological Delivery · Custom Galenic Compounding'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              {isAr
                ? 'طلب التركيبة الصيدلانية المخصصة (3 كبسولات)'
                : isEs
                ? 'Orden de Formulación Magistral Personalizada'
                : 'Magistral Compounded Formulation Order'}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              {isAr
                ? `يدمج ${totalActives} مكونات نشطة مستهدفة في 3 كبسولات يومية متوافقة زمنياً وجالينياً لأعلى امتصاص.`
                : isEs
                ? `Consolida los ${totalActives} principios activos dirigidos en 3 fórmulas diarias compartimentadas con vehículos galénicos compatibles.`
                : `Consolidates all ${totalActives} targeted active ingredients into 3 chronobiologically timed daily formulations with compatible galenic vehicles.`}
            </p>
          </div>
        </div>

        {/* Prescription Metadata Grid */}
        <div className="gcp-odd-grid-scope">
          <div
            className="gcp-even-grid--4"
            style={{
              padding: '12px 14px',
              backgroundColor: '#f8f9fa',
              borderRadius: '6px',
              border: '1px solid #dadce0',
              fontSize: '0.78rem',
            }}
          >
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>
                {isAr ? 'نوع البروتوكول' : isEs ? 'Tipo de Protocolo' : 'Protocol Type'}
              </span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px' }}>
                {isAr
                  ? 'الثلاثية Nutrigenomic الدقيقة (24Genomics)'
                  : isEs
                    ? 'Tríada Nutrigenómica de Precisión (24Genomics)'
                    : 'Precision Nutrigenomic Triad (24Genomics)'}
              </div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>
                {isAr ? 'المدة والدفعة' : isEs ? 'Duración y Lote' : 'Duration & Batch'}
              </span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                {isAr ? (
                  <>
                    <bdi dir="ltr">{durationDays}</bdi> يوماً · <bdi dir="ltr">{durationDays}</bdi> جرعة لكل تركيبة
                  </>
                ) : isEs ? (
                  `${durationDays} Días · ${durationDays} dosis por fórmula`
                ) : (
                  `${durationDays} Days · ${durationDays} doses per formula`
                )}
              </div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>
                {isAr ? 'الناقل الصيدلاني' : isEs ? 'Vehículo Galénico' : 'Galenic Vehicle'}
              </span>
              <div style={{ fontWeight: 600, color: '#202124', marginTop: '2px' }}>
                {isAr
                  ? 'كبسولات نباتية HPMC و DRcaps® مقاومة للأحماض (خالية من اللاكتوز)'
                  : isEs
                    ? 'HPMC Vegetal y DRcaps® Gastrorresistentes (Sin Lactosa)'
                    : 'Vegetable HPMC & Acid-Resistant DRcaps® (Lactose-Free)'}
              </div>
            </div>
            <div>
              <span style={{ color: '#5f6368', fontWeight: 500, fontSize: '0.72rem' }}>
                {isAr ? 'قاعدة الصرف' : isEs ? 'Norma de Dispensación' : 'Dispensing Rule'}
              </span>
              <div style={{ fontWeight: 600, color: '#1a73e8', marginTop: '2px' }}>
                {isAr ? 'يتطلب وصفة طبية معتمدة' : isEs ? 'Requiere Receta Médica Oficial' : 'Official Medical Prescription Required'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3 Chronobiological Formulation Blocks (Capsule A, B, C) ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {capsules.map((capsule, cIdx) => {
          const capNum = capsule.formulationNumber || capsule.capsuleNumber || cIdx + 1;
          const arCap = isAr ? arData?.capsules?.[cIdx] : null;
          const capName = isAr ? arCap?.nameAr || capsule.nameEn : isEs ? capsule.nameEs || capsule.nameEn : capsule.nameEn;
          const capTiming = isAr ? arCap?.timingAr || capsule.timingEn : isEs ? capsule.timingEs || capsule.timingEn : capsule.timingEn;
          const capVehicle = isEs ? capsule.galenicVehicleEs || capsule.galenicVehicleEn : capsule.galenicVehicleEn;
          const capRationale = isAr ? arCap?.roleAr || capsule.rationaleEn : isEs ? capsule.rationaleEs || capsule.rationaleEn : capsule.rationaleEn;
          const capNotes = isEs ? capsule.clinicalNotesEs || capsule.clinicalNotesEn : capsule.clinicalNotesEn;
          const capCond = isEs ? capsule.conditionalActivesEs || capsule.conditionalActivesEn : capsule.conditionalActivesEn;

          const tableRows = (capsule.ingredients || []).map((ing, idx) => {
            const arIng = isAr ? arCap?.ingredientsAr?.find((x) => x.apiEn === ing.apiEn) || arCap?.ingredientsAr?.[idx] : null;
            return {
              id: `${capsule.capsuleId || capNum}-${idx}`,
              api: isEs ? ing.apiEs || ing.apiEn : ing.apiEn,
              chemicalSpec: ing.chemicalSpec || '—',
              dose: ing.dose || '—',
              batchQty: estimateBatchQty(ing.dose, durationDays),
              purpose: isAr ? arIng?.purposeAr || ing.purposeEn : isEs ? ing.purposeEs || ing.purposeEn : ing.purposeEn,
            };
          });

          return (
            <div
              key={capsule.capsuleId || cIdx}
              className="dna-section-card"
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                borderInlineStart: '4px solid #1a73e8',
                padding: '20px',
                boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
              }}
            >
              {/* Capsule Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  borderBottom: '1px solid #e8eaed',
                  paddingBottom: '0.75rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      backgroundColor: '#e8f0fe',
                      color: '#1a73e8',
                      padding: '8px',
                      borderRadius: '6px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {cIdx === 0 ? <Sun size={18} /> : cIdx === 1 ? <Clock size={18} /> : <Moon size={18} />}
                  </div>
                  <div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        color: '#1a73e8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {isEs ? `Fórmula ${capNum}` : `Formulation ${capNum}`} · {capTiming}
                    </span>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#202124', margin: '1px 0 0 0' }}>
                      {capName}
                    </h4>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '0.70rem',
                      fontWeight: 600,
                      backgroundColor: '#f1f3f4',
                      color: '#3c4043',
                      border: '1px solid #dadce0',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {tableRows.length} {isEs ? 'Activos' : 'Active APIs'}
                  </span>
                  <span
                    style={{
                      fontSize: '0.70rem',
                      fontWeight: 600,
                      backgroundColor: '#e8f0fe',
                      color: '#1a73e8',
                      border: '1px solid #d2e3fc',
                      padding: '3px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {cIdx === 2 ? (isEs ? '2 Cáps / Noche' : '2 Caps Nightly') : isEs ? '1 Cáps / Día' : '1 Cap Daily'}
                  </span>
                </div>
              </div>

              {/* Galenic Vehicle & Rationale */}
              <div
                style={{
                  backgroundColor: '#f8f9fa',
                  padding: '10px 14px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  color: '#3c4043',
                  marginBottom: '1rem',
                  border: '1px solid #dadce0',
                  lineHeight: 1.5,
                }}
              >
                <div>
                  <strong>{isEs ? 'Vehículo Galénico:' : 'Galenic Delivery Vehicle:'}</strong> {capVehicle}
                </div>
                <div style={{ marginTop: '3px' }}>
                  <strong>{isEs ? 'Justificación Clínica:' : 'Compounding Rationale:'}</strong> {capRationale}
                </div>
              </div>

              {/* Formulation Table (Golden Rule #3 & #23: Unified DataTable with Mobile Cards) */}
              <DataTable
                columns={compoundingColumns}
                data={tableRows}
                keyField="id"
                pagination={false}
                hidePagination={true}
                mobileView="cards"
                emptyTitle={isEs ? 'Sin ingredientes definidos' : 'No ingredients defined'}
              />

              {(capCond || capNotes) && (
                <div
                  style={{
                    marginTop: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    fontSize: '0.73rem',
                    color: '#78350f',
                    lineHeight: 1.45,
                  }}
                >
                  {capCond && (
                    <div>
                      <strong>{isEs ? 'Ajuste condicional por analítica:' : 'Lab-Guided Conditional Note:'}</strong> {capCond}
                    </div>
                  )}
                  {capNotes && (
                    <div style={{ marginTop: capCond ? '4px' : 0 }}>
                      <strong>{isEs ? 'Nota galénica:' : 'Galenic Note:'}</strong> {capNotes}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Optional Module D: Glycaemic Viscous Fiber Sachet */}
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            borderInlineStart: '4px solid #0d9488',
            padding: '14px 18px',
            fontSize: '0.78rem',
            color: '#3c4043',
            lineHeight: 1.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#0d9488', marginBottom: '4px' }}>
            <AlertCircle size={14} />
            <span>{isEs ? OPTIONAL_MODULE_D.nameEs : OPTIONAL_MODULE_D.nameEn}</span>
          </div>
          <div>
            <strong>{isEs ? 'Activo:' : 'Active:'}</strong> {isEs ? OPTIONAL_MODULE_D.activeEs : OPTIONAL_MODULE_D.activeEn} ·{' '}
            <strong>{isEs ? 'Pauta:' : 'Timing:'}</strong> {isEs ? OPTIONAL_MODULE_D.timingEs : OPTIONAL_MODULE_D.timingEn}
          </div>
          <div style={{ marginTop: '3px', color: '#5f6368', fontSize: '0.74rem' }}>
            {isEs ? OPTIONAL_MODULE_D.ruleEs : OPTIONAL_MODULE_D.ruleEn}
          </div>
        </div>
      </div>

      {/* Prescribing Physician Authorization & Official Medical Signature (Pure language-matched copy) */}
      <div
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
            borderBottom: '1px solid #e8eaed',
            paddingBottom: '0.75rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#1a73e8',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {isAr
                ? 'تفويض الوصفة الطبية · خاص بالطبيب المعالج'
                : isEs
                ? 'AUTORIZACIÓN DE RECETA MÉDICA · USO EXCLUSIVO DEL FACULTATIVO'
                : 'MEDICAL PRESCRIPTION AUTHORIZATION · EXCLUSIVE FOR PRESCRIBING PHYSICIAN'}
            </span>
            <h4 style={{ fontSize: '1.0rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
              {isAr
                ? 'توقيع وختم الطبيب المعالج'
                : isEs
                ? 'Validación Oficial y Firma del Médico Prescriptor'
                : 'Prescribing Physician Sign-Off & Official Validation'}
            </h4>
          </div>
          <span
            style={{
              fontSize: '0.70rem',
              fontWeight: 600,
              backgroundColor: '#f1f3f4',
              color: '#3c4043',
              border: '1px solid #dadce0',
              padding: '3px 8px',
              borderRadius: '4px',
            }}
          >
            {isAr
              ? `وصفة شخصية غير قابلة للتحويل · صالحة لمدة ${durationDays} يوماً`
              : isEs
              ? `Receta Personal Intransferible · Validez ${durationDays} Días`
              : `Single-Patient Non-Transferable Rx · Valid for ${durationDays} Days`}
          </span>
        </div>

        <div className="gcp-odd-grid-scope">
          <div className="gcp-even-grid--2" style={{ gap: '1.5rem', alignItems: 'start' }}>
            {/* Doctor's Identification Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.78rem', color: '#3c4043' }}>
              <div>
                <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {isAr ? 'الاسم الكامل للطبيب المعالج:' : isEs ? 'Nombre y Apellidos del Médico Prescriptor:' : 'Prescribing Physician (Full Name):'}
                </span>
                <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
              </div>

              <div>
                <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {isAr ? 'رقم الترخيص الطبي / القيد النقابي:' : isEs ? 'Nº Colegiado / Licencia Médica:' : 'Medical License / Registration Number:'}
                </span>
                <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
              </div>

              <div className="gcp-even-grid--2" style={{ gap: '12px' }}>
                <div>
                  <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {isAr ? 'العيادة / المؤسسة الصحية:' : isEs ? 'Clínica / Centro Sanitario:' : 'Clinic / Healthcare Institution:'}
                  </span>
                  <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {isAr ? 'التاريخ:' : isEs ? 'Fecha:' : 'Date:'}
                  </span>
                  <div style={{ borderBottom: '1px solid #80868b', height: '22px', width: '100%' }}></div>
                </div>
              </div>
            </div>

            {/* Signature & Professional Stamp Box */}
            <div
              style={{
                backgroundColor: '#f8f9fa',
                border: '1px dashed #80868b',
                borderRadius: '6px',
                padding: '1rem',
                minHeight: '120px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#202124', textTransform: 'uppercase' }}>
                  {isAr
                    ? 'توقيع وختم الطبيب الرسمي:'
                    : isEs
                    ? 'Firma y Sello Oficial del Facultativo:'
                    : "Physician's Signature & Official Stamp:"}
                </span>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.72rem', color: '#5f6368' }}>
                  {isAr
                    ? 'أشهد بأن التركيبة المخصصة أعلاه ضرورية سريرياً ومصممة وفقاً للملف الجيني للمريض.'
                    : isEs
                    ? 'Certifico que la fórmula magistral prescrita anteriormente está clínicamente indicada y adaptada al perfil genómico del paciente.'
                    : "I hereby certify that the magistral compounded formula prescribed above is clinically necessary and tailored to the patient's genomic profile."}
                </p>
              </div>
              <div style={{ textAlign: 'center', color: '#80868b', fontSize: '0.74rem', fontStyle: 'italic', padding: '16px 0 4px 0' }}>
                {isAr
                  ? '[ ضع التوقيع والختم الرسمي هنا ]'
                  : isEs
                  ? '[ Estampar Firma y Sello Oficial Aquí ]'
                  : '[ Affix Signature and Official Stamp Here ]'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
