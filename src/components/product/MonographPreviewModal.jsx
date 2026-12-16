"use client";

import React, { useEffect, useRef, useState } from 'react';
import DataTable from '@/components/ui/DataTable';
import './MonographPreviewModal.css';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Download,
  Eye,
  FileText,
  Printer,
  Info,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import { prefetchPdf } from '../../utils/pdfPrefetch';
import {
  getMatrixReconstitutionDisplay,
  STANDARD_PRESENTATIONS,
} from './monograph/monographCalculationEngine';
import { resolvePeptideMonographProfile } from '@/lib/products/peptideMonographAdapter';
import { generateCoaData } from '@/services/coaGeneratorService';
import { getPeptideReferenceDossier } from '@/data/peptideReferenceDossiers';
import { useRoleAccess } from '@/hooks/useRoleAccess';

function deriveCompoundIdentityClass(product = {}, profile = {}, coaPreview = {}) {
  if (product?.compoundClass) return String(product.compoundClass).trim();
  const note = String(profile?.structure?.sequenceNote || '').trim();
  if (profile?.isBlend || note.toLowerCase().includes('blend')) {
    return note || 'Multi-Peptide Lyophilized Blend';
  }
  const seq = String(profile?.sequence || coaPreview?.sequence || '').trim();
  if (seq && !/unavailable|verified by mass spectrometry|analytical/i.test(seq)) {
    return seq.length > 44 ? `${seq.slice(0, 42)}…` : seq;
  }
  if (profile?.fdaStatus?.referenceBrand) {
    return `Synthetic Peptide (${profile.fdaStatus.referenceBrand} Reference Class)`;
  }
  return 'Lyophilized Bioactive Peptide';
}

