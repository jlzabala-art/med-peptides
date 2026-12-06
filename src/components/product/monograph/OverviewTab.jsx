"use client";

import React, { useState, useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Target, ShieldCheck, Activity, Clock, Syringe, Info, Sparkles, FlaskConical, Microscope } from '@/lib/icons';
import DataTable from '@/components/ui/DataTable';
import { STANDARD_PRESENTATIONS } from './monographCalculationEngine';
import { getFdaPeptideStatus } from '@/data/fdaPeptidesRegistry';
import { triggerHaptic } from '@/utils/haptics';
import { classifyProductDomain } from '@/utils/productNormalizer';
import { getMonographStrings } from '@/utils/monographTranslations';

/**
 * OverviewTab
 * ─────────────────────────────────────────────────────────────────────────────
 * Section 3: Overview Workspace
 * Answers: "What is this compound / test and what presentations are available?"
 * Components:
 * A. Clinical Identity (Generic, Target/Receptor, Pharmacological summary, FDA reference)
 * B. Available Presentations (Multi-format segmented matrix with Route badging)
 * C. Key Clinical Considerations (Concise; deep literature deferred to References)
 */
function PresentationStrengthCard({ row, onRowClick }) {
  const isDiagnostic = row.isDiagnostic || String(row.format || '').toLowerCase().includes('kit') || String(row.format || '').toLowerCase().includes('test');
  const r = String(row.route || row.format || '').toLowerCase();
  const isSpray = r.includes('nasal') || r.includes('spray');
  const isPen = r.includes('pen');
  const isOral = r.includes('oral') || r.includes('capsule');

  return (
    <div
      onClick={() => onRowClick && onRowClick(row)}
      style={{
        background: '#ffffff',
        border: row.isCurrentlyActive ? '1.5px solid #003666' : '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '0.85rem 1rem',
        marginBottom: '0.65rem',
        boxShadow: row.isCurrentlyActive ? '0 1px 4px rgba(0, 54, 102, 0.12)' : '0 1px 2px rgba(0,0,0,0.03)',
        cursor: 'pointer',
        transition: 'all 0.15s ease'
      }}
    >
      {/* Top Header: Strength + Format on Left, Action/Badge on Right */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        marginBottom: '0.6rem',
        borderBottom: '1px solid #f1f5f9',
        paddingBottom: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#003666' }}>
            {row.strengthMg}
          </span>
          <span style={{
            fontSize: '0.68rem',
            fontWeight: 650,
            color: '#475569',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            padding: '2px 6px',
            borderRadius: '4px'
          }}>
            {isDiagnostic ? '🔬 Collection Kit' : row.format}
          </span>
        </div>

        <div>
          {row.isCurrentlyActive ? (
            <span style={{
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px'
            }}>
              Active ✓
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onRowClick) onRowClick(row);
              }}
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#475569',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Set Active
            </button>
          )}
        </div>
      </div>

      {/* Grid Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '0.5rem',
        fontSize: '0.72rem'
      }}>
        <div style={{ background: '#f8fafc', padding: '0.35rem 0.5rem', borderRadius: '4px', border: '1px solid #f1f5f9' }}>
          <div style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            {isDiagnostic ? 'Specimen Matrix' : 'Diluent / Vehicle'}
          </div>
          <div style={{ color: '#0284c7', fontWeight: 700, marginTop: '2px' }}>{row.recommendedDiluent}</div>
        </div>

        <div style={{ background: '#f8fafc', padding: '0.35rem 0.5rem', borderRadius: '4px', border: '1px solid #f1f5f9' }}>
          <div style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            {isDiagnostic ? 'Methodology' : 'Concentration'}
          </div>
          <div style={{ color: '#003666', fontWeight: 750, marginTop: '2px' }}>{row.concentrationMgMl}</div>
        </div>

        <div style={{ background: '#f8fafc', padding: '0.35rem 0.5rem', borderRadius: '4px', border: '1px solid #f1f5f9' }}>
          <div style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            {isDiagnostic ? 'Lab Turnaround' : 'Route'}
          </div>
          <div style={{ marginTop: '2px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '1px 6px',
              borderRadius: '4px',
              fontSize: '0.68rem',
              fontWeight: 750,
              background: isDiagnostic ? '#eff6ff' : isSpray ? '#fdf4ff' : isPen ? '#eff6ff' : isOral ? '#fffbeb' : '#f0fdf4',
              color: isDiagnostic ? '#1d4ed8' : isSpray ? '#86198f' : isPen ? '#1d4ed8' : isOral ? '#b45309' : '#166534',
              border: isDiagnostic ? '1px solid #bfdbfe' : isSpray ? '1px solid #f0abfc' : isPen ? '1px solid #bfdbfe' : isOral ? '1px solid #fde68a' : '1px solid #bbf7d0'
            }}>
              {isDiagnostic ? '🔬 ' + row.route : isSpray ? '👃 Intranasal' : isPen ? '💉 SubQ Pen' : isOral ? '💊 Oral Solid' : '🧪 SubQ'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OverviewTab({
  product = {},
  slug = '',
  lang = 'en',
  presentationMatrixRows = [],
  activeFormat = null,
  availableFormats = [],
  selectedStrength = null,
  onFormatChange,
  onSelectVariant,
  onNavigateToProtocols
}) {
  const currentLang = lang || (typeof window !== 'undefined' ? (new URLSearchParams(window?.location?.search || '').get('lang') || localStorage.getItem('atlas_portal_lang')) : 'en') || 'en';
  const isEs = String(currentLang).toLowerCase().startsWith('es');
  const tM = getMonographStrings(currentLang);
  const resolvedSlug = slug || product.slug || product.canonicalName || product.id || 'pt-141';
  const isPt141 = (product.slug || product.canonicalName || product.name || '').toLowerCase().includes('pt-141') || (product.slug || '').toLowerCase().includes('pt141');

  // Determine dominant format & diagnostic classification via centralized normalizer
  const { isDiagnostic, isSpray, isSublingual, isPen } = classifyProductDomain(product, {
    slug: resolvedSlug,
    activeFormat
  });

  const isTeletestHtma = resolvedSlug.includes('htma') || resolvedSlug.includes('mineralograma');
  const isBloodoNad = resolvedSlug.includes('nad');
  const isBloodoCortisol = resolvedSlug.includes('cortisol');
  const isBloodoTestosterone = resolvedSlug.includes('testosterone');
  const isBloodoHba1c = resolvedSlug.includes('hba1c');
  const isTeletestHla = resolvedSlug.includes('hla');

  const genericName = isTeletestHtma
    ? 'Hair Tissue Mineral Analysis (HTMA) — 33 Nutritional Minerals, Toxic Heavy Metals & Metabolic Ratios'
    : isBloodoNad
      ? 'Intracellular Nicotinamide Adenine Dinucleotide (NAD+) Quantitative Assay'
      : isBloodoCortisol
        ? 'Diurnal Cortisol & Circadian Endocrine Rhythm Test'
        : isBloodoTestosterone
          ? 'Total Testosterone, Free Testosterone & Free Androgen Index (FAI)'
          : isBloodoHba1c
            ? 'Glycated Hemoglobin (HbA1c) 90-Day Glycemic Control Assay'
            : isTeletestHla
              ? 'HLA-DQ2 / HLA-DQ8 Celiac Disease Genetic Susceptibility Screen'
              : (product.scientificName || product.chemical_name || product.genericName || 
                (isDiagnostic ? (product.name || product.canonicalName || 'Diagnostic Laboratory Test Panel') : (isPt141 ? 'Bremelanotide' : (product.canonicalName || product.name || ''))));

  const targetReceptor = isTeletestHtma
    ? 'Inductively Coupled Plasma Mass Spectrometry (ICP-MS/MS) / 33 Heavy Metal & Mineral Cellular Biomarker Spectrum'
    : isBloodoNad
      ? 'Liquid Chromatography Tandem Mass Spectrometry (UHPLC-MS/MS) / Intracellular Sirtuin-Active NAD+ Pool'
      : isBloodoCortisol
        ? 'LC-MS/MS Diurnal Adrenal Cortisol & Circadian Rhythms'
        : ((isEs && (product.targetSystem_es || product.mechanism_of_action_es)) || product.targetSystem || product.mechanism_of_action || 
          (isDiagnostic 
            ? (product.methodology || 'High-Resolution Clinical Mass Spectrometry & Validated Immunoassay Spectrum')
            : (isPt141 ? 'Central Melanocortin MC3R / MC4R Receptors' : 'Target Receptor / Biomolecular Pathway')));

  const pharmacologicalSummary = isTeletestHtma
    ? 'Hair tissue mineral analysis (HTMA) measures the accumulation and intracellular tissue balance of essential minerals and toxic heavy metals over the preceding 2–3 months. Accurately quantifies parts-per-million (ppm / µg/g) levels of 21 nutritional minerals, 12 environmental toxins (including lead, mercury, arsenic, and cadmium), and 10 critical physiological ratios assessing adrenal output, thyroid cellular sensitivity, and oxidative stress. Includes comprehensive analytical report with clinical interpretation across fatigue, autonomic balance, bone metabolism, and cellular detoxification.'
    : isBloodoNad
      ? 'CE-IVDR capillary dried blood spot (DBS) diagnostic test measuring total intracellular nicotinamide adenine dinucleotide (NAD+) pool in whole blood via tandem mass spectrometry (UHPLC-MS/MS) at accredited central clinical lab (LifeLab1, ISO 15189 certified). Accurately establishes biological baseline for cellular bioenergetics, sirtuin longevity activity, and clinical NAD+ supplementation titration.'
      : ((isEs && (product.clinical_overview_es || product.description_es || product.overview_summary_es)) || product.overview_summary || product.summary || product.clinical_overview || product.description || product.desc || 
        (isDiagnostic
          ? 'Clinical laboratory diagnostic kit for comprehensive biomarker quantification and metabolic profiling under certified European ISO 15189/17025 laboratory standards.'
          : (isPt141 ? 'Synthetic cyclic heptapeptide analogue of alpha-melanocyte-stimulating hormone (α-MSH). Acts centrally across the blood-brain barrier to stimulate hypothalamic melanocortin receptors (primarily MC3R and MC4R), promoting dopamine release in the medial preoptic area to restore sexual desire and arousal without vascular dependency.' : 'Authoritative pharmaceutical technical profile and clinical reference data for therapeutic peptides.')));

  const fdaStatusObj = getFdaPeptideStatus(product.slug || product.canonicalName || product.name || '');
  const rawRef = product.referenceBrand 
    ? `${product.referenceBrand}${product.referenceApprovalYear ? ` (Approved ${product.referenceApprovalYear})` : ''}` 
    : (isDiagnostic 
        ? (isTeletestHtma
            ? 'CE-IVD In Vitro Diagnostic Medical Device (EU IVDR 2017/746 Compliant) · ISO 17025:2017 Accredited Laboratory'
            : 'CE-IVD In Vitro Diagnostic Medical Device (EU IVDR 2017/746 Compliant) · ISO 15189:2022 Accredited') 
        : (fdaStatusObj?.referenceBrand || (isPt141 ? 'Vyleesi® (bremelanotide injection 1.75 mg/0.3 mL, NDA 210583, FDA Approved June 2019)' : null)));
  const fdaRefProduct = rawRef && String(rawRef).trim().length > 0 ? String(rawRef).trim() : null;

  // Note: product.category is intentionally excluded — it stores type ('peptide'), not a clinical indication.
  const defaultIndication = isTeletestHtma
    ? '33 Toxic Heavy Metals, Nutritional Trace Minerals & 10 Critical Metabolic Ratios'
    : isBloodoNad
      ? 'Intracellular NAD+ Bioenergetics, Mitochondrial Longevity & Supplementation Titration'
      : (isDiagnostic
          ? (product.primaryIndication || product.indication || 'Targeted Multi-Omic & Metabolic Biomarker Profiling')
          : isPt141
            ? (isEs ? 'Trastorno del Deseo Sexual Hipoactivo (TDSH) y Disfunción Eréctil No Vascular' : 'Hypoactive Sexual Desire Disorder (HSDD) & Non-vascular Erectile Dysfunction')
            : ((isEs && (product.objective_es || product.primaryIndication_es || product.targetSystem_es)) || product.primaryIndication || product.indication || product.objective || product.targetSystem || product.clinicalCategory || (isEs ? 'Optimización Fisiológica y Celular Dirigida' : 'Targeted Physiological & Cellular Optimization')));

  const defaultRoute = isTeletestHtma
    ? 'Proximal Scalp Hair (0.25 g, root cut, untreated/unbleached)'
    : (isDiagnostic
        ? (product.sampleType || 'Capillary Whole Blood / Dried Blood Spot (Whatman 903 Card)')
        : isSpray
          ? (isEs ? 'Intranasal Mucosa (Spray dosificado sin aguja, 1–2 pulverizaciones/fosa)' : 'Intranasal Mucosal (Metered needle-free spray, 1–2 sprays per nostril)')
          : isSublingual
            ? (isEs ? 'Sublingual (Mantener gotas bajo la lengua 60–90 s antes de tragar)' : 'Sublingual (Drops held under tongue for 60–90 seconds prior to swallowing)')
            : isPen
              ? (isEs ? 'Inyección subcutánea con pluma multidosis calibrada (abdomen o muslo anterolateral)' : 'Subcutaneous injection via calibrated multi-dose pen (lower abdomen or anterolateral thigh)')
              : (isEs ? 'Inyección subcutánea (abdomen a ≥ 5 cm del ombligo, muslo o brazo)' : 'Subcutaneous injection (lower abdomen or anterolateral thigh)'));

  const resolvedHalfLife =
    product.eliminationHalfLife ||
    product.halfLife ||
    product.pharmacokinetics?.half_life ||
    product.molecular?.halfLife ||
    product.scientificData?.halfLife ||
    null;

  const structuredPkParts = [];
  if (resolvedHalfLife) structuredPkParts.push(`t½: ${resolvedHalfLife}`);
  if (product.pharmacokinetics?.tmax) structuredPkParts.push(`Tmax: ${product.pharmacokinetics.tmax}`);
  if (product.pharmacokinetics?.bioavailability) structuredPkParts.push(`${isEs ? 'Biodisponibilidad' : 'Bioavailability'}: ${product.pharmacokinetics.bioavailability}`);
  if (product.pharmacokinetics?.steady_state) structuredPkParts.push(`${isEs ? 'Estado estacionario' : 'Steady-state'}: ${product.pharmacokinetics.steady_state}`);
  const structuredPkSummary = structuredPkParts.length > 0 ? structuredPkParts.join(' · ') : null;

  const defaultPk = isTeletestHtma
    ? 'Analytical Precision: ICP-MS/MS (ISO 17025 Accredited) · Turnaround: 7–10 Business Days'
    : (isDiagnostic
        ? (isBloodoNad ? 'Analytical Precision: UHPLC-MS/MS (CV ≤ 6.6% CE-IVD) · Turnaround: 3–5 Business Days' : 'Analytical Precision: ISO 15189 / 17025 Accredited · Turnaround: 5–7 Business Days')
        : isPt141
          ? 'Tmax: 45–60 min • Terminal t½: ~2.7 hours • On-demand duration: 8–12 hours'
          : ((isEs && product.pharmacokineticsSummary_es) || product.pharmacokineticsSummary || structuredPkSummary || (isEs ? 'Consultar monografía farmacocinética en la pestaña Referencias' : 'Refer to peer-reviewed pharmacokinetic monograph under References')));

  const defaultDosing = isTeletestHtma
    ? 'Collect 0.25 g proximal scalp hair (first 3 cm from scalp); avoid medicated shampoos for 48h prior'
    : (isDiagnostic
        ? 'Collect early morning fasting specimen (8–12h water only) prior to therapeutic interventions'
        : isPt141
          ? (isEs ? 'Administrar al menos 45 minutos antes de la actividad (máx. 1 dosis/24h, máx. 8/mes)' : 'Administer at least 45 minutes prior to anticipated activity (max 1 dose/24h, max 8 doses/month)')
          : ((isEs && (product.clinicalDosingWindow_es || product.missedDoseRule_es)) || product.clinicalDosingWindow || product.missedDoseRule || (isSpray ? (isEs ? 'Administración matutina diaria o pauta dividida según criterio médico' : 'Daily morning administration or split protocol as directed by physician') : (isEs ? 'Seguir protocolo clínico médico y pauta de titulación' : 'Follow physician clinical protocol and titration guidelines'))));

  const clinicalConsiderations = [
    {
      label: isDiagnostic ? 'Diagnostic Target / Biomarkers' : tM.primaryIndicationLbl,
      value: defaultIndication,
      icon: Target
    },
    {
      label: isDiagnostic ? 'Specimen Collection Matrix' : tM.adminRouteLbl,
      value: defaultRoute,
      icon: isDiagnostic ? Microscope : Syringe
    },
    {
      label: isDiagnostic ? 'Analytical Methodology & Precision' : tM.pkLbl,
      value: defaultPk,
      icon: Clock
    },
    {
      label: isDiagnostic ? 'Patient Preparation & Sampling' : tM.dosingWindowLbl,
      value: defaultDosing,
      icon: Activity
    }
  ];

  const [formatFilter, setFormatFilter] = useState('all');

  const handleRowClick = (row) => {
    triggerHaptic('selection');
    if (onSelectVariant) {
      onSelectVariant({
        strengthId: row.strengthId,
        formatId: row.formatId,
        supplierId: row.supplierId,
        strengthName: row.strengthMg
      });
    }
  };

  const presentationColumns = useMemo(() => {
    if (isDiagnostic) {
      return [
        {
          header: 'Panel / Test Variant',
          field: 'strengthMg',
          width: '28%',
          render: (row) => {
            const rawVal = String(row.strengthMg || '');
            const val = (isTeletestHtma || /htma|mineral/i.test(rawVal))
              ? '1 Complete 33 Mineral & Toxic Element Profile + Functional Assessment'
              : /perfil|analítico/i.test(rawVal)
                ? '1 Complete Clinical Analytical Profile + Functional Assessment'
                : rawVal;
            return (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 800, color: '#003666', fontSize: '0.86rem' }}>
                  {val}
                </span>
                {row.isCurrentlyActive ? (
                  <span style={{
                    background: '#ecfdf5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px'
                  }}>
                    Active ✓
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRowClick(row);
                    }}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Set Active
                  </button>
                )}
              </div>
            );
          }
        },
        {
          header: 'Format',
          field: 'format',
          width: '18%',
          render: (row) => <span style={{ color: '#475569', fontWeight: 600 }}>{row.format || 'Diagnostic Kit'}</span>
        },
        {
          header: 'Specimen Matrix',
          field: 'recommendedDiluent',
          width: '20%',
          render: (row) => <span style={{ color: '#0284c7', fontWeight: 700 }}>{row.recommendedDiluent}</span>
        },
        {
          header: 'Methodology & Tech',
          field: 'concentrationMgMl',
          width: '18%',
          render: (row) => <span style={{ color: '#003666', fontWeight: 750 }}>{row.concentrationMgMl}</span>
        },
        {
          header: 'Lab & Turnaround',
          field: 'route',
          width: '16%',
          render: (row) => (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '0.70rem',
              fontWeight: 750,
              background: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #bfdbfe',
              whiteSpace: 'nowrap'
            }}>
              🔬 {row.route}
            </span>
          )
        }
      ];
    }

    return [
      {
        header: 'Strength',
        field: 'strengthMg',
        width: '20%',
        render: (row) => {
          const val = String(row.strengthMg || '');
          const displayDose = val.toLowerCase().includes('mg') || val.toLowerCase().includes('mcg') || val.toLowerCase().includes('g') ? val : `${val} mg`;
          return (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontWeight: 850, color: '#003666', fontFamily: 'monospace', fontSize: '0.90rem' }}>
                {displayDose}
              </span>
              {row.isCurrentlyActive ? (
                <span style={{
                  background: '#ecfdf5',
                  color: '#065f46',
                  border: '1px solid #a7f3d0',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px'
                }}>
                  Active ✓
                </span>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRowClick(row);
                  }}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    color: '#475569',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#003666';
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.borderColor = '#003666';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f8fafc';
                    e.currentTarget.style.color = '#475569';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                  }}
                >
                  Set Active
                </button>
              )}
            </div>
          );
        }
      },
      {
        header: 'Format',
        field: 'format',
        width: '20%',
        render: (row) => <span style={{ color: '#475569', fontWeight: 600 }}>{row.format}</span>
      },
      {
        header: 'Vehicle / Diluent',
        field: 'recommendedDiluent',
        width: '24%',
        render: (row) => <span style={{ color: '#0284c7', fontWeight: 700 }}>{row.recommendedDiluent}</span>
      },
      {
        header: 'Concentration / Volume',
        field: 'concentrationMgMl',
        width: '18%',
        render: (row) => <span style={{ color: '#003666', fontWeight: 750 }}>{row.concentrationMgMl}</span>
      },
      {
        header: 'Route & Delivery',
        field: 'route',
        width: '18%',
        render: (row) => {
          const r = String(row.route || row.format || '').toLowerCase();
          const isSpray = r.includes('nasal') || r.includes('spray');
          const isPen = r.includes('pen');
          const isOral = r.includes('oral') || r.includes('capsule');
          return (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '0.70rem',
              fontWeight: 750,
              background: isSpray ? '#fdf4ff' : isPen ? '#eff6ff' : isOral ? '#fffbeb' : '#f0fdf4',
              color: isSpray ? '#86198f' : isPen ? '#1d4ed8' : isOral ? '#b45309' : '#166534',
              border: isSpray ? '1px solid #f0abfc' : isPen ? '1px solid #bfdbfe' : isOral ? '1px solid #fde68a' : '1px solid #bbf7d0',
              whiteSpace: 'nowrap'
            }}>
              {isSpray ? '👃 Intranasal' : isPen ? '💉 SubQ Pen' : isOral ? '💊 Oral Solid' : '🧪 SubQ Injection'}
            </span>
          );
        }
      }
    ];
  }, [isDiagnostic, handleRowClick]);

  const normSelectedStrength = String(selectedStrength?.name || selectedStrength?.dosage || selectedStrength?.id || '').toLowerCase().replace(/[-_\s]+/g, '');

  const presentationData = (presentationMatrixRows && presentationMatrixRows.length > 0)
    ? presentationMatrixRows.map((row, idx) => {
        const rowNorm = String(row.strengthMg || row.strengthName || row.strengthId || '').toLowerCase().replace(/[-_\s]+/g, '');
        const isCurrentlyActive = Boolean(
          (normSelectedStrength && (rowNorm === normSelectedStrength || rowNorm.includes(normSelectedStrength) || normSelectedStrength.includes(rowNorm) || row.strengthId === selectedStrength?.id)) ||
          row.isCurrentlyActive ||
          (isDiagnostic && presentationMatrixRows.length === 1)
        );
        return {
          id: row.key || `row-${idx}`,
          formatId: isDiagnostic ? 'diagnostic_kit' : row.formatId,
          strengthId: row.strengthId,
          supplierId: row.supplierId,
          strengthMg: isTeletestHtma
            ? '1 Complete 33 Mineral & Toxic Element Profile + Functional Assessment'
            : (row.strengthName && /perfil|analítico/i.test(row.strengthName)
                ? '1 Complete Clinical Analytical Profile + Functional Assessment'
                : row.strengthName),
          format: isDiagnostic ? 'Diagnostic Specimen Collection Kit' : row.formatName,
          recommendedDiluent: isTeletestHtma
            ? 'Proximal Scalp Hair (0.25 g, root cut)'
            : isDiagnostic ? (product.sampleType || 'Capillary Whole Blood (DBS Whatman 903)') : row.diluentText,
          concentrationMgMl: isTeletestHtma
            ? 'ICP-MS/MS (Inductively Coupled Plasma Mass Spectrometry)'
            : isDiagnostic ? (product.methodology || 'GC-FID / FAME Chromatography') : row.concText,
          route: isTeletestHtma
            ? 'TeleTest Central Lab · 7–10 Business Days (ISO 17025)'
            : isDiagnostic ? 'LifeLab1 Central · 5–7 Business Days (ISO 15189)' : row.adminText,
          isCurrentlyActive,
          isDiagnostic,
          rawRow: row
        };
      })
    : (product.variants && product.variants.length > 0)
      ? product.variants.map((v, idx) => {
          const vFmt = String(v.format || v.presentation || '').toLowerCase();
          const isVial = !isDiagnostic && !vFmt.includes('spray') && !vFmt.includes('sublingual') && !vFmt.includes('pen');
          const isVialSpray = !isDiagnostic && (vFmt.includes('spray') || vFmt.includes('nasal'));
          const isVialSublingual = !isDiagnostic && (vFmt.includes('sublingual') || vFmt.includes('drop'));
          const isVialPen = !isDiagnostic && (vFmt.includes('pen') || vFmt.includes('cartridge'));
          const sprayVol = String(v.fill_volume || v.pack_size || v.name || v.id || '').match(/(\d+(?:\.\d+)?)\s*m[lL]/i)?.[1] || (String(v.dosage || v.dose).includes('30') ? '4' : '10');
          const sprayCount = Math.round(Number(sprayVol) / 0.1);
          return {
            id: v.id || `var-${idx}`,
            formatId: isDiagnostic ? 'diagnostic_kit' : (v.format || v.presentation),
            strengthId: v.id || v.strength,
            supplierId: v.supplierId || null,
            strengthMg: isTeletestHtma
              ? '1 Complete 33 Mineral & Toxic Element Profile + Functional Assessment'
              : (v.dosage || v.dose || v.strength || (isDiagnostic ? '1 Complete Clinical Analytical Profile' : 'Standard')),
            format: isDiagnostic ? 'Diagnostic Specimen Collection Kit' : isVialSpray ? 'Nasal Spray' : isVialSublingual ? 'Sublingual Dropper' : isVialPen ? 'Pre-filled Pen' : (v.format || 'Lyophilized vial'),
            recommendedDiluent: isTeletestHtma
              ? 'Proximal Scalp Hair (0.25 g, root cut)'
              : isDiagnostic ? (product.sampleType || 'Capillary Whole Blood (DBS Whatman 903)') : isVialSpray ? 'Pre-metered Intranasal Solution' : isVialSublingual ? 'Sublingual Vehicle' : isVialPen ? 'Pre-filled Solution' : '1.0–2.0 mL BAC Water',
            concentrationMgMl: isTeletestHtma
              ? 'ICP-MS/MS (Inductively Coupled Plasma Mass Spectrometry)'
              : isDiagnostic ? (product.methodology || 'GC-FID / FAME Chromatography') : isVialSpray ? `${sprayVol} mL (~${sprayCount} sprays)` : isVialPen ? '3.0 mL Pen' : '5.0 mg/mL',
            route: isTeletestHtma
              ? 'TeleTest Central Lab · 7–10 Business Days (ISO 17025)'
              : isDiagnostic ? 'LifeLab1 Central · 5–7 Business Days (ISO 15189)' : isVialSpray ? 'Intranasal (Needle-Free)' : isVialSublingual ? 'Sublingual' : isVialPen ? 'Subcutaneous Pen' : 'Subcutaneous',
            isCurrentlyActive: isDiagnostic || false,
            isDiagnostic
          };
        })
      : isDiagnostic
        ? [{
            id: 'test-kit-standard',
            formatId: 'diagnostic_kit',
            strengthMg: isTeletestHtma
              ? '1 Complete 33 Mineral & Toxic Element Profile + Functional Assessment'
              : 'Complete Diagnostic Panel',
            format: 'Diagnostic Specimen Collection Kit',
            recommendedDiluent: isTeletestHtma
              ? 'Proximal Scalp Hair (0.25 g, root cut)'
              : (product.sampleType || 'Capillary Whole Blood (DBS Whatman 903)'),
            concentrationMgMl: isTeletestHtma
              ? 'ICP-MS/MS (Inductively Coupled Plasma Mass Spectrometry)'
              : (product.methodology || 'GC-FID / FAME Chromatography'),
            route: isTeletestHtma
              ? 'TeleTest Central Lab · 7–10 Business Days (ISO 17025)'
              : 'LifeLab1 Central · 5–7 Business Days (ISO 15189)',
            isCurrentlyActive: true,
            isDiagnostic: true
          }]
        : STANDARD_PRESENTATIONS.map((row) => ({
            id: `strength-${row.strengthMg}`,
            formatId: 'vial',
            strengthMg: row.strengthMg,
            format: 'Standard Lyophilized Vial',
            recommendedDiluent: row.diluentText,
            concentrationMgMl: row.concText,
            route: 'Subcutaneous Injection',
            isCurrentlyActive: false,
            isDiagnostic: false
          }));

  const hasBulkApi = useMemo(() => {
    if (isDiagnostic) return false;
    return true; // Active peptide substances always provide the cross-navigation B2B bridge to their Bulk API Raw Monograph
  }, [isDiagnostic]);

  const clinicalAvailableFormats = useMemo(() => {
    return (availableFormats || []).filter(f => {
      const fid = String(f.id || f.name || '').toLowerCase();
      return !fid.includes('bulk') && !fid.includes('api');
    });
  }, [availableFormats]);

  const clinicalPresentationData = useMemo(() => {
    return presentationData.filter(r => {
      const fid = String(r.formatId || r.format || '').toLowerCase();
      const st = String(r.strengthMg || '').toLowerCase();
      return !fid.includes('bulk') && !fid.includes('api') && !st.includes('bulk');
    });
  }, [presentationData]);

  const hasVials = useMemo(() => {
    return clinicalPresentationData.some(r => {
      const f = String(r.formatId || r.format || '').toLowerCase();
      return f.includes('vial') || (!f.includes('pen') && !f.includes('spray') && !f.includes('sublingual') && !f.includes('oral'));
    });
  }, [clinicalPresentationData]);
  const allAreReadyToUse = clinicalPresentationData.length > 0 && !hasVials;

  const filteredPresentationData = useMemo(() => {
    if (formatFilter === 'all') return clinicalPresentationData;
    return clinicalPresentationData.filter(row => {
      const fId = String(row.formatId || row.format || '').toLowerCase();
      const target = formatFilter.toLowerCase();
      return fId.includes(target) || target.includes(fId);
    });
  }, [clinicalPresentationData, formatFilter]);

  return (
    <div className="pds-tab-content pds-overview-tab" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* ── A. Clinical Identity Card ── */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: '0.65rem',
          marginBottom: '1rem'
        }}>
          <h2 style={{
            margin: 0,
            fontSize: '0.92rem',
            fontWeight: 800,
            color: '#003666',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            {tM.secAIdentity}
          </h2>
          <span style={{
            fontSize: '0.70rem',
            fontWeight: 700,
            background: '#f1f5f9',
            color: '#475569',
            padding: '2px 8px',
            borderRadius: '4px'
          }}>
            {tM.authoritativeRecord}
          </span>
        </div>

        <div className="pds-clinical-identity-grid">
          <div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>
              {tM.genericNameLbl}
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              {genericName}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>
              {tM.targetReceptorLbl}
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 750, color: '#0284c7' }}>
              {targetReceptor}
            </div>
          </div>

          {fdaRefProduct && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>
                {tM.fdaRefFormulationLbl}
              </div>
              <div style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#1e40af',
                background: '#eff6ff',
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #bfdbfe'
              }}>
                {fdaRefProduct}
              </div>
            </div>
          )}
        </div>

        <div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>
            {tM.pharmSummaryLbl}
          </div>
          <p style={{
            margin: 0,
            fontSize: '0.85rem',
            lineHeight: 1.6,
            color: '#334155',
            background: '#f8fafc',
            padding: '10px 14px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0'
          }}>
            {pharmacologicalSummary}
          </p>
        </div>
      </section>

      {/* ── B. Available Presentations: ONE Compact Table (GCP Context-Aware Standard) ── */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: '0.65rem',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem'
        }}>
          <div>
            <h2 style={{
              margin: 0,
              fontSize: '0.92rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {isDiagnostic
                ? 'B. Diagnostic Specimen Requirements & Laboratory Parameters'
                : allAreReadyToUse ? tM.secBReadyToUse : tM.secBPresentations}
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#64748b' }}>
              {isDiagnostic
                ? 'Certified specimen matrix requirements, analytical methodology, and ISO 15189 turnaround times.'
                : allAreReadyToUse
                  ? tM.secBSubReady
                  : tM.secBSubRecon}
            </p>
          </div>

          <span style={{
            fontSize: '0.70rem',
            fontWeight: 700,
            background: isDiagnostic ? '#eff6ff' : allAreReadyToUse ? '#eff6ff' : '#f0fdf4',
            color: isDiagnostic ? '#1e40af' : allAreReadyToUse ? '#1e40af' : '#166534',
            border: isDiagnostic ? '1px solid #bfdbfe' : allAreReadyToUse ? '1px solid #bfdbfe' : '1px solid #bbf7d0',
            padding: '2px 8px',
            borderRadius: '4px'
          }}>
            {isDiagnostic ? 'ISO 15189:2022 Certified Lab' : allAreReadyToUse ? 'Pre-Formulated Sterile Solution' : 'ISO 11137 Sterile Lyophilized'}
          </span>
        </div>

        {/* Route / Presentation Fluid Segmented Filter Bar (GCP Standard) */}
        {clinicalAvailableFormats && clinicalAvailableFormats.length > 1 && (
          <div style={{
            marginBottom: '1rem',
            padding: '4px 6px',
            background: '#f1f5f9',
            border: '1px solid #e2e8f0',
            borderRadius: '8px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              scrollbarWidth: 'none',
              WebkitOverflowScrolling: 'touch'
            }}>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setFormatFilter('all');
                }}
                style={{
                  flex: '1 1 auto',
                  minWidth: 'fit-content',
                  whiteSpace: 'nowrap',
                  background: formatFilter === 'all' ? '#003666' : '#ffffff',
                  color: formatFilter === 'all' ? '#ffffff' : '#334155',
                  border: formatFilter === 'all' ? '1px solid #003666' : '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '0.74rem',
                  fontWeight: formatFilter === 'all' ? 800 : 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: formatFilter === 'all' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                }}
              >
                All Formats ({clinicalPresentationData.length})
              </button>
              {clinicalAvailableFormats.map(fmt => {
                const fId = fmt.id;
                const isSelected = formatFilter === fId;
                const isSpray = fId.includes('spray') || fId.includes('nasal');
                const isPen = fId.includes('pen') || fId.includes('cartridge');
                const isVial = fId.includes('vial');
                const count = clinicalPresentationData.filter(r => {
                  const rf = String(r.formatId || r.format || '').toLowerCase();
                  return rf.includes(fId.toLowerCase()) || fId.toLowerCase().includes(rf);
                }).length;
                return (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setFormatFilter(fId);
                    }}
                    style={{
                      flex: '1 1 auto',
                      minWidth: 'fit-content',
                      whiteSpace: 'nowrap',
                      background: isSelected ? '#003666' : '#ffffff',
                      color: isSelected ? '#ffffff' : '#334155',
                      border: isSelected ? '1px solid #003666' : '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      fontSize: '0.74rem',
                      fontWeight: isSelected ? 800 : 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    <span>{isSpray ? '👃' : isPen ? '💉' : isVial ? '🧪' : '💊'}</span>
                    <span>{fmt.name || fId}</span>
                    {count > 0 && (
                      <span style={{
                        opacity: isSelected ? 0.95 : 0.75,
                        fontSize: '0.68rem',
                        background: isSelected ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
                        color: isSelected ? '#ffffff' : '#475569',
                        padding: '1px 5px',
                        borderRadius: '10px',
                        fontWeight: 700
                      }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Unified DataTable Component */}
        <DataTable
          columns={presentationColumns}
          data={filteredPresentationData}
          keyField="id"
          hideExpandColumn
          showPagination={filteredPresentationData.length > 10}
          onRowClick={handleRowClick}
          mobileCardComponent={PresentationStrengthCard}
        />

        {/* B2B Pharmaceutical API / Raw Material Monograph Link */}
        {hasBulkApi && (
          <div style={{
            marginTop: '1rem',
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderLeft: '4px solid #003666',
            borderRadius: '8px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 260 }}>
              <div style={{
                width: 34,
                height: 34,
                borderRadius: '6px',
                background: '#e0e7ff',
                color: '#3730a3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <FlaskConical size={18} />
              </div>
              <div>
                <div style={{ fontSize: '0.80rem', fontWeight: 700, color: '#0f172a' }}>
                  {currentLang === 'es' ? 'Materia Prima Grado Farmacéutico (Bulk API)' : 'Pharmaceutical-Grade Bulk API & Raw Material'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                  {currentLang === 'es'
                    ? 'Disponible en lotes de 10g a 1kg con CoA analítico completo para Farmacias Formuladoras y CDMOs.'
                    : 'Available in 10g to 1kg batches with complete analytical CoA and DMF dossier for Compounding Pharmacies & CDMOs.'}
                </div>
              </div>
            </div>

            <a
              href={`/raw/${resolvedSlug}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                background: '#003666',
                color: '#ffffff',
                borderRadius: '6px',
                fontSize: '0.74rem',
                fontWeight: 700,
                textDecoration: 'none',
                transition: 'background 0.15s ease'
              }}
            >
              <span>{currentLang === 'es' ? 'Ver Monografía API' : 'View API Monograph'}</span>
              <ArrowUpRight size={13} />
            </a>
          </div>
        )}
      </section>

      {/* ── C. Key Clinical Considerations & CTA ── */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: '0.65rem',
          marginBottom: '1rem'
        }}>
          <h2 style={{
            margin: 0,
            fontSize: '0.92rem',
            fontWeight: 800,
            color: '#003666',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            {tM.secCConsiderations}
          </h2>
          <span style={{ fontSize: '0.70rem', color: '#64748b' }}>
            {tM.detailedLitNote}
          </span>
        </div>

        {/* Balanced 2x2 Grid (Desktop) and 1-Column (Mobile) */}
        <div className="pds-clinical-considerations-grid">
          {clinicalConsiderations.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="pds-consideration-card">
                <div style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  padding: '7px',
                  borderRadius: '6px',
                  marginTop: '1px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Icon size={16} color="#003666" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.06em', marginBottom: '3px' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.45 }}>
                    {item.value}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Practical Clinical Management (Drug Interactions, Missed Dose, Labs, Adverse Events) */}
        {!isDiagnostic && (product.missedDoseRule || (Array.isArray(product.drugInteractions) && product.drugInteractions.length > 0) || product.adverseEffects || (Array.isArray(product.recommendedLabs) && product.recommendedLabs.length > 0)) && (() => {
          const interactionsList = (isEs && Array.isArray(product.drugInteractions_es) && product.drugInteractions_es.length > 0)
            ? product.drugInteractions_es
            : product.drugInteractions;
          const adverseObj = (isEs && product.adverseEffects_es) ? product.adverseEffects_es : product.adverseEffects;
          const labsList = (isEs && Array.isArray(product.recommendedLabs_es) && product.recommendedLabs_es.length > 0)
            ? product.recommendedLabs_es
            : product.recommendedLabs;

          return (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '0.85rem',
              marginTop: '1rem',
              marginBottom: '1rem'
            }}>
              {Array.isArray(interactionsList) && interactionsList.length > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '0.85rem 1rem' }}>
                  <div style={{ fontSize: '0.70rem', fontWeight: 800, textTransform: 'uppercase', color: '#92400e', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    {tM.drugInteractionsTitle}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.76rem', color: '#78350f', lineHeight: 1.45 }}>
                    {interactionsList.map((inter, i) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{inter}</li>
                    ))}
                  </ul>
                </div>
              )}

              {adverseObj && Array.isArray(adverseObj.veryCommon) && adverseObj.veryCommon.length > 0 && (
                <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.85rem 1rem' }}>
                  <div style={{ fontSize: '0.70rem', fontWeight: 800, textTransform: 'uppercase', color: '#334155', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    {tM.expectedEffectsTitle}
                  </div>
                  <p style={{ margin: '0 0 6px 0', fontSize: '0.75rem', color: '#334155', lineHeight: 1.45 }}>
                    <strong>{tM.commonGt10}</strong> {adverseObj.veryCommon.join(', ')}.
                  </p>
                  {Array.isArray(adverseObj.common) && adverseObj.common.length > 0 && (
                    <p style={{ margin: 0, fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>
                      <strong>{tM.alsoReported}</strong> {adverseObj.common.join(', ')}. {tM.mitigationTip}
                    </p>
                  )}
                </div>
              )}

              {adverseObj && Array.isArray(adverseObj.seriousWarnings) && adverseObj.seriousWarnings.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderLeft: '4px solid #dc2626', borderRadius: '8px', padding: '0.85rem 1rem' }}>
                  <div style={{ fontSize: '0.70rem', fontWeight: 800, textTransform: 'uppercase', color: '#991b1b', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    {tM.redFlagsTitle}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.75rem', color: '#991b1b', lineHeight: 1.45 }}>
                    {adverseObj.seriousWarnings.map((warn, i) => (
                      <li key={i} style={{ marginBottom: '3px' }}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(labsList) && labsList.length > 0 && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.85rem 1rem' }}>
                  <div style={{ fontSize: '0.70rem', fontWeight: 800, textTransform: 'uppercase', color: '#003666', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    {tM.labMonitoringTitle}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.76rem', color: '#334155', lineHeight: 1.45 }}>
                    {labsList.map((lab, i) => (
                      <li key={i} style={{ marginBottom: '3px' }}>{lab}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })()}

        {/* Primary Workspace Handoff CTA */}
        <div style={{
          background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)',
          border: '1px solid #bbf7d0',
          borderRadius: '8px',
          padding: '1rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 850, color: '#003666', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={16} color="#0284c7" />
              <span>{isDiagnostic ? 'Ready to review diagnostic protocols & interpretation guidelines?' : tM.readyProtocolsTitle}</span>
            </div>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.76rem', color: '#475569' }}>
              {isDiagnostic
                ? 'Switch into the clinical protocol workspace to review specimen collection protocols, clinical cutoff ranges, and interpretation algorithms.'
                : tM.readyProtocolsSub}
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToProtocols}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#003666',
              color: '#ffffff',
              border: 'none',
              padding: '8px 18px',
              borderRadius: '6px',
              fontSize: '0.82rem',
              fontWeight: 750,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 54, 102, 0.2)',
              transition: 'all 0.15s ease'
            }}
          >
            <span>{isDiagnostic ? 'Explore Diagnostic Protocols' : tM.exploreProtocolsBtn}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
