"use client";

import React, { useState, useMemo } from 'react';
import DataTable from '@/components/ui/DataTable';
import { 
  Droplet, 
  Droplets,
  FlaskConical, 
  Thermometer, 
  Snowflake, 
  Archive, 
  FileText, 
  Printer, 
  Check, 
  CheckCircle2,
  Copy, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  Download,
  AlertTriangle,
  QrCode,
  Pill,
  Syringe,
  Clock,
  Sparkles
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import PrecisionSyringeVisualizer from './PrecisionSyringeVisualizer';
import { calculateReconstitution, STANDARD_PRESENTATIONS } from './monographCalculationEngine';
import { getMonographStrings } from '@/utils/monographTranslations';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';

function parseNumber(val, fallback = 10) {
  if (!val) return fallback;
  const m = String(val).match(/([\d.]+)\s*(mg|mcg|µg|iu)?/i);
  if (!m) return fallback;
  let n = parseFloat(m[1]);
  if (m[2] && (m[2].toLowerCase() === 'mcg' || m[2].toLowerCase() === 'µg')) {
    n = n / 1000;
  }
  return isNaN(n) ? fallback : n;
}

export default function PreparationTab({
  product = {},
  slug = 'pt-141',
  lang = 'en',
  effectiveBatch = 'AS-MED-PT05-2609',
  activeFormat,
  selectedStrength,
  availableFormats = [],
  sortedStrengths = [],
  presentationMatrixRows = [],
  supplierName
}) {
  // Label preview ("preview first, then print")
  const [labelPreview, setLabelPreview] = useState(null); // { url, downloadUrl, title, subtitle, name }
  const [isTransitDetailsOpen, setIsTransitDetailsOpen] = useState(false);

  // ── 1. Determine Exact Presentation Category ──
  const formatStr = String(
    activeFormat?.id ||
    activeFormat?.name ||
    product?.format ||
    product?.presentation ||
    product?.variants?.[0]?.format ||
    product?.variants?.[0]?.presentation ||
    ''
  ).toLowerCase();

  const slugStr = (product?.canonicalName || product?.name || slug || '').toLowerCase();
  const isDiagnostic = Boolean(
    product?.category === 'diagnostic' ||
    product?.category === 'diagnostic_test' ||
    product?.category === 'diagnostic_tests' ||
    product?.category?.toLowerCase().includes('diagnostic') ||
    product?.type?.toLowerCase().includes('diagnostic') ||
    product?.format === 'diagnostic_kit' ||
    product?.presentation === 'diagnostic_kit' ||
    formatStr.includes('kit') ||
    formatStr.includes('test') ||
    Boolean(product?.sampleType) ||
    product?.supplierId?.toLowerCase().includes('teletest') ||
    product?.supplierName?.toLowerCase().includes('teletest') ||
    product?.supplierId?.toLowerCase().includes('bloodo') ||
    slugStr.includes('omega') ||
    slugStr.includes('htma') ||
    slugStr.includes('metabolizer') ||
    slugStr.includes('teletest')
  );

  const isSpray = !isDiagnostic && (formatStr.includes('spray') || formatStr.includes('nasal'));
  const isPen = !isDiagnostic && (formatStr.includes('pen') || formatStr.includes('cartridge'));
  const isSublingual = !isDiagnostic && (formatStr.includes('sublingual') || formatStr.includes('drop'));
  const isOral = !isDiagnostic && (formatStr.includes('capsule') || formatStr.includes('tablet') || formatStr.includes('oral'));
  const isBulkApi = !isDiagnostic && (formatStr.includes('api') || formatStr.includes('bulk') || product?.productType === 'raw_api' || product?.is_raw_api);
  const isVial = !isDiagnostic && !isSpray && !isPen && !isSublingual && !isOral && !isBulkApi;

  // ── 2. Derive Dynamic Available Strengths ──
  const dynamicStrengths = useMemo(() => {
    if (sortedStrengths && sortedStrengths.length > 0) {
      return sortedStrengths
        .filter(s => !String(s.name || s.id || '').toLowerCase().includes('bulk'))
        .map(s => ({
          id: s.id,
          name: s.name,
          mg: parseNumber(s.name, 10)
        }));
    }
    if (product.variants && product.variants.length > 0) {
      return product.variants
        .filter(v => !String(v.name || v.id || v.format || v.dosage || '').toLowerCase().includes('bulk'))
        .map((v, i) => {
          const name = v.dosage || v.dose || v.strength || (isSpray ? '30 mg' : isPen ? '6 mg' : '10 mg');
          return {
            id: v.id || `st-${i}`,
            name: typeof name === 'string' ? name : `${name} mg`,
            mg: parseNumber(name, 10)
          };
        });
    }
    if (isSpray) return [{ id: '30mg', name: '30 mg (4 mL)', mg: 30 }, { id: '75mg', name: '75 mg (10 mL)', mg: 75 }];
    if (isPen) return [{ id: '6mg', name: '6 mg (3 mL)', mg: 6 }, { id: '10mg', name: '10 mg (3 mL)', mg: 10 }];
    if (isSublingual) return [{ id: '30mg', name: '30 mg (30 mL)', mg: 30 }, { id: '60mg', name: '60 mg (30 mL)', mg: 60 }];
    if (isOral) return [{ id: '250mcg', name: '250 mcg', mg: 0.25 }, { id: '500mcg', name: '500 mcg', mg: 0.5 }, { id: '5mg', name: '5 mg', mg: 5 }];
    return [{ id: '5mg', name: '5 mg', mg: 5 }, { id: '10mg', name: '10 mg', mg: 10 }, { id: '20mg', name: '20 mg', mg: 20 }];
  }, [sortedStrengths, product.variants, isSpray, isPen, isSublingual, isOral]);

  const initialStrengthMg = dynamicStrengths[0]?.mg || (isSpray ? 30 : isPen ? 6 : 10);

  const isTirzepatide = slugStr.includes('tirzepatide');
  const isSemaglutide = slugStr.includes('semaglutide');
  const isRetatrutide = slugStr.includes('retatrutide');

  const clinicalDosePresets = useMemo(() => {
    if (isTirzepatide) return [2.5, 5.0, 7.5, 10.0, 12.5, 15.0];
    if (isSemaglutide) return [0.25, 0.5, 1.0, 1.7, 2.4];
    if (isRetatrutide) return [1.0, 2.0, 4.0, 8.0, 12.0];
    if (slugStr.includes('pt-141') || slugStr.includes('bremelanotide')) return [0.5, 1.0, 1.25, 1.5, 1.75, 2.0];
    if (slugStr.includes('bpc')) return [0.25, 0.5, 0.75, 1.0];
    return [0.5, 1.0, 1.25, 1.5, 2.0, 2.5];
  }, [isTirzepatide, isSemaglutide, isRetatrutide, slugStr]);

  const defaultInitialDose = isTirzepatide ? 2.5 : isSemaglutide ? 0.25 : isRetatrutide ? 2.0 : 1.25;

  const tM = getMonographStrings(lang);
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');

  const getDoseRoleLabel = (doseVal, idx, total) => {
    if (isTirzepatide) {
      if (doseVal <= 2.5) return tM.doseRoleStart;
      if (doseVal <= 10.0) return tM.doseRoleTitration;
      return doseVal >= 15.0 ? tM.doseRoleMax : tM.doseRoleMaintenance;
    }
    if (isSemaglutide) {
      if (doseVal <= 0.25) return tM.doseRoleStart;
      if (doseVal <= 1.0) return tM.doseRoleTitration;
      return doseVal >= 2.4 ? tM.doseRoleMax : tM.doseRoleTarget;
    }
    if (isRetatrutide) {
      if (doseVal <= 2.0) return tM.doseRoleStart;
      if (doseVal <= 8.0) return tM.doseRoleTitration;
      return tM.doseRoleMax;
    }
    if (idx === 0) return tM.doseRoleStart;
    if (idx === total - 1) return tM.doseRoleMax;
    return tM.doseRoleStandard;
  };

  // ── States for Vial Reconstitution ──
  const [selectedVialStrength, setSelectedVialStrength] = useState(initialStrengthMg);
  const [selectedBacVolume, setSelectedBacVolume] = useState(2.0);
  const [syringeCapacityMl, setSyringeCapacityMl] = useState(1.0); // 0.3 | 0.5 | 1.0 mL U-100
  const [targetDoseMg, setTargetDoseMg] = useState(defaultInitialDose);
  const [customDose, setCustomDose] = useState('');
  const [showCustomDose, setShowCustomDose] = useState(false);

  // ── States for Nasal Spray ──
  const [selectedSprayStrength, setSelectedSprayStrength] = useState(initialStrengthMg);
  const [numSprays, setNumSprays] = useState(1);

  // ── States for Pen ──
  const [selectedPenStrength, setSelectedPenStrength] = useState(initialStrengthMg);
  const [penClicks, setPenClicks] = useState(10); // 10 clicks = 0.1 mL

  // ── States for Sublingual ──
  const [selectedSublingualStrength, setSelectedSublingualStrength] = useState(initialStrengthMg);
  const [dropperVolumeMl, setDropperVolumeMl] = useState(0.5);

  // ── States for Oral ──
  const [selectedOralStrength, setSelectedOralStrength] = useState(initialStrengthMg);
  const [capsuleCount, setCapsuleCount] = useState(1);

  // ── Stepper Accordion State ──
  const [expandedSteps, setExpandedSteps] = useState({ 1: true, 2: false, 3: false, 4: false, 5: false, 6: false });
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedReconSummary, setCopiedReconSummary] = useState(false);

  const stabilityDays = product?.reconstitutionSpec?.stabilityDaysReconstituted || 28;
  const beyondUseDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + stabilityDays);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }, [stabilityDays]);

  const handleCopyReconSummary = () => {
    triggerHaptic('light');
    const pName = product?.canonicalName || product?.name || slug || 'Peptide';
    const summaryText = [
      `${pName} (${selectedVialStrength} mg vial)`,
      `Diluent: Add ${selectedBacVolume.toFixed(1)} mL BAC Water -> ${recon.concentrationDisplay}`,
      `Target Dose: ${targetDoseMg} mg = Draw ${recon.syringeUnitsDisplay} (${recon.injectionVolumeDisplay}) on U-100 syringe`,
      `Storage: Refrigerate 2–8°C · Discard after ${stabilityDays} days (if mixed today: ${beyondUseDateStr})`,
    ].join('\n');
    navigator.clipboard?.writeText(summaryText);
    setCopiedReconSummary(true);
    toast.success('Reconstitution summary copied for patient / vial label ✓');
    setTimeout(() => setCopiedReconSummary(false), 2200);
  };

  // Synchronize initial strength selection when product or active strength changes
  React.useEffect(() => {
    if (selectedStrength) {
      const parsed = parseNumber(selectedStrength.name || selectedStrength.id, null);
      if (parsed) {
        setSelectedVialStrength(parsed);
        setSelectedSprayStrength(parsed);
        setSelectedPenStrength(parsed);
        setSelectedSublingualStrength(parsed);
        setSelectedOralStrength(parsed);
      }
    }
  }, [selectedStrength]);

  // Infer typical weekly cadence for USP <797> 28-day beyond-use calculation
  const inferredDosesPerWeek = useMemo(() => {
    if (isTirzepatide || isSemaglutide || isRetatrutide || slugStr.includes('cagrilintide')) return 1;
    if (slugStr.includes('tb-500') || slugStr.includes('tb500') || slugStr.includes('thymosin')) return 2;
    if (slugStr.includes('mots') || slugStr.includes('nad')) return 3;
    return 7;
  }, [isTirzepatide, isSemaglutide, isRetatrutide, slugStr]);

  // Calculations for Vial Reconstitution (with physical vial, solubility, syringe & USP <797> guardrails)
  const recon = useMemo(() => {
    return calculateReconstitution({
      vialStrengthMg: selectedVialStrength,
      bacVolumeMl: selectedBacVolume,
      targetDoseMg,
      maxVialVolumeMl: product?.reconstitutionSpec?.maxVialVolumeMl || (selectedVialStrength >= 100 ? 10.0 : 3.0),
      maxSolubilityMgMl: product?.reconstitutionSpec?.maxSolubilityMgMl || 30.0,
      syringeCapacityMl,
      dosesPerWeek: inferredDosesPerWeek,
      stabilityDays: product?.reconstitutionSpec?.stabilityDaysReconstituted || 28,
    });
  }, [selectedVialStrength, selectedBacVolume, targetDoseMg, product, syringeCapacityMl, inferredDosesPerWeek]);

  // Calculations for Nasal Spray (0.1 mL per spray, bottle 10 mL or 4 mL)
  const sprayCalc = useMemo(() => {
    let bottleVolumeMl = 10.0;
    const volMatch = String(
      selectedStrength?.fill_volume || 
      selectedStrength?.pack_size || 
      selectedStrength?.volume || 
      selectedStrength?.name || 
      selectedStrength?.id || 
      product?.name || 
      ''
    ).match(/(\d+(?:\.\d+)?)\s*m[lL]/i);

    if (volMatch) {
      bottleVolumeMl = parseFloat(volMatch[1]);
    } else if (selectedSprayStrength === 30) {
      bottleVolumeMl = 4.0;
    } else if (selectedSprayStrength === 75) {
      bottleVolumeMl = 10.0;
    }

    const concentration = selectedSprayStrength / bottleVolumeMl;
    const dosePerSprayMg = concentration * 0.1;
    const totalDoseDeliveredMg = dosePerSprayMg * numSprays;
    const totalSpraysPerBottle = Math.round(bottleVolumeMl / 0.1);
    const totalApplications = Math.floor(totalSpraysPerBottle / numSprays);

    return {
      bottleVolumeMl,
      concentrationDisplay: `${concentration.toFixed(2)} mg/mL`,
      dosePerSprayMg: Number(dosePerSprayMg.toFixed(3)),
      dosePerSprayDisplay: dosePerSprayMg < 1 ? `${Math.round(dosePerSprayMg * 1000)} µg` : `${dosePerSprayMg.toFixed(2)} mg`,
      totalDoseDeliveredMg: Number(totalDoseDeliveredMg.toFixed(3)),
      totalDoseDisplay: totalDoseDeliveredMg < 1 ? `${Math.round(totalDoseDeliveredMg * 1000)} µg` : `${totalDoseDeliveredMg.toFixed(2)} mg`,
      totalSpraysPerBottle,
      totalApplications
    };
  }, [selectedSprayStrength, numSprays, product.name, selectedStrength]);

  // Calculations for Pen (3.0 mL standard cartridge)
  const penCalc = useMemo(() => {
    const penVolumeMl = 3.0;
    const concentration = selectedPenStrength / penVolumeMl;
    const injectionVolumeMl = (penClicks * 0.01); // 10 clicks = 0.10 mL
    const deliveredDoseMg = concentration * injectionVolumeMl;
    const totalDoses = Math.floor(penVolumeMl / injectionVolumeMl);

    return {
      penVolumeMl,
      concentrationDisplay: `${concentration.toFixed(2)} mg/mL`,
      injectionVolumeMl: injectionVolumeMl.toFixed(2),
      deliveredDoseMg: Number(deliveredDoseMg.toFixed(3)),
      deliveredDoseDisplay: deliveredDoseMg < 1 ? `${Math.round(deliveredDoseMg * 1000)} µg` : `${deliveredDoseMg.toFixed(2)} mg`,
      totalDoses
    };
  }, [selectedPenStrength, penClicks]);

  // Calculations for Sublingual Dropper (30 mL bottle)
  const sublingualCalc = useMemo(() => {
    const bottleVolumeMl = 30.0;
    const concentration = selectedSublingualStrength / bottleVolumeMl;
    const deliveredDoseMg = concentration * dropperVolumeMl;
    const totalDoses = Math.floor(bottleVolumeMl / dropperVolumeMl);

    return {
      bottleVolumeMl,
      concentrationDisplay: `${concentration.toFixed(2)} mg/mL`,
      deliveredDoseMg: Number(deliveredDoseMg.toFixed(3)),
      deliveredDoseDisplay: deliveredDoseMg < 1 ? `${Math.round(deliveredDoseMg * 1000)} µg` : `${deliveredDoseMg.toFixed(2)} mg`,
      totalDoses
    };
  }, [selectedSublingualStrength, dropperVolumeMl]);

  // ── Universal Copy Protocol Handler ──
  const handleCopyPrepProtocol = () => {
    triggerHaptic('light');
    let text;
    const title = product.canonicalName || product.name || 'Peptide Monograph';

    if (isSpray) {
      text = [
        `CLINICAL INTRANASAL ADMINISTRATION PROTOCOL — ${title}`,
        `Device: Metered-Dose Intranasal Spray (0.1 mL/actuation)`,
        `Container Strength: ${selectedSprayStrength} mg in ${sprayCalc.bottleVolumeMl} mL (${sprayCalc.concentrationDisplay})`,
        `Dose Prescribed: ${numSprays} spray(s) (${sprayCalc.totalDoseDisplay})`,
        `Per-Spray Potency: ${sprayCalc.dosePerSprayDisplay} active API per actuation`,
        `Administration Route: Intranasal Mucosal (Needle-Free · Bilateral)`,
        `Doses per Container: ~${sprayCalc.totalApplications} administrations`,
        `Technique: 45° angle towards lateral nasal wall, gentle inhalation`,
        `Storage: Refrigerate at 2°C–8°C upright • Beyond-Use Date: Up to 28 Days Post-Opening (subject to product validation)`
      ].join('\n');
    } else if (isPen) {
      text = [
        `CLINICAL PRE-FILLED PEN ADMINISTRATION PROTOCOL — ${title}`,
        `Device: Multi-Dose Dial Pen (3.0 mL Cartridge)`,
        `Total Strength: ${selectedPenStrength} mg (${penCalc.concentrationDisplay})`,
        `Selected Dial Setting: ${penClicks} clicks (${penCalc.injectionVolumeMl} mL)`,
        `Delivered Dose: ${penCalc.deliveredDoseDisplay}`,
        `Administration Route: Subcutaneous (90° injection, 6–10s release hold)`,
        `Needle Compatibility: 31G or 32G 4mm/5mm Sterile Pen Needles`,
        `Storage: 2°C–8°C Refrigerated (In-use pen < 25°C up to 28 days*)`
      ].join('\n');
    } else if (isSublingual) {
      text = [
        `CLINICAL SUBLINGUAL ADMINISTRATION PROTOCOL — ${title}`,
        `Vehicle: Calibrated Sublingual Solution (${sublingualCalc.bottleVolumeMl} mL)`,
        `Concentration: ${sublingualCalc.concentrationDisplay}`,
        `Prescribed Volume: ${dropperVolumeMl.toFixed(2)} mL Dropper`,
        `Delivered Dose: ${sublingualCalc.deliveredDoseDisplay}`,
        `Administration: Deposit under tongue, hold for 60–90 seconds before swallowing`,
        `Dietary Restriction: No food or liquids for 15 minutes post-dose`,
        `Storage: Cool, dry place (15°C–25°C) protected from direct sunlight`
      ].join('\n');
    } else if (isOral) {
      text = [
        `CLINICAL ORAL ADMINISTRATION PROTOCOL — ${title}`,
        `Formulation: Gastric-Resistant Enteric Solid Units`,
        `Unit Strength: ${selectedOralStrength >= 1 ? `${selectedOralStrength} mg` : `${Math.round(selectedOralStrength * 1000)} µg`} per capsule`,
        `Prescribed Intake: ${capsuleCount} unit(s) (${capsuleCount * selectedOralStrength} mg)`,
        `Administration: Morning on empty stomach with 250 mL room-temperature water`,
        `Fasting: Allow 30–45 minutes prior to breakfast or hot coffee`,
        `Storage: 15°C–25°C in airtight container with desiccant`
      ].join('\n');
    } else {
      text = [
        `RECONSTITUTION & PREPARATION PROTOCOL — ${title}`,
        `Vial Strength: ${selectedVialStrength} mg Lyophilized Powder`,
        `Diluent Added: ${selectedBacVolume.toFixed(1)} mL Bacteriostatic 0.9% Benzyl Alcohol Water`,
        `Resulting Concentration: ${recon.concentrationDisplay}`,
        `Target Dose: ${targetDoseMg} mg`,
        `Calculated Draw: ${recon.injectionVolumeDisplay} (${recon.syringeUnitsDisplay} in U-100 syringe)`,
        `Doses per Vial: ${recon.dosesPerVial}`,
        `Storage: 2°C–8°C Refrigerated • Beyond-Use Date: Up to 28 Days* (subject to product validation)`
      ].join('\n');
    }

    navigator.clipboard?.writeText(text);
    setCopiedLink(true);
    toast.success('Administration protocol copied ✓');
    setTimeout(() => setCopiedLink(false), 2200);
  };

  return (
    <div className="pds-tab-content pds-preparation-tab" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* ── 1. Clinical Volumetrics & Configuration Card ── */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Card Header with Badges and Copy */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <h2 style={{
                margin: 0,
                fontSize: '0.92rem',
                fontWeight: 800,
                color: '#003666',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                {isSpray ? 'Intranasal Delivery & Dosing Simulator' :
                 isPen ? 'Multi-Dose Pen Administration & Dial Simulator' :
                 isSublingual ? 'Sublingual Dropper & Absorption Simulator' :
                 isOral ? 'Oral Enteric Delivery & Dosing Simulator' :
                 'Clinical Reconstitution & Dosing Simulator'}
              </h2>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '0.68rem',
                fontWeight: 800,
                background: isSpray ? '#f0fdf4' : isPen ? '#eff6ff' : isSublingual ? '#faf5ff' : isOral ? '#fff7ed' : '#ecfdf5',
                color: isSpray ? '#166534' : isPen ? '#1e40af' : isSublingual ? '#6b21a8' : isOral ? '#c2410c' : '#047857',
                border: `1px solid ${isSpray ? '#bbf7d0' : isPen ? '#bfdbfe' : isSublingual ? '#e9d5ff' : isOral ? '#fed7aa' : '#a7f3d0'}`
              }}>
                {isSpray ? 'Needle-Free · Intranasal' :
                 isPen ? 'Pre-filled SubQ Pen' :
                 isSublingual ? 'Needle-Free · Sublingual' :
                 isOral ? 'Enteric Oral Capsule' :
                 'Lyophilized Vial Reconstitution'}
              </span>
            </div>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#64748b' }}>
              {isSpray ? 'Pre-metered intranasal spray pump. Zero reconstitution required; select potency and number of sprays.' :
               isPen ? 'Calibrated borosilicate pen cartridge. Zero BAC water mixing; select potency and mechanical dial clicks.' :
               isSublingual ? 'Calibrated mucosal liquid vehicle. Zero reconstitution; select potency and dropper volume.' :
               isOral ? 'Acid-resistant solid oral units. Take on empty stomach with room-temperature water.' :
               'Select vial potency and diluent to compute exact concentration and draw volume.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyPrepProtocol}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '6px',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#1e293b',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {copiedLink ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
            <span>{copiedLink ? 'Copied ✓' : 'Copy Protocol'}</span>
          </button>
        </div>

        {/* ── A. NASAL SPRAY CONFIGURATION ── */}
        {isSpray && (
          <div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '1.25rem'
            }}>
              {/* Bottle Potency Selector */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  1. Bottle Potency Presentation
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {dynamicStrengths.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedSprayStrength(s.mg);
                      }}
                      style={{
                        flex: 1,
                        minWidth: '70px',
                        padding: '8px',
                        borderRadius: '6px',
                        border: selectedSprayStrength === s.mg ? '1.5px solid #003666' : '1px solid #cbd5e1',
                        background: selectedSprayStrength === s.mg ? '#003666' : '#ffffff',
                        color: selectedSprayStrength === s.mg ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: selectedSprayStrength === s.mg ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Number of Sprays Selector */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  2. Actuations per Administration
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  {[1, 2, 3, 4].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setNumSprays(n);
                      }}
                      style={{
                        flex: 1,
                        padding: '8px',
                        borderRadius: '6px',
                        border: numSprays === n ? '1.5px solid #16a34a' : '1px solid #cbd5e1',
                        background: numSprays === n ? '#16a34a' : '#ffffff',
                        color: numSprays === n ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: numSprays === n ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {n} {n === 1 ? 'Spray' : 'Sprays'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculated Nasal Results Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: '#f0fdf4',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #bbf7d0',
              marginBottom: '1rem'
            }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Delivered Active Dose</span>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#14532d', fontFamily: 'monospace' }}>
                  {sprayCalc.totalDoseDisplay}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#166534', marginTop: '2px' }}>
                  {sprayCalc.dosePerSprayDisplay} / spray actuation
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Volume Dispensed</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#003666', fontFamily: 'monospace' }}>
                  {(numSprays * 0.1).toFixed(1)} mL
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Metered 0.1 mL per pump
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Solution Concentration</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#15803d', fontFamily: 'monospace' }}>
                  {sprayCalc.concentrationDisplay}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Total {sprayCalc.bottleVolumeMl} mL reservoir
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>Applications Available</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#334155', fontFamily: 'monospace' }}>
                  ~{sprayCalc.totalApplications} doses
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Total {sprayCalc.totalSpraysPerBottle} actuations
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── B. PRE-FILLED PEN CONFIGURATION ── */}
        {isPen && (
          <div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '1.25rem'
            }}>
              {/* Pen Potency Selector */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  1. Pen Cartridge Potency
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {dynamicStrengths.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedPenStrength(s.mg);
                      }}
                      style={{
                        flex: 1,
                        minWidth: '70px',
                        padding: '8px',
                        borderRadius: '6px',
                        border: selectedPenStrength === s.mg ? '1.5px solid #003666' : '1px solid #cbd5e1',
                        background: selectedPenStrength === s.mg ? '#003666' : '#ffffff',
                        color: selectedPenStrength === s.mg ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: selectedPenStrength === s.mg ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Click Dial Selector */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  2. Dial Selector (Mechanical Clicks)
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  {[5, 10, 15, 20, 30].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setPenClicks(c);
                      }}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: penClicks === c ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                        background: penClicks === c ? '#0284c7' : '#ffffff',
                        color: penClicks === c ? '#ffffff' : '#334155',
                        fontSize: '0.80rem',
                        fontWeight: penClicks === c ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {c} Clicks
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculated Pen Results Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: '#eff6ff',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #bfdbfe',
              marginBottom: '1rem'
            }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Delivered Dose</span>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1e3a8a', fontFamily: 'monospace' }}>
                  {penCalc.deliveredDoseDisplay}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#1e40af', marginTop: '2px' }}>
                  Calibrated dialed injection
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Injection Volume</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#0284c7', fontFamily: 'monospace' }}>
                  {penCalc.injectionVolumeMl} mL
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  {penClicks} dial increments
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Cartridge Concentration</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#0369a1', fontFamily: 'monospace' }}>
                  {penCalc.concentrationDisplay}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  3.0 mL Borosilicate Type I
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 700, textTransform: 'uppercase' }}>Doses per Pen</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#334155', fontFamily: 'monospace' }}>
                  ~{penCalc.totalDoses} doses
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Replace needle each use
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── C. SUBLINGUAL CONFIGURATION ── */}
        {isSublingual && (
          <div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '1.25rem'
            }}>
              {/* Bottle Potency */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  1. Bottle Potency (30 mL Dropper)
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {dynamicStrengths.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedSublingualStrength(s.mg);
                      }}
                      style={{
                        flex: 1,
                        minWidth: '70px',
                        padding: '8px',
                        borderRadius: '6px',
                        border: selectedSublingualStrength === s.mg ? '1.5px solid #6b21a8' : '1px solid #cbd5e1',
                        background: selectedSublingualStrength === s.mg ? '#6b21a8' : '#ffffff',
                        color: selectedSublingualStrength === s.mg ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: selectedSublingualStrength === s.mg ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pipette Volume */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  2. Calibrated Dropper Draw
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  {[0.25, 0.50, 0.75, 1.00].map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setDropperVolumeMl(v);
                      }}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: dropperVolumeMl === v ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                        background: dropperVolumeMl === v ? '#7c3aed' : '#ffffff',
                        color: dropperVolumeMl === v ? '#ffffff' : '#334155',
                        fontSize: '0.80rem',
                        fontWeight: dropperVolumeMl === v ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {v.toFixed(2)} mL
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculated Sublingual Results Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: '#faf5ff',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #e9d5ff',
              marginBottom: '1rem'
            }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>Sublingual Dose</span>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#581c87', fontFamily: 'monospace' }}>
                  {sublingualCalc.deliveredDoseDisplay}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#6b21a8', marginTop: '2px' }}>
                  Direct vascular uptake
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>Dropper Volume</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#7c3aed', fontFamily: 'monospace' }}>
                  {dropperVolumeMl.toFixed(2)} mL
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Calibrated glass pipette
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>Retention Time</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#9333ea', fontFamily: 'monospace' }}>
                  60–90 sec
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Hold under tongue
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#6b21a8', fontWeight: 700, textTransform: 'uppercase' }}>Doses per Bottle</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#334155', fontFamily: 'monospace' }}>
                  ~{sublingualCalc.totalDoses} doses
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Total 30 mL volume
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── D. ORAL CAPSULE CONFIGURATION ── */}
        {isOral && (
          <div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '1.25rem'
            }}>
              {/* Unit Potency */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  1. Unit Strength per Capsule
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {dynamicStrengths.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedOralStrength(s.mg);
                      }}
                      style={{
                        flex: 1,
                        minWidth: '70px',
                        padding: '8px',
                        borderRadius: '6px',
                        border: selectedOralStrength === s.mg ? '1.5px solid #c2410c' : '1px solid #cbd5e1',
                        background: selectedOralStrength === s.mg ? '#c2410c' : '#ffffff',
                        color: selectedOralStrength === s.mg ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: selectedOralStrength === s.mg ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Capsule Quantity */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  2. Daily Prescribed Quantity
                </label>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  {[1, 2, 3].map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setCapsuleCount(q);
                      }}
                      style={{
                        flex: 1,
                        padding: '8px',
                        borderRadius: '6px',
                        border: capsuleCount === q ? '1.5px solid #ea580c' : '1px solid #cbd5e1',
                        background: capsuleCount === q ? '#ea580c' : '#ffffff',
                        color: capsuleCount === q ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: capsuleCount === q ? 800 : 600,
                        cursor: 'pointer'
                      }}
                    >
                      {q} {q === 1 ? 'Capsule' : 'Capsules'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculated Oral Results Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: '#fff7ed',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #fed7aa',
              marginBottom: '1rem'
            }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>Daily Ingested Dose</span>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#9a3412', fontFamily: 'monospace' }}>
                  {(capsuleCount * selectedOralStrength) >= 1 ? `${(capsuleCount * selectedOralStrength).toFixed(2)} mg` : `${Math.round(capsuleCount * selectedOralStrength * 1000)} µg`}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#c2410c', marginTop: '2px' }}>
                  {capsuleCount} unit(s) daily
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>Protective Coating</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#c2410c', fontFamily: 'monospace' }}>
                  Acid-Resistant
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Bypasses gastric acid
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>Water Intake</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#ea580c', fontFamily: 'monospace' }}>
                  250 mL
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Room temperature water
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>Fasting Window</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#334155', fontFamily: 'monospace' }}>
                  30–45 min
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Before morning coffee/food
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── DIAGNOSTIC SPECIMEN COLLECTION KIT CONFIGURATION ── */}
        {isDiagnostic && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '0.5rem'
            }}>
              {/* Sampling Matrix */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  1. Biological Specimen Matrix
                </span>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#003666', marginTop: '4px' }}>
                  {product.sampleType || 'Capillary Whole Blood (Dried Blood Spot)'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                  Direct micro-perfusion finger puncture (Whatman 903 Grade Matrix)
                </div>
              </div>

              {/* Fasting & Pre-analytical */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  2. Pre-Analytical Protocol
                </span>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                  8–12h Overnight Fast
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                  Water allowed. Avoid fatty meals & Omega-3 supplements 48h prior.
                </div>
              </div>

              {/* Laboratory Processing */}
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '12px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#166534' }}>
                  3. Accredited Laboratory Delivery
                </span>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
                  5–7 Business Days Turnaround
                </div>
                <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '3px' }}>
                  TeleTest Analytika (ISO 15189 Certified · Gas Chromatography GC-FID)
                </div>
              </div>
            </div>

            {/* Specimen Integrity Card */}
            <div style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <strong style={{ fontSize: '0.84rem', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  🔬 Standardized Clinical Specimen Collection
                </strong>
                <p style={{ margin: '3px 0 0 0', fontSize: '0.74rem', color: '#1e3a8a', lineHeight: 1.4 }}>
                  No syringes, reconstitution, or cold-chain required prior to sampling. Kit includes sterile safety lancets, Whatman 903 protein saver card, desiccant pouch, and prepaid courier mailer.
                </p>
              </div>
              <div style={{
                background: '#ffffff',
                border: '1px solid #93c5fd',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: 750,
                color: '#1d4ed8',
                whiteSpace: 'nowrap'
              }}>
                CE-IVD Certified Matrix
              </div>
            </div>
          </div>
        )}

        {/* ── D2. BULK API ACTIVE PHARMACEUTICAL INGREDIENT BANNER ── */}
        {isBulkApi && (
          <div style={{
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            border: '1px solid #86efac',
            borderRadius: '10px',
            padding: '1.25rem',
            marginBottom: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '260px' }}>
                <strong style={{ fontSize: '0.90rem', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  🧪 Active Pharmaceutical Ingredient (Bulk Raw Material)
                </strong>
                <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', color: '#14532d', lineHeight: 1.5 }}>
                  This presentation represents pure chemical API bulk powder intended strictly for licensed compounding pharmacies and analytical research. Reconstitution and U-100 syringe volumetric calibration are not applicable to bulk industrial powders.
                </p>
                <div style={{ marginTop: '10px' }}>
                  <a
                    href={`/raw/${String(slug || product?.slug || '').replace(/^api-/, '').replace(/-bulk$/, '')}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#166534',
                      color: '#ffffff',
                      textDecoration: 'none',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '7px 14px',
                      borderRadius: '6px'
                    }}
                  >
                    <span>View Official Bulk API Chemical Monograph & CoA →</span>
                  </a>
                </div>
              </div>
              <div style={{
                background: '#ffffff',
                border: '1px solid #86efac',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '0.74rem',
                fontWeight: 750,
                color: '#15803d',
                whiteSpace: 'nowrap'
              }}>
                USP / Ph. Eur. API Grade
              </div>
            </div>
          </div>
        )}

        {/* ── E. STANDARD VIAL RECONSTITUTION CONFIGURATION (Google Cloud 2-Row Card Architecture) ── */}
        {isVial && (
          <div>
            <style>{`
              .gcp-recon-top-row {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 0.85rem;
                align-items: stretch;
                margin-bottom: 0.85rem;
              }
              .gcp-dose-preset-grid {
                display: grid;
                grid-template-columns: repeat(${clinicalDosePresets.length <= 4 ? clinicalDosePresets.length : 6}, minmax(0, 1fr));
                gap: 8px;
              }
              .gcp-dose-secondary-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                margin-top: 12px;
                padding-top: 10px;
                border-top: 1px solid #e2e8f0;
              }
              @media (max-width: 767px) {
                .gcp-recon-top-row {
                  grid-template-columns: 1fr;
                }
                .gcp-dose-preset-grid {
                  grid-template-columns: repeat(${clinicalDosePresets.length <= 4 ? 2 : 3}, minmax(0, 1fr));
                  gap: 8px;
                }
              }
            `}</style>

            {/* Row 1: Vial Strength (50%) + BAC Water Diluent (50%) on Laptop; Stacked on Mobile */}
            <div className="gcp-recon-top-row">
              {/* Card 1: Vial Strength Selector */}
              <div style={{ background: '#f8f9fa', border: '1px solid #dadce0', borderRadius: '8px', padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '0.70rem', fontWeight: 750, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5f6368' }}>
                  {isEs ? '1. Presentación del Vial' : '1. Vial Presentation Strength'}
                </label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))',
                  gap: '6px',
                  marginTop: '10px'
                }}>
                  {dynamicStrengths.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedVialStrength(s.mg);
                        setSelectedBacVolume(s.mg <= 5 ? 1.0 : s.mg === 15 ? 3.0 : 2.0);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: selectedVialStrength === s.mg ? '1.5px solid #003666' : '1px solid #dadce0',
                        background: selectedVialStrength === s.mg ? '#003666' : '#ffffff',
                        color: selectedVialStrength === s.mg ? '#ffffff' : '#202124',
                        fontSize: '0.82rem',
                        fontWeight: selectedVialStrength === s.mg ? 750 : 600,
                        cursor: 'pointer',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        touchAction: 'manipulation'
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card 2: Diluent BAC Volume Selector */}
              <div style={{ background: '#f8f9fa', border: '1px solid #dadce0', borderRadius: '8px', padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.70rem', fontWeight: 750, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5f6368' }}>
                    {tM.diluentStepLbl} {recon.maxVialVolumeMl.toFixed(1)} mL
                  </label>
                  {recon.optimalRecommendation && recon.optimalRecommendation.bacVolumeMl !== selectedBacVolume && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setSelectedBacVolume(recon.optimalRecommendation.bacVolumeMl);
                        toast.success(`${isEs ? 'Auto-calibrado a' : 'Auto-calibrated to'} ${recon.optimalRecommendation.bacVolumeMl.toFixed(1)} mL BAC`);
                      }}
                      style={{
                        background: '#e8f0fe',
                        border: '1px solid #d2e3fc',
                        color: '#1967d2',
                        borderRadius: '4px',
                        padding: '3px 8px',
                        fontSize: '0.70rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Automatically choose BAC water volume for clean U-100 syringe graduations"
                    >
                      Auto: {recon.optimalRecommendation.bacVolumeMl.toFixed(1)} mL
                    </button>
                  )}
                </div>
                {(() => {
                  const bacOpts = selectedVialStrength >= 100 ? [2.0, 5.0, 7.5, 10.0] : [1.0, 1.5, 2.0, 2.5, 3.0];
                  return (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${bacOpts.length}, minmax(0, 1fr))`,
                      gap: '6px',
                      marginTop: '10px'
                    }}>
                      {bacOpts.map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setSelectedBacVolume(v);
                          }}
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            padding: '6px 2px',
                            borderRadius: '6px',
                            border: selectedBacVolume === v ? '1.5px solid #1a73e8' : '1px solid #dadce0',
                            background: selectedBacVolume === v ? '#1a73e8' : '#ffffff',
                            color: selectedBacVolume === v ? '#ffffff' : '#202124',
                            fontSize: '0.78rem',
                            fontWeight: selectedBacVolume === v ? 750 : 600,
                            cursor: 'pointer',
                            textAlign: 'center',
                            whiteSpace: 'nowrap',
                            touchAction: 'manipulation'
                          }}
                        >
                          {v.toFixed(1)} mL
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Row 2: Full-Width Card 3 — Target Clinical Dose + Syringe Selector + Progressive Custom Dose */}
            <div style={{ background: '#f8f9fa', border: '1px solid #dadce0', borderRadius: '8px', padding: '14px 16px', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.70rem', fontWeight: 750, textTransform: 'uppercase', color: '#5f6368', letterSpacing: '0.04em' }}>
                    {tM.targetDoseStepLbl}
                  </label>
                  <span style={{
                    fontSize: '0.72rem',
                    color: customDose ? '#1967d2' : '#137333',
                    fontWeight: 750,
                    background: customDose ? '#e8f0fe' : '#e6f4ea',
                    border: `1px solid ${customDose ? '#d2e3fc' : '#ceead6'}`,
                    padding: '2px 10px',
                    borderRadius: '12px',
                    whiteSpace: 'nowrap'
                  }}>
                    {targetDoseMg} mg · {(() => {
                      const idx = clinicalDosePresets.indexOf(targetDoseMg);
                      if (customDose || idx === -1) return isEs ? 'Personalizada' : 'Custom';
                      return getDoseRoleLabel(targetDoseMg, idx, clinicalDosePresets.length);
                    })()}
                  </span>
                </div>

                {/* Progressive Disclosure Toggle for Custom Dose */}
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setShowCustomDose(prev => !prev);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#1967d2',
                    fontSize: '0.74rem',
                    fontWeight: 650,
                    cursor: 'pointer',
                    padding: '4px 6px',
                    borderRadius: '4px'
                  }}
                >
                  {showCustomDose || customDose
                    ? (isEs ? 'Ocultar dosis personalizada' : 'Hide custom dose')
                    : (isEs ? '+ Dosis personalizada' : '+ Custom dose')}
                </button>
              </div>

              {/* Wide 6-col on Laptop (~135px/btn) | Clean 3x2 44px Touch Grid on Mobile */}
              <div className="gcp-dose-preset-grid">
                {clinicalDosePresets.map((d, idx) => {
                  const isSelected = targetDoseMg === d && !customDose;
                  const roleTag = getDoseRoleLabel(d, idx, clinicalDosePresets.length);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setTargetDoseMg(d);
                        setCustomDose('');
                      }}
                      style={{
                        width: '100%',
                        minWidth: 0,
                        minHeight: '48px',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: isSelected ? '1.5px solid #188038' : '1px solid #dadce0',
                        background: isSelected ? '#188038' : '#ffffff',
                        color: isSelected ? '#ffffff' : '#202124',
                        fontSize: '0.84rem',
                        fontWeight: isSelected ? 750 : 600,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        boxShadow: isSelected ? '0 1px 2px rgba(24,128,56,0.2)' : 'none',
                        transition: 'all 0.15s ease',
                        touchAction: 'manipulation'
                      }}
                    >
                      <span style={{ whiteSpace: 'nowrap' }}>{d} mg</span>
                      <span style={{
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                        opacity: isSelected ? 0.92 : 0.62
                      }}>
                        {roleTag}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Secondary Control Strip: Syringe Capacity (always cleanly laid out) + Optional Custom Stepper */}
              <div className="gcp-dose-secondary-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.70rem', fontWeight: 750, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    {tM.syringeLbl}
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[0.3, 0.5, 1.0].map(cap => (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setSyringeCapacityMl(cap);
                        }}
                        style={{
                          minHeight: '34px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: syringeCapacityMl === cap ? '1.5px solid #003666' : '1px solid #dadce0',
                          background: syringeCapacityMl === cap ? '#003666' : '#ffffff',
                          color: syringeCapacityMl === cap ? '#ffffff' : '#3c4043',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          touchAction: 'manipulation'
                        }}
                      >
                        {cap} mL ({Math.round(cap * 100)} U)
                      </button>
                    ))}
                  </div>
                </div>

                {/* Progressive Disclosure: Custom Stepper only shown when toggled or active */}
                {(showCustomDose || customDose) && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#ffffff',
                    border: customDose ? '1.5px solid #1a73e8' : '1px solid #dadce0',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    minWidth: '210px',
                    flex: '0 1 260px'
                  }}>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        const step = targetDoseMg <= 2.5 ? 0.25 : 0.5;
                        const next = Math.max(0.1, Math.round((targetDoseMg - step) * 100) / 100);
                        setTargetDoseMg(next);
                        setCustomDose(String(next));
                      }}
                      style={{
                        background: '#f1f3f4',
                        border: '1px solid #dadce0',
                        borderRadius: '4px',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                      title="Decrease dose"
                    >
                      −
                    </button>

                    <input
                      type="number"
                      step="0.1"
                      min="0.05"
                      max="100"
                      placeholder={isEs ? 'Dosis mg...' : 'Enter mg...'}
                      value={customDose}
                      onChange={(e) => {
                        const valStr = e.target.value;
                        setCustomDose(valStr);
                        const num = parseFloat(valStr);
                        if (!isNaN(num) && num > 0) {
                          setTargetDoseMg(num);
                        }
                      }}
                      style={{
                        flex: 1,
                        minWidth: '64px',
                        border: 'none',
                        outline: 'none',
                        fontSize: '16px', /* Prevents iOS Safari auto-zoom */
                        fontWeight: 700,
                        color: '#202124',
                        textAlign: 'center',
                        background: 'transparent'
                      }}
                    />
                    <span style={{ fontSize: '0.74rem', color: '#5f6368', fontWeight: 700 }}>mg</span>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        const step = targetDoseMg < 2.5 ? 0.25 : 0.5;
                        const next = Math.round((targetDoseMg + step) * 100) / 100;
                        setTargetDoseMg(next);
                        setCustomDose(String(next));
                      }}
                      style={{
                        background: '#f1f3f4',
                        border: '1px solid #dadce0',
                        borderRadius: '4px',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                      title="Increase dose"
                    >
                      +
                    </button>

                    {customDose && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setCustomDose('');
                          setTargetDoseMg(defaultInitialDose);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#5f6368',
                          cursor: 'pointer',
                          fontSize: '0.95rem',
                          fontWeight: 700,
                          padding: '0 4px'
                        }}
                        title="Reset to default preset"
                      >
                        ×
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Calculated Results Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: '#f8fafc',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              marginBottom: '1rem'
            }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: '#5f6368', fontWeight: 700, textTransform: 'uppercase' }}>{tM.concentrationLbl}</span>
                <div style={{ fontSize: '1.05rem', fontWeight: 850, color: '#166534', fontFamily: 'monospace' }}>
                  {recon.concentrationDisplay}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#5f6368', fontWeight: 700, textTransform: 'uppercase' }}>{tM.drawVolumeLbl}</span>
                <div style={{ fontSize: '1.05rem', fontWeight: 850, color: '#003666', fontFamily: 'monospace' }}>
                  {recon.injectionVolumeDisplay}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#5f6368', fontWeight: 700, textTransform: 'uppercase' }}>{tM.syringeUnitsLbl}</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#1a73e8', fontFamily: 'monospace' }}>
                  {recon.syringeUnitsDisplay}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '0.68rem', color: '#5f6368', fontWeight: 700, textTransform: 'uppercase' }}>
                  {recon.usableDosesWithinStability < recon.dosesPerVial ? `${tM.usableDosesLbl} (${stabilityDays}d)` : tM.dosesPerVialLbl}
                </span>
                <div style={{ fontSize: '1.02rem', fontWeight: 850, color: '#334155', fontFamily: 'monospace' }}>
                  {recon.usableDosesWithinStability < recon.dosesPerVial
                    ? tM.usableOfTotal(recon.usableDosesWithinStability, recon.dosesPerVial)
                    : `${recon.dosesPerVial} ${tM.administrationsUnit}`}
                </div>
                <span style={{ fontSize: '0.64rem', color: '#5f6368', display: 'block', marginTop: '2px' }}>
                  {tM.lowDeadSpaceNote}
                </span>
              </div>
            </div>

            {/* Beyond-Use Date (+28d) + 1-Click Copy Summary Strip */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              background: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '6px',
              padding: '8px 12px',
              marginBottom: '1rem',
              fontSize: '0.75rem',
              color: '#334155'
            }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} color="#1a73e8" />
                <span>
                  {tM.discardTodayPrefix(stabilityDays)} <strong style={{ color: '#003666' }}>{beyondUseDateStr}</strong>
                </span>
              </span>
              <button
                type="button"
                onClick={handleCopyReconSummary}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '5px',
                  border: copiedReconSummary ? '1px solid #86efac' : '1px solid #cbd5e1',
                  background: copiedReconSummary ? '#f0fdf4' : '#f8fafc',
                  color: copiedReconSummary ? '#15803d' : '#003666',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="Copy patient-ready reconstitution instructions & beyond-use date"
              >
                {copiedReconSummary ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedReconSummary ? tM.copiedBtn : tM.copySummaryBtn}</span>
              </button>
            </div>

            {/* Clinical & Physical Guardrails Banner */}
            {Array.isArray(recon.guardrails) && recon.guardrails.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                {recon.guardrails.map((g) => {
                  const isErr = g.level === 'error';
                  const isWarn = g.level === 'warning';
                  const bg = isErr ? '#fef2f2' : isWarn ? '#fffbeb' : '#eff6ff';
                  const border = isErr ? '#fecaca' : isWarn ? '#fde68a' : '#bfdbfe';
                  const color = isErr ? '#991b1b' : isWarn ? '#92400e' : '#1e40af';
                  return (
                    <div
                      key={g.code}
                      style={{
                        background: bg,
                        border: `1px solid ${border}`,
                        borderLeft: `4px solid ${color}`,
                        borderRadius: '6px',
                        padding: '8px 12px',
                        fontSize: '0.76rem',
                        color,
                        lineHeight: 1.45,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px'
                      }}
                    >
                      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.77rem' }}>{g.title}</strong>
                        <span>{g.message}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Plain-Language Action Sentence directly above Syringe */}
            {!recon.hasBlockingError && (
              <div style={{
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                borderRadius: '8px',
                padding: '10px 14px',
                marginBottom: '0.85rem',
                fontSize: '0.82rem',
                color: '#0c4a6e',
                lineHeight: 1.45,
                fontWeight: 500
              }}>
                {tM.plainActionLine(
                  selectedBacVolume.toFixed(1),
                  selectedVialStrength,
                  targetDoseMg,
                  syringeCapacityMl,
                  recon.syringeUnitsU100,
                  recon.injectionVolumeDisplay
                )}
              </div>
            )}

            {/* Subordinate Precision Syringe Visualizer */}
            <PrecisionSyringeVisualizer
              targetDoseMg={targetDoseMg}
              injectionVolumeMl={recon.injectionVolumeMl}
              syringeUnitsU100={recon.syringeUnitsU100}
              maxSyringeUnits={recon.maxSyringeUnits}
            />
          </div>
        )}
      </section>

      {/* ── 2. Handling Stepper & Storage Guidelines ── */}
      {/* Quick Storage & Stability KPI Strip (Google Cloud Console Metrics Pattern) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '0.85rem',
        marginBottom: '1.25rem'
      }}>
        {/* Metric 1: Unopened Condition */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: '#e8f0fe',
            color: '#1a73e8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Archive size={16} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isDiagnostic ? 'Specimen Kit' : isOral ? 'Oral Sealed Bottle' : 'Unopened Storage'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1a73e8', lineHeight: 1.25, marginTop: '1px' }}>
              {isDiagnostic ? '15°C–25°C · 24 Mo' : isOral ? '15°C–25°C · Dry' : '-20°C Freezer · 24 Mo'}
            </div>
            <div style={{ fontSize: '0.66rem', color: '#5f6368', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isOral ? 'Room temperature' : isDiagnostic ? 'Ambient shelf-life' : 'Long-term preservation'}
            </div>
          </div>
        </div>

        {/* Metric 2: In-Use Reconstituted */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: '#e6f4ea',
            color: '#137333',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Snowflake size={16} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isDiagnostic ? 'Transit Specimen' : isOral ? 'Enteric Integrity' : 'In-Use Solution'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#137333', lineHeight: 1.25, marginTop: '1px' }}>
              {isDiagnostic ? '28 Days Ambient' : isOral ? '24 Mo Gastric-Resistant' : '2°C–8°C Refrig · 28 Days'}
            </div>
            <div style={{ fontSize: '0.66rem', color: '#5f6368', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isDiagnostic ? 'Whatman 903 matrix' : isOral ? 'Sealed with desiccant' : 'Bacteriostatic (BAC)'}
            </div>
          </div>
        </div>

        {/* Metric 3: Transit Tolerance */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: '#f1f5f9',
            color: '#003666',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <ShieldCheck size={16} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Transit Tolerance
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#003666', lineHeight: 1.25, marginTop: '1px' }}>
              {isDiagnostic ? '≤28 Days Ambient' : isOral ? '15°C–25°C Dry' : 'Up to 30 Days (20°C–25°C)'}
            </div>
            <div style={{ fontSize: '0.66rem', color: '#5f6368', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isDiagnostic ? 'Prepaid courier mailer' : isOral ? 'Moisture-proof container' : 'Deep-vacuum lyophilization'}
            </div>
          </div>
        </div>

        {/* Metric 4: Pharmacopeia Standard */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: '#e6f4ea',
            color: '#188038',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <CheckCircle2 size={16} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Standard
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', lineHeight: 1.25, marginTop: '1px' }}>
              USP / Ph. Eur.
            </div>
            <div style={{ fontSize: '0.66rem', color: '#137333', marginTop: '1px', fontWeight: 600 }}>
              Validated Protocol
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Handling Stepper & Storage Guidelines (Sequential Flow) ── */}
      <section style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }}>
        {/* Stepwise Handling Protocol — Linear Row Mode */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)'
        }}>
          {/* GCP Table/Panel Header */}
          <div style={{
            background: '#f8f9fa',
            borderBottom: '1px solid #dadce0',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FlaskConical size={15} color="#003666" />
              <span style={{
                fontSize: '0.80rem',
                fontWeight: 700,
                color: '#202124',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                {isDiagnostic ? 'Specimen Collection Protocol' :
                 isSpray ? 'Intranasal Aseptic Administration' :
                 isPen ? 'Multi-Dose Pen Procedure' :
                 isSublingual ? 'Sublingual Administration' :
                 isOral ? 'Oral Enteric Ingestion' :
                 'Aseptic Reconstitution & Handling'}
              </span>
            </div>
            <span style={{
              fontSize: '0.68rem',
              fontWeight: 600,
              color: '#5f6368',
              background: '#e8eaed',
              padding: '2px 8px',
              borderRadius: '12px'
            }}>
              6 Steps
            </span>
          </div>

          {/* Linear Step Rows */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {(isDiagnostic ? [
              { step: 1, title: 'Patient Preparation & Verification', summary: `Confirm 8–12h fast; verify lot ${effectiveBatch}`, detail: 'Drink 1–2 glasses of water 30 minutes prior to improve peripheral microvascular perfusion. Avoid taking fish oil or lipid supplements for 48 hours prior to baseline sampling.' },
              { step: 2, title: 'Warm Water Perfusion Stimulation', summary: 'Wash hands with warm soapy water for 2 minutes', detail: 'Warmth dilates digital capillaries, ensuring effortless blood flow. Dry thoroughly with a clean lint-free towel.' },
              { step: 3, title: 'Sterile Antisepsis & Puncture', summary: 'Disinfect side of fingertip; trigger safety lancet', detail: 'Clean the lateral side of the middle or ring finger with the included 70% isopropyl alcohol wipe. Place sterile lancet firmly against skin and press activation button.' },
              { step: 4, title: 'Capillary Spotting on Whatman Card', summary: 'Wipe first drop; saturate 3–4 collection circles', detail: 'Wipe away the very first drop with sterile gauze. Allow large, hanging drops of blood to fall directly onto the circles of the Whatman 903 collection card without touching the paper to your skin.' },
              { step: 5, title: 'Horizontal Ambient Drying', summary: 'Air-dry horizontally for 20 minutes at room temp', detail: 'Keep the card flat on a clean surface away from direct sunlight, air conditioners, or heat sources. Do not close or fold the card until spots are completely dry and dark red.' },
              { step: 6, title: 'Desiccant Packaging & Dispatch', summary: 'Seal in moisture-barrier pouch with desiccant; ship', detail: 'Place dried card into the biohazard envelope with the desiccant pack. Insert the completed requisition form into the prepaid postal mailer and dispatch to the accredited laboratory.' }
            ] : isSpray ? [
              { step: 1, title: 'Verify & Remove Cap', summary: `Remove dust cap; confirm lot ${effectiveBatch}`, detail: 'Check actuator nozzle for cleanliness. Maintain sterile integrity and ensure the tip is free from debris.' },
              { step: 2, title: 'Prime Pump (First Use)', summary: 'Pump 2 times into air until fine mist appears', detail: 'Hold bottle upright. Priming ensures the calibrated 0.1 mL metering chamber is completely filled. Only prime prior to the very first dose.' },
              { step: 3, title: 'Prepare Nasal Cavity', summary: 'Gently blow nose before administration', detail: 'Clearing excess mucus ensures maximum direct peptide contact with the highly vascularized nasal mucosa.' },
              { step: 4, title: 'Position & Insuflation (45°)', summary: 'Aim tip outward toward lateral eye/ear wall', detail: 'Tilt head slightly forward. Insert nozzle ~1 cm into nostril. Avoid spraying directly against the sensitive central nasal septum.' },
              { step: 5, title: 'Actuate & Inhale Gently', summary: `Depress pump firmly while taking a calm breath`, detail: 'Do not sniff aggressively or tilt head backward. Gentle breathing allows the mist to settle evenly over nasal turbinates.' },
              { step: 6, title: 'Wipe & Store', summary: 'Clean nozzle with sterile tissue; refrigerate (2°C–8°C)', detail: 'Replace cap firmly. Keep container standing upright to avoid pump blockage or micro-leakage.' },
            ] : isPen ? [
              { step: 1, title: 'Inspect Pen & Solution', summary: `Confirm solution clarity; verify lot ${effectiveBatch}`, detail: 'Ensure solution inside the glass cartridge is clear and particle-free. Allow refrigerated pen to reach comfortable room temp before injection.' },
              { step: 2, title: 'Attach Sterile Needle', summary: 'Screw fresh 31G/32G 4mm pen needle firmly onto pen', detail: 'Peel paper tab, screw needle straight onto the pen thread, and remove outer and inner protective shields.' },
              { step: 3, title: 'Air Shot Safety Check', summary: 'Dial 1–2 test clicks and press button upright', detail: 'Tap cartridge lightly so bubbles rise to top. Depress button until a drop appears at needle tip to confirm zero air blockage.' },
              { step: 4, title: 'Dial Prescribed Dose', summary: `Turn click selector to align with ${penClicks} clicks`, detail: 'Align the exact prescribed dose in the display window. If you dial past your dose, turn the dial backwards to correct.' },
              { step: 5, title: 'SubQ Injection (90° Angle)', summary: 'Insert needle at 90° into abdomen, thigh, or upper arm', detail: 'Disinfect skin with 70% IPA. Inject into abdomen (≥ 5 cm from navel), anterolateral thigh, or back of upper arm; rotate site every dose to prevent lipodystrophy or irritation. Hold button 6–10s before withdrawing.' },
              { step: 6, title: 'Discard Needle Safely', summary: 'Unscrew needle into sharps bin; replace pen cap', detail: 'Never leave the needle attached to the pen between doses to prevent air ingress and liquid evaporation.' },
            ] : isSublingual ? [
              { step: 1, title: 'Inspect & Agitate', summary: `Confirm seal integrity; verify lot ${effectiveBatch}`, detail: 'Gently invert bottle 3–5 times. Ensure uniform distribution of active peptide throughout the sublingual suspension vehicle.' },
              { step: 2, title: 'Draw Calibrated Dose', summary: `Draw ${dropperVolumeMl.toFixed(2)} mL using graduated pipette`, detail: 'Squeeze rubber bulb, insert into bottle, and release to draw liquid up to the calibrated volume mark.' },
              { step: 3, title: 'Deposit Under Tongue', summary: 'Place droplets on floor of mouth beneath tongue', detail: 'Raise tongue to roof of mouth. Dispense the liquid directly over the sublingual vascular venous plexus.' },
              { step: 4, title: 'Hold for 60–90 Seconds', summary: 'Maintain under tongue without swallowing', detail: 'Crucial for bioavailability: transmucosal venous absorption bypasses first-pass hepatic metabolism. Swallow remaining liquid after 90 seconds.' },
              { step: 5, title: 'Post-Dose Fasting', summary: 'No drinking, eating, or rinsing for 15 minutes', detail: 'Preserves residual mucosal absorption window and prevents premature wash-out.' },
              { step: 6, title: 'Seal & Store', summary: 'Close tightly; store in cool dry place (15°C–25°C)', detail: 'Keep bottle upright away from moisture, heat sources, and direct light.' },
            ] : isOral ? [
              { step: 1, title: 'Inspect Blister/Bottle', summary: `Verify seal and confirmation of lot ${effectiveBatch}`, detail: 'Confirm capsules are intact and dry. Ensure no moisture intrusion in the container.' },
              { step: 2, title: 'Morning Administration', summary: 'Administer upon waking on an empty stomach', detail: 'Gastric-resistant capsules require minimal food/acid competition in the stomach for optimal passage to the duodenum.' },
              { step: 3, title: 'Swallow Whole with Water', summary: 'Drink 200–250 mL of room-temperature water', detail: 'Never crush, chew, or open enteric-coated capsules. The coating is essential to shield peptides from stomach acid.' },
              { step: 4, title: 'Absorption Fasting', summary: 'Wait 30–45 minutes before morning coffee or food', detail: 'Allows the capsule to pass through the stomach and release intact peptide in the alkaline small intestine.' },
              { step: 5, title: 'Storage & Desiccant', summary: 'Store dry at 15°C–25°C; do NOT refrigerate', detail: 'Refrigeration causes condensation inside the bottle which damages enteric capsules. Keep desiccant pack inside.' },
            ] : [
              { step: 1, title: 'Disinfect & Verify', summary: `Clean stopper with 70% IPA; verify lot ${effectiveBatch}`, detail: 'Air-dry for 30s. Maintain sterile technique and confirm lot label.' },
              { step: 2, title: 'Reconstitute', summary: `Add ${selectedBacVolume.toFixed(1)} mL Bacteriostatic Water`, detail: 'Direct stream gently against inside vial wall.' },
              { step: 3, title: 'Dissolve gently', summary: 'Swirl smoothly — never shake', detail: 'Avoid foam or bubble formation.' },
              { step: 4, title: 'Draw dose', summary: `Draw ${recon.syringeUnitsU100} U (${recon.injectionVolumeMl} mL) in U-100 syringe`, detail: 'Invert vial vertically, confirm volume alignment.' },
              { step: 5, title: 'Administer & Rotate Site', summary: 'SubQ injection at 45–90° · Rotate site every dose', detail: 'Inject into abdomen (≥ 5 cm from navel), anterolateral thigh, or back of upper arm. Rotate injection site each administration to prevent lipodystrophy or local irritation.' },
              { step: 6, title: 'Store', summary: 'Refrigerate (2°C–8°C)', detail: `Keep protected from light. Never refreeze. Discard ${stabilityDays} days after reconstitution (if mixed today: ${beyondUseDateStr}).` },
            ]).map((item, idx, arr) => {
              const isExp = expandedSteps[item.step];
              const isLast = idx === arr.length - 1;
              return (
                <div
                  key={item.step}
                  style={{
                    borderBottom: isLast ? 'none' : '1px solid #f1f3f4',
                    background: isExp ? '#f8f9fa' : '#ffffff',
                    transition: 'background 0.15s ease'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setExpandedSteps(prev => ({ ...prev, [item.step]: !prev[item.step] }));
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      gap: '10px',
                      minHeight: '44px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: '#e8f0fe',
                        color: '#1a73e8',
                        fontSize: '0.70rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {item.step}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap', minWidth: 0 }}>
                        <strong style={{ fontSize: '0.78rem', color: '#202124', fontWeight: 600 }}>{item.title}</strong>
                        <span style={{ fontSize: '0.72rem', color: '#5f6368' }}>— {item.summary}</span>
                      </div>
                    </div>
                    {isExp ? <ChevronUp size={14} color="#5f6368" /> : <ChevronDown size={14} color="#5f6368" />}
                  </button>
                  {isExp && (
                    <div style={{ padding: '0 14px 10px 44px', fontSize: '0.72rem', color: '#3c4043', lineHeight: 1.5 }}>
                      {item.detail}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cold-Chain & Beyond-Use Stability — Full Width & Progressive Disclosure */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* GCP Table/Panel Header */}
          <div style={{
            background: '#f8f9fa',
            borderBottom: '1px solid #dadce0',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Thermometer size={15} color="#003666" />
              <span style={{
                fontSize: '0.80rem',
                fontWeight: 700,
                color: '#202124',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                {isDiagnostic ? 'Specimen Stability & Logistics' :
                 isOral ? 'Storage & Climate Standards' : 
                 'Cold Chain & Beyond-Use Stability'}
              </span>
            </div>
            <span style={{
              fontSize: '0.66rem',
              fontWeight: 600,
              color: '#137333',
              background: '#e6f4ea',
              border: '1px solid #ceead6',
              padding: '2px 8px',
              borderRadius: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#188038' }} />
              USP / Ph. Eur. Validated
            </span>
          </div>

          {/* Standardized Storage Summary Table (Full Width GCP DataTable Style) */}
          {!isDiagnostic && !isOral && (
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #f1f3f4',
              overflowX: 'auto',
              background: '#ffffff'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Standard Stability Matrix
                </span>
                <span style={{ fontSize: '0.66rem', color: '#64748b' }}>
                  Microbiological & Chromatographic Specification
                </span>
              </div>
              <DataTable
                pagination={false}
                enableAskAtlas={false}
                columns={[
                  {
                    key: 'state',
                    label: 'Product State',
                    render: (val) => <span style={{ fontWeight: 600, color: '#0f172a' }}>{val}</span>,
                  },
                  {
                    key: 'temp',
                    label: 'Recommended Temp',
                    render: (val, row) => (
                      <span style={{ background: row.bg, color: row.color, padding: '2px 6px', borderRadius: '4px', fontWeight: 600, fontSize: '0.68rem' }}>
                        {val}
                      </span>
                    ),
                  },
                  {
                    key: 'period',
                    label: 'Max Stability Period',
                    render: (val) => <span style={{ color: '#334155', fontWeight: 500 }}>{val}</span>,
                  },
                  {
                    key: 'instruction',
                    label: 'Key Handling Instruction',
                    render: (val) => <span style={{ color: '#64748b' }}>{val}</span>,
                  },
                ]}
                data={[
                  {
                    id: 'lyo-long',
                    state: 'Lyophilized (unopened) — Long-term',
                    temp: '−20°C (freezer)',
                    bg: '#e0f2fe',
                    color: '#0284c7',
                    period: 'Up to 24 months*',
                    instruction: 'Keep sealed with desiccant; protect from direct light',
                  },
                  {
                    id: 'lyo-transit',
                    state: 'Lyophilized (unopened) — Transit',
                    temp: '20°C–25°C (ambient)',
                    bg: '#fef3c7',
                    color: '#b45309',
                    period: 'Up to 30 days*',
                    instruction: 'Avoid prolonged heat exposure (>30°C); thermal buffering',
                  },
                  {
                    id: 'recon-bac',
                    state: 'Reconstituted (bacteriostatic water)',
                    temp: '2°C–8°C (refrigerated)',
                    bg: '#dcfce7',
                    color: '#15803d',
                    period: 'Up to 28 days*',
                    instruction: 'Do not freeze; minimize mechanical agitation',
                  },
                  {
                    id: 'recon-sterile',
                    state: 'Reconstituted (sterile water)',
                    temp: '2°C–8°C (refrigerated)',
                    bg: '#dcfce7',
                    color: '#15803d',
                    period: 'Single-use / 24–48 h*',
                    instruction: 'Administer immediately; discard unused remaining portion',
                  },
                ]}
              />
              <div style={{ fontSize: '0.66rem', color: '#94a3b8', marginTop: '6px', fontStyle: 'italic' }}>
                *Subject to peptide-specific degradation kinetics and analytical release specifications.
              </div>
            </div>
          )}

          {/* Linear Specification Rows */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>

            {/* Line 1: Primary Unopened Condition */}
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #f1f3f4',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Archive size={14} color="#1a73e8" />
                  <strong style={{ fontSize: '0.78rem', color: '#202124', fontWeight: 600 }}>
                    {isDiagnostic ? 'Unopened Specimen Collection Kit' :
                     isSpray ? 'Nasal Spray Solution (Unopened)' :
                     isPen ? 'Pre-filled Cartridge (Unopened)' :
                     isSublingual ? 'Sublingual Vehicle (Sealed)' :
                     isOral ? 'Oral Capsules in Sealed Bottle' :
                     'Lyophilized Dry Powder (Unopened)'}
                  </strong>
                </div>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#1a73e8',
                  background: '#e8f0fe',
                  padding: '2px 7px',
                  borderRadius: '4px'
                }}>
                  {isDiagnostic ? '15°C–25°C · 24 Mo' :
                   isOral ? '15°C–25°C · Dry' :
                   '-20°C Freezer · 24 Mo'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.45 }}>
                {isDiagnostic ? 'Store collection kit at ambient room temperature (15°C–25°C). Stable on shelf for up to 24 months before sampling. Keep dry and protected from direct sunlight.' :
                 isSpray ? 'Store at 2°C–8°C (Refrigerated). Protect from heat and direct sunlight. Transit stable up to 14 days at ambient 20°C–25°C.' :
                 isPen ? 'Store refrigerated at 2°C–8°C. Do NOT freeze. Stable in transit in temperature-controlled packaging.' :
                 isSublingual ? 'Store in a cool, dry location (15°C–25°C). Avoid freezer storage. Protect from strong light.' :
                 isOral ? 'Store at controlled room temperature (15°C–25°C). Keep bottle tightly capped with desiccant. Do not store in bathrooms or refrigerators.' :
                 'Store at -20°C (Freezer) for up to 24 months. Stable at room temperature (20°C–25°C) for short-term transit (up to 30 days). Protect from direct light.'}
              </p>
            </div>

            {/* Line 2: In-Use Reconstituted Condition */}
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #f1f3f4',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Snowflake size={14} color="#137333" />
                  <strong style={{ fontSize: '0.78rem', color: '#202124', fontWeight: 600 }}>
                    {isDiagnostic ? 'Dried Blood Spot Transit Stability' :
                     isSpray ? 'In-Use Nasal Spray Stability' :
                     isPen ? 'In-Use Pen Stability (Active Period)' :
                     isSublingual ? 'Opened Dropper Stability' :
                     isOral ? 'Enteric Integrity & Shelf-Life' :
                     'Reconstituted Solution (In Use)'}
                  </strong>
                </div>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#137333',
                  background: '#e6f4ea',
                  padding: '2px 7px',
                  borderRadius: '4px'
                }}>
                  {isDiagnostic ? '28 Days Ambient' :
                   isOral ? '24 Mo Gastro-Resistant' :
                   '2°C–8°C Refrig · 28 Days'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.45 }}>
                {isDiagnostic ? 'Once dried onto Whatman 903 matrix and sealed with desiccant, biological fatty acid specimens are stable at ambient temperature for up to 28 days during transit.' :
                 isSpray ? 'Refrigerate at 2°C–8°C after first use. Solution maintains stability for up to 28 days* post-opening. Keep upright.' :
                 isPen ? 'Once attached, in-use pen may be kept at room temperature < 25°C or refrigerated for up to 28 days*. Remove needle after each injection.' :
                 isSublingual ? 'Maintains chemical potency for up to 28 days* after opening when stored protected from heat and light.' :
                 isOral ? 'Enteric coating remains gastro-resistant for 24 months* from manufacturing date when stored dry and sealed.' :
                 'Refrigerate at 2°C–8°C (Do not freeze). When reconstituted with bacteriostatic water (0.9% benzyl alcohol), microbiological safety is preserved and potency is typically maintained for up to 28 days*. Note: Bacteriostatic water preserves microbiological safety but does not guarantee 28-day stability for all peptides; chemical degradation rates depend on the specific peptide sequence, pH, and formulation. When reconstituted with sterile water for injection, use immediately or within 24–48 hours refrigerated.'}
              </p>
            </div>

            {/* Line 3: Progressive Disclosure Accordion for Transit Stability & Courier Delivery */}
            {!isDiagnostic && !isOral && (
              <div style={{ borderBottom: '1px solid #f1f3f4' }}>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsTransitDetailsOpen(prev => !prev);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    border: 'none',
                    background: isTransitDetailsOpen ? '#f8f9fa' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    gap: '8px',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isTransitDetailsOpen) e.currentTarget.style.background = '#f8fafc';
                  }}
                  onMouseLeave={(e) => {
                    if (!isTransitDetailsOpen) e.currentTarget.style.background = '#ffffff';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <ShieldCheck size={15} color="#003666" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                      Transit Stability & Courier Delivery Guidelines
                    </span>
                    <span style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      color: '#003666',
                      background: '#f1f5f9',
                      padding: '2px 7px',
                      borderRadius: '4px',
                      flexShrink: 0
                    }}>
                      Up to 30 Days Ambient Transit*
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>
                      {isTransitDetailsOpen ? 'Hide Logistics' : 'View Logistics'}
                    </span>
                    {isTransitDetailsOpen ? <ChevronUp size={14} color="#64748b" /> : <ChevronDown size={14} color="#64748b" />}
                  </div>
                </button>

                {isTransitDetailsOpen && (
                  <div style={{
                    padding: '12px 16px',
                    background: '#fafbfc',
                    borderTop: '1px solid #f1f3f4',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    <p style={{ margin: 0, fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.45 }}>
                      <strong style={{ color: '#202124' }}>Vacuum-Sealed Solid-State Preservation:</strong> Lyophilized peptides are deep-vacuum freeze-dried with &lt;1% residual moisture. In the absence of aqueous solvent, hydrolytic cleavage and enzymatic degradation pathways are significantly restricted. Unopened solid-state vials maintain analytical stability at controlled room temperature (20°C–25°C) for <strong>up to 30 days in transit*</strong> without meaningful loss of chromatographic purity.
                    </p>

                    {/* Sub-lines in compact GCP table format */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '8px',
                      marginTop: '4px'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px',
                        fontSize: '0.70rem',
                        color: '#3c4043',
                        lineHeight: 1.35,
                        background: '#ffffff',
                        border: '1px solid #e8eaed',
                        padding: '8px 10px',
                        borderRadius: '6px'
                      }}>
                        <Check size={12} color="#188038" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span><strong>Customs & Transit:</strong> International transit (5–14 business days) and temporary customs holds are well-tolerated by unopened vials.</span>
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px',
                        fontSize: '0.70rem',
                        color: '#3c4043',
                        lineHeight: 1.35,
                        background: '#ffffff',
                        border: '1px solid #e8eaed',
                        padding: '8px 10px',
                        borderRadius: '6px'
                      }}>
                        <Check size={12} color="#188038" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span><strong>Thawed Cold Packs:</strong> Normal upon delivery; phase packs buffer thermal spikes. Thawed packs do not indicate product degradation.</span>
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px',
                        fontSize: '0.70rem',
                        color: '#3c4043',
                        lineHeight: 1.35,
                        background: '#ffffff',
                        border: '1px solid #e8eaed',
                        padding: '8px 10px',
                        borderRadius: '6px'
                      }}>
                        <Snowflake size={12} color="#003666" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span><strong>Storage Action:</strong> Place in refrigerator (2°C–8°C) for short-term use, or freezer (−20°C) for long-term storage.</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Line 4: Physical Vial Label Dispensing */}
            <div style={{
              padding: '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              background: '#fafbfc'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Physical Label Dispensing
                </span>
                <span style={{ fontSize: '0.68rem', color: '#64748b' }}>
                  Standard clinical thermal & A4 templates
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                {[
                  { 
                    key: '38x90', 
                    format: '38x90', 
                    label: '38×90 mm Thermal Label', 
                    desc: 'Vial & outer carton sticker',
                    icon: <Printer size={14} color="#003666" />, 
                    title: 'Patient Label — 38×90 mm' 
                  },
                  { 
                    key: 'sheet', 
                    format: 'sheet_a4', 
                    label: 'A4 Dispensing Sheet (×8)', 
                    desc: 'Batch print for clinical trays',
                    icon: <FileText size={14} color="#003666" />, 
                    title: 'Patient Labels — A4 Sheet (×8)' 
                  },
                ].map((opt) => {
                  const qs = new URLSearchParams({ format: opt.format, type: 'client' });
                  if (activeFormat?.id) { qs.set('presentation', activeFormat.id); }
                  const doseLabel = selectedStrength?.name || selectedStrength?.dosage || '';
                  if (doseLabel) qs.set('dose', doseLabel);
                  if (effectiveBatch) qs.set('batch', effectiveBatch);
                  if (lang && lang !== 'en') qs.set('lang', lang);
                  const base = `/api/vial-label/${encodeURIComponent(slug)}?${qs.toString()}`;
                  return (
                    <button
                      key={opt.key}
                      id={`prep-label-preview-${opt.key}`}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setLabelPreview({
                          url: base,
                          downloadUrl: `${base}&download=1`,
                          title: opt.title,
                          subtitle: [activeFormat?.name, doseLabel, effectiveBatch].filter(Boolean).join(' · '),
                          name: `label_${slug}_${opt.format}.pdf`,
                        });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 10px',
                        background: '#ffffff',
                        border: '1px solid #dadce0',
                        borderRadius: '6px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        minHeight: '44px'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#1a73e8';
                        e.currentTarget.style.background = '#f8f9fa';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#dadce0';
                        e.currentTarget.style.background = '#ffffff';
                      }}
                      title="Preview before printing"
                    >
                      <div style={{ 
                        width: '28px', 
                        height: '28px', 
                        borderRadius: '4px', 
                        background: '#e8f0fe', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        flexShrink: 0 
                      }}>
                        {opt.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#202124', lineHeight: 1.2 }}>
                          {opt.label}
                        </div>
                        <div style={{ fontSize: '0.66rem', color: '#5f6368', marginTop: '2px', lineHeight: 1.2 }}>
                          {opt.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <DocumentPreviewModal
                isOpen={!!labelPreview}
                onClose={() => setLabelPreview(null)}
                fileUrl={labelPreview?.url}
                downloadUrl={labelPreview?.downloadUrl}
                downloadName={labelPreview?.name}
                title={labelPreview?.title}
                subtitle={labelPreview?.subtitle}
              />
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