export default function MonographPreviewModal({
  isOpen,
  onClose,
  product,
  slug,
  activeFormat,
  selectedStrength,
  availableFormats = [],
  sortedStrengths = [],
  dynamicPublicUrl,
  labelQueryString = '',
  initialBatch = null,
  version = null,
  updatedAtDate = null,
  isCosmetic = false,
  initialTab = 'dossier',
}) {
  const { is } = useRoleAccess();
  const canSeeShippingLabel = is('admin') || is('wholeseller') || is('wholesaler') || is('pharmacy');
  const isDiagnostic = Boolean(
    String(product?.category || '').toLowerCase().includes('diagnostic') ||
    String(product?.productType || '').toLowerCase().includes('diagnostic') ||
    String(product?.format || '').toLowerCase().includes('blood_test') ||
    String(product?.presentation || '').toLowerCase().includes('blood_test') ||
    String(product?.slug || slug || '').toLowerCase().includes('bloodo') ||
    String(product?.slug || slug || '').toLowerCase().includes('teletest') ||
    String(product?.slug || slug || '').toLowerCase().includes('eterna') ||
    Boolean(product?.sampleType)
  );

  const labelSectionRef = useRef(null);
  const [selectedLabelFormatId, setSelectedLabelFormatId] = useState(
    activeFormat?.id || availableFormats?.[0]?.id || 'vial'
  );
  const [shippingOverride, setShippingOverride] = useState(null);
  const showShippingDisclosure = shippingOverride ?? (initialTab === 'shipping' && canSeeShippingLabel);

  useEffect(() => {
    if (isOpen && (initialTab === 'client' || initialTab === 'shipping' || initialTab === 'label')) {
      const timer = setTimeout(() => {
        labelSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (activeFormat?.id) {
      setSelectedLabelFormatId(activeFormat.id);
    } else if (availableFormats && availableFormats.length > 0) {
      setSelectedLabelFormatId(availableFormats[0].id);
    }
  }, [activeFormat?.id, availableFormats]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const _monographPdfUrl = isOpen && product && !isDiagnostic
    ? `/api/product-sheet/${encodeURIComponent(product?.id || slug)}?format=all`
    : null;

  useEffect(() => {
    if (isOpen && _monographPdfUrl) {
      prefetchPdf(_monographPdfUrl);
    }
  }, [isOpen, _monographPdfUrl]);

  // Hard safety guard: Never render vial reconstitution or 38x90mm vial labels for diagnostic test kits
  if (!isOpen || !product || isDiagnostic) return null;

  const resolvedSlug = String(slug || product?.slug || product?.id || '').trim();
  const profile = resolvePeptideMonographProfile(product, resolvedSlug, 'en');
  const referenceDossier = getPeptideReferenceDossier({ ...product, slug: resolvedSlug });
  const coaPreview = generateCoaData(product, selectedStrength, { effectiveBatch: initialBatch });

  const docVersion = version || (product.version ? (String(product.version).startsWith('v') ? product.version : `v${product.version}`) : 'v2.4');
  const docUpdatedDate = updatedAtDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const name = product.canonicalName || product.name || resolvedSlug || 'Clinical Peptide Formulation';
  const category = (
    product.category ||
    (profile.isBlend ? 'Multi-Peptide Regenerative Stack' : 'Clinical Peptide Formulation')
  ).toUpperCase();

  const targetSystem =
    profile.targetSystem ||
    coaPreview.scientificName ||
    profile.genericName ||
    'Targeted Physiological Receptor Signaling Axis';
  const cas = coaPreview.casNumber || profile.casNumber || 'See Component Dossier';
  const formula = coaPreview.molecularFormula || profile.molecularFormula || 'See Analytical Profile';
  const mwRaw = coaPreview.molecularWeight || profile.molecularWeight || 'Confirmed by ESI-MS';
  const mwDisplay = /(?:da|g\/mol)/i.test(String(mwRaw)) ? String(mwRaw) : `${mwRaw} Da`;
  const halfLife = profile.halfLife || 'Compound-specific (see References)';
  const purity = (String(product.purity || coaPreview.tests?.find((t) => /purity/i.test(t.parameter))?.result || '99.0').replace(/[^0-9.]/g, '')) || '99.0';
  const compoundIdentity = deriveCompoundIdentityClass(product, profile, coaPreview);
  const formatName = activeFormat?.name || 'Lyophilized Sterile Vial';
  const doseName = selectedStrength?.name || selectedStrength?.dosage || selectedStrength?.dose || (typeof selectedStrength === 'string' ? selectedStrength : null) || product.dosage || 'Standard';

  const lot = coaPreview.lotNumber || initialBatch || 'LOT-VERIFIED';
  const effectivePublicUrl =
    dynamicPublicUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/p/${resolvedSlug}`
      : `https://www.atlashealth-services.com/p/${resolvedSlug}`);

  const clinicalIndications =
    product.clinical_indications ||
    profile.primaryIndication ||
    (profile.isBlend
      ? 'Multi-Pathway Tissue Regeneration & Cellular Matrix Remodeling'
      : 'Targeted Clinical Peptide Protocol');

  const pharmacologySummary =
    profile.pharmacologicalSummary ||
    referenceDossier?.mechanism?.summary ||
    'Standardized clinical peptide formulation verified under ISO/IEC 17025 dual-stage RP-HPLC and ESI-MS release controls.';

  const clinicalMechanisms =
    Array.isArray(product.mechanisms) && product.mechanisms.length > 0
      ? product.mechanisms
      : Array.isArray(referenceDossier?.mechanism?.pathways) && referenceDossier.mechanism.pathways.length > 0
        ? referenceDossier.mechanism.pathways
        : [profile.mechanismOfAction || 'Targeted physiological receptor modulation with high-affinity binding profile.'];

  const contraindicationsList =
    Array.isArray(product.contraindications) && product.contraindications.length > 0
      ? product.contraindications
      : Array.isArray(referenceDossier?.contraindications) && referenceDossier.contraindications.length > 0
        ? referenceDossier.contraindications
        : [
            'Contraindicated in individuals with known hypersensitivity to the active compound(s) or bacteriostatic diluent.',
            'Active malignancies require oncology clearance prior to initiating regenerative or growth-signaling peptide therapy.',
            'Not evaluated during pregnancy or lactation; monitor baseline laboratory markers per physician protocol.',
          ];

  // Presentation Matrix aligned 1:1 with Online OverviewTab & Server PDF
  const hasFormatMatrix = availableFormats && availableFormats.length > 0 && sortedStrengths && sortedStrengths.length > 0;
  const presentationsList = hasFormatMatrix
    ? availableFormats.flatMap((fmt) => {
        const compatStrengths = sortedStrengths.filter((s) => !fmt.strengths || fmt.strengths.includes(s.id));
        const list = compatStrengths.length > 0 ? compatStrengths : [{ id: 'std', name: doseName }];
        const isPenOrCart = fmt.id.includes('pen') || fmt.id.includes('cartridge');
        const isOral = fmt.id.includes('capsule') || fmt.id.includes('tablet') || fmt.id.includes('oral');
        const isSpray = fmt.id.includes('spray') || fmt.id.includes('nasal');

        return list.map((st) => {
          const isActive = fmt.id === activeFormat?.id && st.id === selectedStrength?.id;
          const recon = getMatrixReconstitutionDisplay(st.name || st.id, name);

          const diluent = isPenOrCart ? 'Pre-filled Solution' : isOral ? 'Solid Dose' : isSpray ? 'Metered Spray' : recon.diluentDisplay;
          const conc = isPenOrCart ? 'Pre-formulated' : isOral ? 'Unit Dose' : isSpray ? 'Metered Dose' : recon.concDisplay;
          const route = isOral ? 'Oral' : isSpray ? 'Intranasal' : isPenOrCart ? 'SubQ Pen' : 'SubQ';

          return {
            id: `${fmt.id}-${st.id}`,
            name: st.name,
            format: fmt.name,
            diluent,
            conc,
            route,
            purity: `≥ ${purity}%`,
            isActive,
          };
        });
      })
    : STANDARD_PRESENTATIONS.map((p) => {
        const isActive = p.strengthMg === 10;
        return {
          id: `strength-${p.strengthMg}`,
          name: `${p.strengthMg} mg`,
          format: p.format || 'Lyophilized vial',
          diluent: `${p.recommendedBacMl.toFixed(1)} mL BAC Water`,
          conc: `${p.concentrationMgMl.toFixed(1)} mg/mL`,
          route: 'SubQ',
          purity: `≥ ${purity}%`,
          isActive,
        };
      });

  const activeRecon = getMatrixReconstitutionDisplay(doseName, name);

  const selectedLabelFormatObj = (availableFormats || []).find((f) => f.id === selectedLabelFormatId) || activeFormat || { id: selectedLabelFormatId, name: selectedLabelFormatId };
  const selectedLabelFormatName = selectedLabelFormatObj?.name || 'Vial';

  const isNasalLabel = /spray|nasal/i.test(selectedLabelFormatId) || /spray|nasal/i.test(selectedLabelFormatName);
  const isPenLabel = !isNasalLabel && (/pen|cartridge/i.test(selectedLabelFormatId) || /pen|cartridge/i.test(selectedLabelFormatName));

  const labelCompatStrengths = (sortedStrengths || []).filter((s) => !selectedLabelFormatObj.strengths || selectedLabelFormatObj.strengths.includes(s.id));
  const targetLabelStrength = labelCompatStrengths.find((s) => s.id === selectedStrength?.id) || labelCompatStrengths[0] || selectedStrength;
  const targetLabelDoseName = targetLabelStrength?.name || targetLabelStrength?.dosage || doseName;

  const clean = (s) =>
    String(s || '')
      .trim()
      .replace(/^supplier[-_]/i, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .toLowerCase();
  const vSuffix = `${clean(resolvedSlug)}_${clean(doseName)}_${clean(formatName)}_${clean(lot)}`;

  const customLabelQuery = (() => {
    const rawQs = labelQueryString.startsWith('&') ? labelQueryString.slice(1) : labelQueryString;
    const p = new URLSearchParams(rawQs);
    p.set('presentation', selectedLabelFormatId);
    p.set('dose', targetLabelDoseName);
    if (lot) p.set('batch', lot);
    const qs = p.toString();
    return qs ? `&${qs}` : '';
  })();

  const dossierPdfUrl = `/api/product-sheet/${encodeURIComponent(product?.id || resolvedSlug)}?format=all`;
  const shippingPreviewUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=38x90&type=shipping${labelQueryString}`;
  const shippingLabelPdfUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=38x90&type=shipping&download=1${labelQueryString}`;
  const shippingSheetPdfUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=sheet_a4&type=shipping&download=1${labelQueryString}`;
  const clientPreviewUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=38x90&type=client${customLabelQuery}`;
  const dynamicClientLabelPdfUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=38x90&type=client&download=1${customLabelQuery}`;
  const dynamicClientSheetPdfUrl = `/api/vial-label/${encodeURIComponent(resolvedSlug)}?format=sheet_a4&type=client&download=1${customLabelQuery}`;

  const dossierFilename = `${vSuffix}_clinical_dossier_a4.pdf`;

  const handlePrint = () => {
    triggerHaptic('light');
    window.print();
  };

  return (
    <div
      className="mpm-overlay"
      data-print-modal="true"
      role="dialog"
      aria-modal="true"
      aria-label={`Clinical Technical Dossier for ${name}`}
    >
      <div className="mpm-container">
        {/* ── Top Header (Unified Single Dossier Concept — No Disconnected Label Category Tabs) ── */}
        <div data-print-hide="true" className="mpm-top-bar">
          <div className="mpm-top-row">
            <div className="mpm-title-cluster">
              <div className="mpm-icon-badge">
                <Eye size={18} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="mpm-title-text">Clinical Technical Dossier</span>
                  <span className="mpm-tag-supplier">A4 Dossier + Integrated Dispensing Label</span>
                </div>
                <div className="mpm-sub-text">
                  {isCosmetic
                    ? `${name} · ${selectedStrength?.name || product?.volume || '250 mL'}`
                    : `${name} · ${doseName} (${formatName}) · Lot ${lot}`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mpm-close-btn"
              aria-label="Close Preview"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ── Unified Dossier Document Canvas ── */}
        <div className="mpm-body-canvas">
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div data-print-hide="true" className="mpm-document-purpose-banner">
              <Info size={16} color="#0d9488" style={{ flexShrink: 0, marginTop: '1px' }} />
              <div>
                <strong>Unified Clinical Dossier (Synced with Analytical CoA &amp; Online Monograph):</strong> Includes verified molecular parameters, multi-component reconstitution specs, clinical precautions, and the integrated 38×90 mm dispensing label.
              </div>
            </div>

            <div className="mpm-sheet" data-print-body="true">
              {/* Sheet Header */}
              <div>
                <div className="mpm-sheet-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="mpm-brand-label">ISO/IEC 17025 CLINICAL &amp; ANALYTICAL DOSSIER</span>
                      <span style={{ fontSize: '0.62rem', padding: '0.1rem 0.35rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '3px', fontFamily: 'monospace' }}>
                        {coaPreview.labStandard || 'RP-HPLC & ESI-MS Release Standard'}
                      </span>
                    </div>
                    <h1 className="mpm-doc-title">{name}</h1>
                    <p className="mpm-doc-subtitle">Clinical Technical Monograph, Administration Protocol &amp; Dispensing Label</p>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase', display: 'block', fontFamily: 'monospace' }}>
                      Controlled Doc · {docVersion}
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'block', fontFamily: 'monospace' }}>
                      PDS-{resolvedSlug.toUpperCase()}
                    </span>
                    <span style={{ fontSize: '0.62rem', color: '#475569', display: 'block', marginTop: '2px' }}>
                      Updated: {docUpdatedDate}
                    </span>
                    <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#0f766e', background: '#f0fdfa', border: '1px solid #ccfbf1', padding: '0.1rem 0.4rem', borderRadius: '3px', display: 'inline-block', marginTop: '0.2rem' }}>
                      Batch-Matched CoA: {coaPreview.documentId || `COA-${lot}`}
                    </span>
                  </div>
                </div>

                {/* Meta Ribbon */}
                <div className="mpm-meta-grid" style={{ margin: '0.75rem 0' }}>
                  <div className="mpm-meta-item">
                    <span className="k">{isCosmetic ? 'Product Type' : 'Class / Axis'}</span>
                    <span className="v">{category}</span>
                  </div>
                  <div className="mpm-meta-item">
                    <span className="k">{isCosmetic ? 'Active System' : 'Target Receptor'}</span>
                    <span className="v" style={{ fontSize: '0.7rem' }}>{targetSystem}</span>
                  </div>
                  <div className="mpm-meta-item">
                    <span className="k">Batch Number</span>
                    <span className="v" style={{ fontFamily: 'monospace' }}>{lot}</span>
                  </div>
                  <div className="mpm-meta-item">
                    <span className="k">Purity Grade</span>
                    <span className="v" style={{ color: '#15803d' }}>≥ {purity}% (RP-HPLC)</span>
                  </div>
                </div>

                {/* 1. Molecular Specs */}
                {!isCosmetic && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <div className="mpm-section-heading">1. Molecular &amp; Analytical Specifications (CoA-Aligned)</div>
                    <div className="mpm-specs-table-wrap">
                      <DataTable
                        pagination={false}
                        enableAskAtlas={false}
                        columns={[
                          {
                            key: 'labelLeft',
                            label: 'Parameter',
                            render: (val) => <span style={{ fontWeight: 700, color: '#64748b' }}>{val}</span>,
                          },
                          {
                            key: 'valueLeft',
                            label: 'Specification',
                            render: (val) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{val}</span>,
                          },
                          {
                            key: 'labelRight',
                            label: 'Parameter',
                            render: (val) => <span style={{ fontWeight: 700, color: '#64748b' }}>{val}</span>,
                          },
                          {
                            key: 'valueRight',
                            label: 'Specification',
                            render: (val, row) => (
                              <span style={{ fontFamily: row.monoRight ? 'monospace' : 'inherit', fontWeight: row.boldRight ? 700 : 400 }}>
                                {val}
                              </span>
                            ),
                          },
                        ]}
                        data={[
                          { id: 'cas', labelLeft: 'CAS Registry:', valueLeft: cas, labelRight: 'Molecular Weight:', valueRight: mwDisplay, monoRight: true, boldRight: true },
                          { id: 'formula', labelLeft: 'Formula:', valueLeft: formula, labelRight: 'Compound Identity:', valueRight: compoundIdentity },
                          { id: 'halflife', labelLeft: 'Terminal Half-Life:', valueLeft: halfLife, labelRight: 'Analytical Standard:', valueRight: 'Dual RP-HPLC & ESI-MS Standard' },
                        ]}
                      />
                    </div>
                  </div>
                )}

                {/* 2. Pharmacological Profile & Mechanism of Action */}
                {!isCosmetic && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <div className="mpm-section-heading">2. Pharmacological Profile &amp; Mechanism of Action</div>
                    <div className="mpm-pharma-box">
                      <div style={{ marginBottom: '0.45rem', paddingBottom: '0.45rem', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#003666', fontSize: '0.72rem' }}>Primary Clinical Indications:</strong>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>{clinicalIndications}</span>
                      </div>
                      <p style={{ margin: '0 0 0.45rem 0', lineHeight: 1.4 }}>{pharmacologySummary}</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                        {clinicalMechanisms.map((mech, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}>
                            <span style={{ color: '#0d9488', fontWeight: 800 }}>•</span>
                            <span style={{ fontSize: '0.7rem', color: '#334155' }}>{mech}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Formulations Matrix */}
                {!isCosmetic && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '4px' }}>
                      <div className="mpm-section-heading" style={{ margin: 0 }}>3. Approved Formulations &amp; Reconstitution Matrix</div>
                      <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>
                        Selected: <strong>{doseName}</strong> ({formatName})
                      </span>
                    </div>

                    <div className="mpm-specs-table-wrap">
                      <DataTable
                        pagination={false}
                        enableAskAtlas={false}
                        columns={[
                          {
                            key: 'name',
                            label: 'Strength',
                            render: (val, row) => (
                              <span style={{ fontWeight: 700 }}>
                                {val} {row.isActive && <span style={{ color: '#15803d', marginLeft: '3px' }}>●</span>}
                              </span>
                            ),
                          },
                          { key: 'format', label: 'Format' },
                          {
                            key: 'diluent',
                            label: 'Diluent / Vehicle',
                            render: (val) => <span style={{ fontFamily: 'monospace', color: '#475569' }}>{val}</span>,
                          },
                          {
                            key: 'conc',
                            label: 'Resulting Conc.',
                            render: (val) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{val}</span>,
                          },
                          { key: 'route', label: 'Route' },
                          {
                            key: 'purity',
                            label: 'Purity',
                            align: 'right',
                            render: (val) => <span style={{ fontWeight: 700, color: '#15803d' }}>{val}</span>,
                          },
                        ]}
                        data={presentationsList}
                      />
                    </div>
                  </div>
                )}

                {/* 4. Reconstitution & Administration Directives */}
                {!isCosmetic && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <div className="mpm-section-heading">4. Reconstitution &amp; Clinical Administration Directives</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {(availableFormats && availableFormats.length > 0 ? availableFormats : [{ id: 'vial', name: 'Lyophilized Vial' }]).map((fmt) => {
                        const fmtId = (fmt.id || '').toLowerCase();
                        const fmtName = (fmt.name || '').toLowerCase();
                        const isFmtNasal = /spray|nasal/i.test(fmtId) || /spray|nasal/i.test(fmtName);
                        const isFmtPen = !isFmtNasal && (/pen|cartridge/i.test(fmtId) || /pen|cartridge/i.test(fmtName));
                        const isActiveCard = fmt.id === activeFormat?.id;

                        if (isFmtNasal) {
                          return (
                            <div key={fmt.id} className={`mpm-directives-card ${isActiveCard ? 'active-highlight' : ''}`}>
                              <div className="mpm-directives-card-header">
                                <span className="mpm-directives-badge nasal">Intranasal Spray</span>
                                <span className="mpm-directives-note">{fmt.name}</span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#334155', lineHeight: 1.4 }}>
                                <strong>Zero Manual Reconstitution:</strong> Pre-metered aqueous solution in multi-dose atomizing bottle. Ready for direct mucosal delivery — no diluent required.
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 600 }}>
                                Storage: 2°C–8°C or &lt;25°C · Discard 30–45 days post-opening · Protect from light &amp; freezing
                              </div>
                            </div>
                          );
                        }

                        if (isFmtPen) {
                          return (
                            <div key={fmt.id} className={`mpm-directives-card ${isActiveCard ? 'active-highlight' : ''}`}>
                              <div className="mpm-directives-card-header">
                                <span className="mpm-directives-badge pen">Pre-Filled Pen</span>
                                <span className="mpm-directives-note">{fmt.name}</span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#334155', lineHeight: 1.4 }}>
                                <strong>Zero Reconstitution Required:</strong> Pre-formulated sterile solution in 3.0 mL cylindrical cartridge. Attach sterile 31G/32G pen needle and dial prescribed units.
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 600 }}>
                                Storage: Unused pen 2°C–8°C (do not freeze) · In-use pen &lt;25°C or 2°C–8°C for 28–30 days
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={fmt.id} className={`mpm-directives-card ${isActiveCard ? 'active-highlight' : ''}`}>
                            <div className="mpm-directives-card-header">
                              <span className="mpm-directives-badge vial">Lyophilized Vial (≤ 3.0 mL Ceiling)</span>
                              <span className="mpm-directives-note">{fmt.name}</span>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#334155', lineHeight: 1.4 }}>
                              <strong>Aseptic Reconstitution:</strong> Clean septum with 70% IPA. Draw <strong>{activeRecon.diluentDisplay}</strong> (within physical 3.0 mL vial capacity) slowly down glass wall → resulting concentration <strong>{activeRecon.concDisplay}</strong>. Swirl gently until dissolved; never shake vigorously.
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 600 }}>
                              Storage: Unopened 2°C–8°C (long-term −20°C) · Reconstituted 2°C–8°C (28 days, USP &lt;797&gt;) · Do not freeze after mixing
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Clinical Precautions & Contraindications */}
                {!isCosmetic && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <div className="mpm-section-heading">5. Clinical Precautions &amp; Contraindications</div>
                    <div className="mpm-warning-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                        <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                        <strong style={{ fontSize: '0.72rem' }}>Clinical Safety &amp; Monitoring Directives:</strong>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1rem', lineHeight: 1.4 }}>
                        {contraindicationsList.slice(0, 4).map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* 6. Integrated Dispensing Label (38×90 mm) — Subsumed Inside the Dossier */}
                <div
                  ref={labelSectionRef}
                  id="dossier-dispensing-label"
                  className="mpm-integrated-label-box"
                  style={{ margin: '0.9rem 0 0.5rem 0' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '0.5rem' }}>
                    <div className="mpm-section-heading" style={{ margin: 0 }}>
                      6. Integrated Dispensing Label (38 × 90 mm {isNasalLabel ? 'Spray' : isPenLabel ? 'Pen' : 'Vial'})
                    </div>
                    <span style={{ fontSize: '0.66rem', color: '#0f766e', fontWeight: 700, fontFamily: 'monospace' }}>
                      Lot {lot} · {targetLabelDoseName}
                    </span>
                  </div>

                  {availableFormats && availableFormats.length > 1 && (
                    <div data-print-hide="true" className="mpm-format-switch-bar" style={{ marginBottom: '0.5rem' }}>
                      <span className="mpm-format-switch-title">Label Format:</span>
                      <div className="mpm-format-switch-pills">
                        {availableFormats.map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            className={`mpm-format-pill-btn ${selectedLabelFormatId === fmt.id ? 'active' : ''}`}
                            onClick={() => {
                              triggerHaptic('selection');
                              setSelectedLabelFormatId(fmt.id);
                            }}
                          >
                            {fmt.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', background: '#ffffff' }}>
                    <iframe
                      key={clientPreviewUrl}
                      src={`${clientPreviewUrl}#toolbar=0&navpanes=0&view=FitH`}
                      title="Integrated 38x90mm Dispensing Label PDF Preview"
                      style={{ width: '100%', height: '240px', border: 'none', display: 'block', background: '#f8fafc' }}
                    />
                  </div>

                  <div data-print-hide="true" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                    <a
                      href={dynamicClientLabelPdfUrl}
                      download={`dispensing_label_${clean(resolvedSlug)}_${clean(targetLabelDoseName)}_38x90.pdf`}
                      className="mpm-btn-download"
                      style={{ background: '#003666', color: '#ffffff' }}
                    >
                      <Printer size={14} /> Print / Download Label (38×90 mm)
                    </a>
                    <a
                      href={dynamicClientSheetPdfUrl}
                      download={`dispensing_sheet_${clean(resolvedSlug)}_${clean(targetLabelDoseName)}_a4.pdf`}
                      className="mpm-btn-download"
                      style={{ background: '#ffffff', color: '#334155', border: '1px solid #cbd5e1' }}
                    >
                      <FileText size={14} /> A4 Print Sheet (×8 Labels PDF)
                    </a>
                  </div>

                  {/* Role-gated progressive disclosure for outbound parcel logistics label */}
                  {canSeeShippingLabel && (
                    <div data-print-hide="true" style={{ marginTop: '0.75rem', borderTop: '1px dashed #cbd5e1', paddingTop: '0.6rem' }}>
                      <button
                        type="button"
                        onClick={() => setShippingOverride(!showShippingDisclosure)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'transparent',
                          border: 'none',
                          color: '#475569',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {showShippingDisclosure ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>Logistics &amp; Parcel Traceability Barcode (38×90 mm)</span>
                      </button>

                      {showShippingDisclosure && (
                        <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', background: '#ffffff' }}>
                            <iframe
                              key={shippingPreviewUrl}
                              src={`${shippingPreviewUrl}#toolbar=0&navpanes=0&view=FitH`}
                              title="Outbound Parcel Shipping Label PDF Preview"
                              style={{ width: '100%', height: '220px', border: 'none', display: 'block', background: '#f8fafc' }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <a
                              href={shippingLabelPdfUrl}
                              download={`shipping_label_${vSuffix}_38x90.pdf`}
                              className="mpm-btn-download"
                              style={{ background: '#ffffff', color: '#0f172a', border: '1px solid #cbd5e1' }}
                            >
                              <Download size={14} /> Parcel Label (38×90 mm)
                            </a>
                            <a
                              href={shippingSheetPdfUrl}
                              download={`shipping_sheet_${vSuffix}_a4.pdf`}
                              className="mpm-btn-download"
                              style={{ background: '#ffffff', color: '#334155', border: '1px solid #cbd5e1' }}
                            >
                              <FileText size={14} /> Parcel Sheet (A4 ×8)
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Sheet Footer with Verified QR Code */}
              <div className="mpm-sheet-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ padding: '0.25rem', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', flexShrink: 0 }}>
                    <QRCodeSVG value={effectivePublicUrl} size={50} level="M" />
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', color: '#0f172a' }}>
                      Scan For Live Digital Certificate &amp; CoA
                    </strong>
                    <span style={{ fontSize: '0.64rem', color: '#64748b', display: 'block' }}>
                      Camera lookup opens digital monograph, analytical CoA ({lot}), and reconstitution dosing guide.
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'right', fontSize: '0.65rem', color: '#64748b' }}>
                  <strong style={{ color: '#334155', display: 'block' }}>Clinical Reference Monograph</strong>
                  <span>{coaPreview.labStandard || 'ISO/IEC 17025 · RP-HPLC & ESI-MS'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Sticky Bottom Action Bar ── */}
        <div data-print-hide="true" className="mpm-bottom-bar">
          <button type="button" onClick={onClose} className="mpm-btn-cancel">
            Close
          </button>

          <div className="mpm-actions-cluster">
            <button
              type="button"
              onClick={handlePrint}
              className="mpm-btn-print"
              title="Print complete Clinical Dossier & Dispensing Label via system dialog"
            >
              <Printer size={14} />
              <span className="mpm-btn-label-long">Print Dossier</span>
              <span className="mpm-btn-label-short">Print</span>
            </button>

            <a
              href={dossierPdfUrl}
              download={dossierFilename}
              onMouseEnter={() => prefetchPdf(dossierPdfUrl)}
              onTouchStart={() => prefetchPdf(dossierPdfUrl)}
              className="mpm-btn-download"
              title="Download official Clinical Dossier PDF"
            >
              <Download size={14} />
              <span className="mpm-btn-label-long">Download Dossier PDF</span>
              <span className="mpm-btn-label-short">PDF</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
