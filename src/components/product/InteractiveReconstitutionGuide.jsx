"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import Link from 'next/link';
import DataTable from '@/components/ui/DataTable';
import './InteractiveReconstitutionGuide.css';
import { 
  FlaskConical, 
  Thermometer, 
  CheckCircle2, 
  AlertTriangle, 
  Info,
  Sparkles,
  Droplets,
  ShieldCheck,
  ShieldAlert,
  Activity,
  ClipboardList,
  ExternalLink,
  ChevronDown,
  FileText,
  Layers,
  Syringe
} from '@/lib/icons';
import ClinicalHandlingProtocolStepper from './ClinicalHandlingProtocolStepper';
import ProtocolCycleVialProcurementMatrix from './ProtocolCycleVialProcurementMatrix';
import VialReconstitutionLabelModal from './VialReconstitutionLabelModal';
import notifier from '@/services/NotificationService';
import { triggerHaptic } from '@/utils/haptics';
import { getTranslations } from '../../utils/productTranslations';
import { getReconstitutionBaseline, parseMgFromPresentation } from '../../utils/reconstitutionBaseline';
import { resolveClinicalCompoundDose } from '../../utils/clinicalDosingEngine';
import { getPhaseVialStrategy } from '../../services/protocol_finder_2_0_protocols_bundle/ScientificStandards';
import { calculateReconstitution } from './monograph/monographCalculationEngine';

// ── Static preset arrays — defined outside component to avoid re-allocation ───
const BAC_PRESETS = Object.freeze([1.0, 2.0, 2.5, 3.0, 5.0]);
const DOSE_PRESETS_MG = Object.freeze([0.5, 1.0, 2.5, 5.0, 7.5, 10.0]);
const BLEND_DOSE_PRESETS_MG = Object.freeze([0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0]);
const DOSE_PRESETS_MCG = Object.freeze([100, 250, 500, 750, 1000]);
const PEN_DOSE_PRESETS_MG = Object.freeze([0.25, 0.5, 1.0, 2.0, 2.5, 5.0]);
const PEN_DOSE_PRESETS_MCG = Object.freeze([100, 250, 500, 750, 1000]);

/**
 * Resolves dosage and unit specifically for the target peptide compound from a protocol phase
 */
function extractDoseFromProtocolPhase(phase, phaseIndex, totalPhases, product, vMg = 10) {
  const pName = String(product?.name || product?.slug || product?.id || '').toLowerCase();
  
  // 1. Check phase compounds / items / products
  const compoundsList = [
    ...(Array.isArray(phase?.compounds) ? phase.compounds : []),
    ...(Array.isArray(phase?.items) ? phase.items : []),
    ...(Array.isArray(phase?.drugs_used) ? phase.drugs_used : []),
    ...(Array.isArray(phase?.products) ? phase.products : []),
    ...(Array.isArray(phase?.drugs) ? phase.drugs : [])
  ];

  let matchedCompound = compoundsList.find(c => {
    const cName = String(c.name || c.product_name || c.title || c.compound || '').toLowerCase();
    const cId = String(c.id || c.productId || '').toLowerCase();
    return cName.includes(pName) || pName.includes(cName) || (cId && pName.includes(cId));
  });

  if (!matchedCompound && compoundsList.length > 0) {
    matchedCompound = compoundsList[0];
  }

  const res = resolveClinicalCompoundDose(matchedCompound, phase, phaseIndex, totalPhases, product?.name, vMg);
  return { dose: res.doseVal, unit: res.doseUnit };
}

/**
 * InteractiveReconstitutionGuide
 * ─────────────────────────────────────────────────────────────────────────────
 * Zero-Trust Clinical Reconstitution Simulator & Precision U-100 Syringe Visualizer.
 * 
 * Security Guarantees:
 * - Pure client-side computation (Zero network requests, zero auth dependency)
 * - Zero route leaks (No external links to authenticated or commercial portals)
 * - Safe clamped inputs (Zero division-by-zero, NaN, or buffer overflows)
 */
export default function InteractiveReconstitutionGuide({ 
  product, 
  selectedStrength, 
  availableStrengths = [],
  activeFormatId = 'vial',
  activeFormat = null,
  availableFormats = [],
  onFormatChange = null,
  onStrengthChange = null,
  supplierName = '',
  lang = 'en',
  primaryProtocol = null,
  associatedProtocols = [],
  initialPhase = null
}) {
  const t = getTranslations(lang);

  const [selectedProtocolId, setSelectedProtocolId] = useState(() => {
    return primaryProtocol?.id || primaryProtocol?.slug || (associatedProtocols?.find(p => p.isPrimary)?.id || associatedProtocols[0]?.id || null);
  });

  const activeSelectedProtocol = useMemo(() => {
    if (!Array.isArray(associatedProtocols) || associatedProtocols.length === 0) return primaryProtocol;
    const found = associatedProtocols.find(p => (p.id === selectedProtocolId || p.slug === selectedProtocolId));
    return found || primaryProtocol || associatedProtocols[0];
  }, [associatedProtocols, selectedProtocolId, primaryProtocol]);

  // Synchronize active protocol when props change
  useEffect(() => {
    if (primaryProtocol?.id || primaryProtocol?.slug) {
      if (!selectedProtocolId) {
        setSelectedProtocolId(primaryProtocol.id || primaryProtocol.slug);
      }
    } else if (associatedProtocols && associatedProtocols.length > 0 && !selectedProtocolId) {
      const best = associatedProtocols.find(p => p.isPrimary) || associatedProtocols[0];
      setSelectedProtocolId(best.id || best.slug);
    }
  }, [primaryProtocol, associatedProtocols, selectedProtocolId]);

  const isPenOrCartridge = useMemo(() => {
    const fId = String(activeFormatId || '').toLowerCase();
    const fName = String(activeFormat?.name || '').toLowerCase();
    return fId.includes('pen') || fId.includes('cartridge') || fName.includes('pen') || fName.includes('cartridge');
  }, [activeFormatId, activeFormat]);

  const isCartridge = useMemo(() => {
    const fId = String(activeFormatId || '').toLowerCase();
    const fName = String(activeFormat?.name || '').toLowerCase();
    return fId.includes('cartridge') || fName.includes('cartridge');
  }, [activeFormatId, activeFormat]);


  const isSpray = useMemo(() => {
    const fId = String(activeFormatId || '').toLowerCase();
    const fName = String(activeFormat?.name || '').toLowerCase();
    return fId.includes('spray') || fName.includes('spray');
  }, [activeFormatId, activeFormat]);

  const isOral = useMemo(() => {
    const fId = String(activeFormatId || '').toLowerCase();
    const fName = String(activeFormat?.name || '').toLowerCase();
    return fId.includes('capsule') || fId.includes('tablet') || fName.includes('capsule') || fName.includes('tablet') || fId.includes('oral') || fName.includes('oral');
  }, [activeFormatId, activeFormat]);

  // Detect whether this compound is a multi-peptide blend (e.g. KLOW, GLOW)
  const isBlend = useMemo(() => {
    const rawStr = selectedStrength?.name || selectedStrength?.id || product?.name || '';
    const s = String(rawStr).toLowerCase();
    const pName = String(product?.name || '').toLowerCase();
    return s.includes('+') || s.includes('|') || s.includes('/') || pName.includes('klow') || pName.includes('glow') || pName.includes('blend');
  }, [selectedStrength, product]);

  // Extract initial numeric vial content (mg) using O(1) centralized fast parser
  const initialVialMg = useMemo(() => {
    const rawStr = selectedStrength?.name || selectedStrength?.id || product?.name || '';
    return parseMgFromPresentation(rawStr);
  }, [selectedStrength, product]);

  // Dynamic clinical starting titration dose (Phase 1) tailored specifically to each peptide compound
  const getClinicalPhase1Dose = (prod, mgVal = 10) => {
    const pName = String(prod?.name || prod?.slug || prod?.id || '').toLowerCase();
    const mg = Number(mgVal) || 10;

    // 1. Semaglutide & Cagrilintide: Clinical Phase 1 starts at 0.25 mg
    if (pName.includes('semaglutide') || pName.includes('cagrilintide')) {
      return { dose: 0.25, unit: 'mg' };
    }
    // 2. Tirzepatide: Clinical Phase 1 starts at 2.5 mg (standard FDA/clinical starting titration)
    if (pName.includes('tirzepatide')) {
      return { dose: 2.5, unit: 'mg' };
    }
    // 3. Retatrutide & Tri-Agonist Metabolic Peptides: Clinical Phase 1 starts at 1.0 mg (or 2.0 mg for large vials > 10mg)
    if (pName.includes('retatrutide') || pName.includes('glp')) {
      return { dose: mg <= 10 ? 1.0 : 2.0, unit: 'mg' };
    }
    // 4. TB-500 / Thymosin Beta-4: 1.0 mg or 1.25 mg
    if (pName.includes('tb-500') || pName.includes('tb500') || pName.includes('thymosin')) {
      return { dose: mg <= 5 ? 1.0 : 1.25, unit: 'mg' };
    }
    // 5. GHK-Cu: 1.0 mg
    if (pName.includes('ghk')) {
      return { dose: 1.0, unit: 'mg' };
    }
    // 6. PT-141 / Bremelanotide & Tesamorelin: 1.0 mg
    if (pName.includes('pt-141') || pName.includes('bremelanotide') || pName.includes('tesamorelin')) {
      return { dose: 1.0, unit: 'mg' };
    }
    // 7. MOTS-c & SS-31: 2.0 mg / 2.5 mg
    if (pName.includes('mots') || pName.includes('ss-31') || pName.includes('elamipretide')) {
      return { dose: mg <= 5 ? 2.0 : 2.5, unit: 'mg' };
    }
    // 8. NAD+: 25 mg or 50 mg
    if (pName.includes('nad')) {
      return { dose: mg >= 500 ? 50 : 25, unit: 'mg' };
    }
    // 9. Micro-dosed compounds: BPC-157, Epithalon, CJC-1295, Ipamorelin, Sermorelin, MT-2 (250 mcg)
    if (pName.includes('bpc') || pName.includes('epithalon') || pName.includes('ipamorelin') || pName.includes('cjc') || pName.includes('sermorelin') || pName.includes('mt2') || pName.includes('melanotan') || mg <= 2) {
      return { dose: 250, unit: 'mcg' };
    }
    // Fallback: Safe titration at ~10-15% of vial (between 0.25 mg and 1.0 mg)
    const fallbackDose = +(Math.max(0.25, Math.min(1.0, mg * 0.1)).toFixed(2));
    return { dose: fallbackDose, unit: 'mg' };
  };

  // Determine the authoritative protocol baseline using O(1) table lookup
  const baselineState = useMemo(() => {
    const baseMg = initialVialMg || 5;
    const { baseBac } = getReconstitutionBaseline(baseMg, isBlend);
    const p1 = getClinicalPhase1Dose(product, baseMg);
    return { baseMg, baseBac, baseDose: p1.dose, baseUnit: p1.unit };
  }, [initialVialMg, isBlend, product]);

  // Interactive state — strictly begins at Phase 1 protocol dose of this specific peptide
  const [vialMg, setVialMg] = useState(initialVialMg);
  const [bacWaterMl, setBacWaterMl] = useState(() => baselineState.baseBac);
  const [doseUnit, setDoseUnit] = useState(() => baselineState.baseUnit);
  const [doseValue, setDoseValue] = useState(() => baselineState.baseDose);
  const [selectedPhaseId, setSelectedPhaseId] = useState(null);
  const [activeStep, setActiveStep] = useState(1); // 1=Protocol, 2=Phases, 3=Vials, 4=Reconstitute
  const [showFullStrategyTable, setShowFullStrategyTable] = useState(false);
  const [showVialLabelModal, setShowVialLabelModal] = useState(false);

  // Ref flag to prevent dose reset race condition when calibrating a phase
  // Counter: set to N before a programmatic calibration that triggers N setState calls.
  // The safety useEffect decrements it each time it fires, blocking resets until it reaches 0.
  const isCalibratingRef = useRef(0);

  // Update vial content whenever page changes selected active vial presentation
  useEffect(() => {
    if (initialVialMg && initialVialMg > 0) {
      setVialMg(initialVialMg);
      setBacWaterMl(baselineState.baseBac);
      setDoseUnit(baselineState.baseUnit);
      setDoseValue(baselineState.baseDose);
      setSelectedPhaseId(null);
    }
  }, [initialVialMg, baselineState]);

  // Adjust default dose when vial or unit changes, ensuring syringe capacity is never exceeded.
  // NOTE: doseValue / doseUnit intentionally excluded from deps — this guard only fires when
  // the VIAL or BAC changes (e.g. user picks a different vial size manually).
  // Programmatic calibrations set isCalibratingRef to the number of expected re-renders to skip.
  useEffect(() => {
    if (isCalibratingRef.current > 0) {
      isCalibratingRef.current -= 1;
      return;
    }

    // Only run safety check when vial/bac change triggers a potential overflow
    const conc = vialMg > 0 && bacWaterMl > 0 ? vialMg / bacWaterMl : 1;
    const reqVol = doseUnit === 'mcg' ? (parseFloat(doseValue) / 1000) / conc : parseFloat(doseValue) / conc;
    const units = reqVol * 100;

    if (units > 100 || (doseUnit === 'mg' && parseFloat(doseValue) > vialMg)) {
      const p1 = getClinicalPhase1Dose(product, vialMg);
      setDoseUnit(p1.unit);
      setDoseValue(p1.dose);
      setSelectedPhaseId(null);
    }
    // Note: do NOT reset selectedPhaseId here when dose is within bounds —
    // it was intentionally set by the user's Simulate click.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vialMg, bacWaterMl, product]);

  // ── Precision Pharmacokinetic Calculations (Unified via monographCalculationEngine) ──
  const {
    safeVialMg,
    safeBacMl,
    concentrationMgMl,
    concentrationMcgMl,
    doseMg,
    liquidVolumeMl,
    syringeUnits,
    fillPct,
    totalDosesInVial,
    isOverSyringe,
    isUnderMeasured
  } = useMemo(() => {
    const vMg = Math.max(0.1, Math.min(2000, parseFloat(vialMg) || 10));
    const bMl = Math.max(0.2, Math.min(20, parseFloat(bacWaterMl) || 2.0));
    const dMg = doseUnit === 'mcg' ? (parseFloat(doseValue) || 0) / 1000 : (parseFloat(doseValue) || 0);

    const calc = calculateReconstitution({
      vialStrengthMg: vMg,
      bacVolumeMl: bMl,
      targetDoseMg: Math.max(0.01, dMg),
      maxVialVolumeMl: product?.reconstitutionSpec?.maxVialVolumeMl || (vMg >= 100 ? 10.0 : 3.0),
      maxSolubilityMgMl: product?.reconstitutionSpec?.maxSolubilityMgMl || 30.0,
    });

    const volMl = dMg > 0 ? calc.injectionVolumeMl : 0;
    const units = dMg > 0 ? calc.syringeUnitsExact : 0;
    const fill = Math.min(100, Math.max(0, units));
    const doses = dMg > 0 ? Math.floor((vMg / dMg) * 10) / 10 : 0;

    return {
      safeVialMg: vMg,
      safeBacMl: bMl,
      concentrationMgMl: calc.concentrationMgMl,
      concentrationMcgMl: calc.concentrationMgMl * 1000,
      doseMg: dMg,
      liquidVolumeMl: volMl,
      syringeUnits: units,
      fillPct: fill,
      totalDosesInVial: doses,
      isOverSyringe: units > 100,
      isUnderMeasured: units > 0 && units < 5
    };
  }, [vialMg, bacWaterMl, doseUnit, doseValue, product]);

  // ── Clinical Phase-by-Phase Vial Strategy ─────────────────────────────────
  const phaseVialAdvice = useMemo(() => {
    const pIdentifier = product?.name || product?.slug || product?.id;
    return getPhaseVialStrategy(pIdentifier, doseMg);
  }, [product, doseMg]);

  const fullStrategy = useMemo(() => {
    const pIdentifier = product?.name || product?.slug || product?.id;
    return getPhaseVialStrategy(pIdentifier);
  }, [product]);

  // ── Dynamic Reconstitution Solvent Step Text ──────────────────────────────
  const dynamicSolventText = useMemo(() => {
    const volStr = `${safeBacMl.toFixed(1)} mL`;
    if (t?.solventTextWithVol) {
      return t.solventTextWithVol.replace('{volume}', volStr);
    }
    if (t?.solventText && t.solventText.includes('{volume}')) {
      return t.solventText.replace('{volume}', volStr);
    }
    if (lang === 'es') {
      return `Extraiga con aguja estéril exactamente ${volStr} de Agua Bacteriostática (BAC con 0.9% alcohol bencílico) e inyéctela lentamente deslizándola por la pared interior de cristal en un ángulo de 45°. Nunca proyecte el líquido directamente sobre la masa liofilizada para preservar la conformación molecular del péptido.`;
    }
    if (lang === 'fr') {
      return `Prélevez avec une aiguille stérile exactement ${volStr} d'Eau Bactériostatique (BAC) et injectez lentement le long de la paroi interne en verre à un angle de 45°. Ne jamais pulvériser directement sur le gâteau lyophilisé.`;
    }
    if (lang === 'de') {
      return `Ziehen Sie mit einer sterilen Nadel genau ${volStr} bakteriostatisches Wasser (BAC) auf und spritzen Sie es langsam im 45°-Winkel an der inneren Glaswand entlang ein. Niemals direkt auf das Lyophilisat spritzen.`;
    }
    return `Using a sterile syringe, draw exactly ${volStr} of Bacteriostatic (BAC) Water (0.9% benzyl alcohol) and inject slowly down the interior glass wall at a 45° angle. Never spray directly onto the lyophilized cake to preserve tertiary peptide structure.`;
  }, [t, safeBacMl, lang]);

  // ── Dynamic Clinical Phase Protocols (Supports N dynamic phases + Custom) ──
  const clinicalPhases = useMemo(() => {
    const pName = String(product?.name || product?.slug || product?.id || '').toLowerCase();
    const isTb500 = pName.includes('tb-500') || pName.includes('tb500') || pName.includes('thymosin');
    const vMg = safeVialMg;
    const conc = concentrationMgMl > 0 ? concentrationMgMl : (vMg / (safeBacMl || 2.0));

    // Helper to safely format phase objects with exact UI, timing and doses calculation
    const createPhase = (id, dose, unit, pLabel, name, title, badge, timing = '', phaseNum = 1) => {
      const dMg = unit === 'mcg' ? dose / 1000 : dose;
      const vol = conc > 0 ? dMg / conc : 0;
      const rawUnits = vol * 100;
      const units = Number.isInteger(Math.round(rawUnits * 10) / 10)
        ? Math.round(rawUnits)
        : Number((Math.round(rawUnits * 10) / 10).toFixed(1));
      const doses = dMg > 0 ? Math.floor((vMg / dMg) * 10) / 10 : 0;
      return {
        id,
        dose,
        unit,
        phaseLabel: pLabel,
        phaseNum,
        name,
        title,
        badge,
        timing,
        volMl: vol.toFixed(2),
        volumeMl: vol,
        syringeUnits: units,
        dosesPerVial: doses,
        injectionsPerVial: doses,
        subtitle: `${units} UI (${vol.toFixed(2)} mL) · ~${doses} ${lang === 'es' ? 'dosis' : 'doses'}`
      };
    };

    // 0. Dynamic phases loaded directly from activeSelectedProtocol (if configured)
    const protocolPhases = Array.isArray(activeSelectedProtocol?.phases) && activeSelectedProtocol.phases.length > 0
      ? activeSelectedProtocol.phases
      : (Array.isArray(activeSelectedProtocol?.phasesSummary) && activeSelectedProtocol.phasesSummary.length > 0
          ? activeSelectedProtocol.phasesSummary
          : (Array.isArray(product?.clinical_phases) && product.clinical_phases.length > 0
              ? product.clinical_phases
              : (Array.isArray(product?.phases) && product.phases.length > 0 ? product.phases : null)));

    if (protocolPhases) {
      return protocolPhases.map((p, idx) => {
        const numLabel = idx + 1;
        const phaseLabel = p.phaseLabel || p.label || (lang === 'es' ? `FASE ${numLabel}` : `PHASE ${numLabel}`);
        const phaseName = p.name || p.title || p.label || (lang === 'es' ? `Fase ${numLabel}` : `Phase ${numLabel}`);
        const extracted = extractDoseFromProtocolPhase(p, idx, protocolPhases.length, product, vMg);
        const d = extracted.dose;
        const u = extracted.unit;
        const timing = p.duration || p.timing || p.timeline || (lang === 'es' ? `Etapa ${numLabel}` : `Stage ${numLabel}`);
        return createPhase(
          p.id || `phase_proto_${idx + 1}`,
          d,
          u,
          phaseLabel,
          phaseName,
          `${phaseLabel}: ${phaseName}`,
          `${d} ${u}`,
          timing,
          numLabel
        );
      });
    }

    // 1. Semaglutide & Cagrilintide (Full Clinical Titration: 0.25 mg -> 0.50 mg -> 1.00 mg -> 1.70/2.40 mg)
    if (pName.includes('semaglutide') || pName.includes('cagrilintide')) {
      const p1Dose = 0.25;
      const p2Dose = 0.50;
      const p3Dose = 1.00;
      const p4Dose = vMg >= 10 ? 2.40 : 1.70;

      return [
        createPhase('phase_sema_p1', p1Dose, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Iniciación' : 'Initiation', lang === 'es' ? 'Fase 1: Iniciación' : 'Phase 1: Initiation', '0.25 mg', lang === 'es' ? 'Semanas 1–4' : 'Weeks 1–4', 1),
        createPhase('phase_sema_p2', p2Dose, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Titulación' : 'Titration', lang === 'es' ? 'Fase 2: Titulación' : 'Phase 2: Titration', '0.50 mg', lang === 'es' ? 'Semanas 5–8' : 'Weeks 5–8', 2),
        createPhase('phase_sema_p3', p3Dose, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Escalada' : 'Escalation', lang === 'es' ? 'Fase 3: Escalada' : 'Phase 3: Escalation', '1.00 mg', lang === 'es' ? 'Semanas 9–12' : 'Weeks 9–12', 3),
        createPhase('phase_sema_p4', p4Dose, 'mg', lang === 'es' ? 'FASE 4' : 'PHASE 4', lang === 'es' ? 'Objetivo' : 'Target', lang === 'es' ? 'Fase 4: Dosis Óptima' : 'Phase 4: Target Dose', `${p4Dose} mg`, lang === 'es' ? 'Semana 13+' : 'Week 13+', 4)
      ];
    }

    // 2. Tirzepatide (Full Clinical Titration: 2.5 mg -> 5.0 mg -> 7.5 mg -> 10.0/15.0 mg)
    if (pName.includes('tirzepatide')) {
      const p1Dose = 2.5;
      const p2Dose = 5.0;
      const p3Dose = 7.5;
      const p4Dose = vMg <= 10 ? 10.0 : 15.0;

      return [
        createPhase('phase_tirz_p1', p1Dose, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Iniciación' : 'Initiation', lang === 'es' ? 'Fase 1: Iniciación' : 'Phase 1: Initiation', '2.5 mg', lang === 'es' ? 'Semanas 1–4' : 'Weeks 1–4', 1),
        createPhase('phase_tirz_p2', p2Dose, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Titulación' : 'Titration', lang === 'es' ? 'Fase 2: Titulación' : 'Phase 2: Titration', '5.0 mg', lang === 'es' ? 'Semanas 5–8' : 'Weeks 5–8', 2),
        createPhase('phase_tirz_p3', p3Dose, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Escalada' : 'Escalation', lang === 'es' ? 'Fase 3: Escalada' : 'Phase 3: Escalation', '7.5 mg', lang === 'es' ? 'Semanas 9–12' : 'Weeks 9–12', 3),
        createPhase('phase_tirz_p4', p4Dose, 'mg', lang === 'es' ? 'FASE 4' : 'PHASE 4', lang === 'es' ? 'Objetivo' : 'Target', lang === 'es' ? 'Fase 4: Dosis Óptima' : 'Phase 4: Target Dose', `${p4Dose} mg`, lang === 'es' ? 'Semana 13+' : 'Week 13+', 4)
      ];
    }

    // 3. Retatrutide & Tri-Agonist Metabolic Peptides (Full Clinical Titration: 1.0 mg -> 2.0 mg -> 4.0 mg -> 6.0/9.0 mg)
    if (pName.includes('retatrutide') || pName.includes('glp')) {
      const p1Dose = 1.0;
      const p2Dose = 2.0;
      const p3Dose = 4.0;
      const p4Dose = vMg <= 10 ? 6.0 : 9.0;

      return [
        createPhase('phase_met_initiation', p1Dose, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Iniciación' : 'Initiation', lang === 'es' ? 'Fase 1: Iniciación' : 'Phase 1: Initiation', `${p1Dose} mg`, lang === 'es' ? 'Semanas 1–4' : 'Weeks 1–4', 1),
        createPhase('phase_met_titration', p2Dose, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Titulación' : 'Titration', lang === 'es' ? 'Fase 2: Titulación' : 'Phase 2: Titration', `${p2Dose} mg`, lang === 'es' ? 'Semanas 5–8' : 'Weeks 5–8', 2),
        createPhase('phase_met_escalation', p3Dose, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Escalada' : 'Escalation', lang === 'es' ? 'Fase 3: Escalada' : 'Phase 3: Escalation', `${p3Dose} mg`, lang === 'es' ? 'Semanas 9–12' : 'Weeks 9–12', 3),
        createPhase('phase_met_target', p4Dose, 'mg', lang === 'es' ? 'FASE 4' : 'PHASE 4', lang === 'es' ? 'Objetivo' : 'Target', lang === 'es' ? 'Fase 4: Dosis Óptima' : 'Phase 4: Target Dose', `${p4Dose} mg`, lang === 'es' ? 'Semana 13+' : 'Week 13+', 4)
      ];
    }

    // 4. TB-500 / Thymosin Beta-4 Protocol (1.0 mg -> 2.0 mg -> 2.5/3.0 mg)
    if (isTb500) {
      const p1Dose = vMg <= 5 ? 1.0 : 1.25;
      const p2Dose = 2.0;
      const p3Dose = vMg <= 5 ? 2.5 : 3.0;

      return [
        createPhase('phase_tb_titration', p1Dose, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Fase 1: Titulación' : 'Phase 1: Titration', `${p1Dose} mg`, lang === 'es' ? 'Semanas 1–2' : 'Weeks 1–2', 1),
        createPhase('phase_tb_maintenance', p2Dose, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Mantenimiento' : 'Maintenance', lang === 'es' ? 'Fase 2: Mantenimiento' : 'Phase 2: Maintenance', `${p2Dose} mg`, lang === 'es' ? 'Semanas 3–6' : 'Weeks 3–6', 2),
        createPhase('phase_tb_optimization', p3Dose, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Avanzada' : 'Advanced', lang === 'es' ? 'Fase 3: Pauta Avanzada' : 'Phase 3: Advanced Protocol', `${p3Dose} mg`, lang === 'es' ? 'Semana 7+' : 'Week 7+', 3)
      ];
    }

    // 5. GHK-Cu (1.0 mg -> 2.0 mg -> 3.0 mg)
    if (pName.includes('ghk')) {
      return [
        createPhase('phase_ghk_p1', 1.0, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Fase 1: Titulación' : 'Phase 1: Titration', '1.0 mg', lang === 'es' ? 'Semanas 1–2' : 'Weeks 1–2', 1),
        createPhase('phase_ghk_p2', 2.0, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Mantenimiento' : 'Maintenance', lang === 'es' ? 'Fase 2: Mantenimiento' : 'Phase 2: Maintenance', '2.0 mg', lang === 'es' ? 'Semanas 3–6' : 'Weeks 3–6', 2),
        createPhase('phase_ghk_p3', 3.0, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Avanzada' : 'Advanced', lang === 'es' ? 'Fase 3: Pauta Avanzada' : 'Phase 3: Advanced Protocol', '3.0 mg', lang === 'es' ? 'Semana 7+' : 'Week 7+', 3)
      ];
    }

    // 6. PT-141 & Tesamorelin (1.0 mg -> 1.5 mg -> 2.0 mg)
    if (pName.includes('pt-141') || pName.includes('bremelanotide') || pName.includes('tesamorelin')) {
      return [
        createPhase('phase_pt_p1', 1.0, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Fase 1: Titulación' : 'Phase 1: Titration', '1.0 mg', lang === 'es' ? 'Semana 1' : 'Week 1', 1),
        createPhase('phase_pt_p2', 1.5, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Mantenimiento' : 'Maintenance', lang === 'es' ? 'Fase 2: Mantenimiento' : 'Phase 2: Maintenance', '1.5 mg', lang === 'es' ? 'Semanas 2–4' : 'Weeks 2–4', 2),
        createPhase('phase_pt_p3', 2.0, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Objetivo' : 'Target', lang === 'es' ? 'Fase 3: Dosis Óptima' : 'Phase 3: Target Dose', '2.0 mg', lang === 'es' ? 'Semana 5+' : 'Week 5+', 3)
      ];
    }

    // 7. MOTS-c & SS-31 (Mitochondrial Peptides)
    if (pName.includes('mots') || pName.includes('ss-31') || pName.includes('elamipretide')) {
      const p1Dose = vMg <= 5 ? 2.0 : 2.5;
      const p2Dose = vMg <= 5 ? 3.0 : 5.0;
      const p3Dose = vMg <= 5 ? 5.0 : 10.0;
      return [
        createPhase('phase_mito_p1', p1Dose, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Fase 1: Titulación' : 'Phase 1: Titration', `${p1Dose} mg`),
        createPhase('phase_mito_p2', p2Dose, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Mantenimiento' : 'Maintenance', lang === 'es' ? 'Fase 2: Mantenimiento' : 'Phase 2: Maintenance', `${p2Dose} mg`),
        createPhase('phase_mito_p3', p3Dose, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Avanzada' : 'Advanced', lang === 'es' ? 'Fase 3: Pauta Avanzada' : 'Phase 3: Advanced Protocol', `${p3Dose} mg`)
      ];
    }

    // 8. Micro-dosed compounds: BPC-157, Epithalon, CJC-1295, Ipamorelin, Sermorelin, MT-2
    const isMicro = pName.includes('bpc') || pName.includes('epithalon') || pName.includes('ipamorelin') || pName.includes('cjc') || pName.includes('sermorelin') || pName.includes('mt2') || pName.includes('melanotan') || vMg <= 5;
    if (isMicro) {
      const p1Dose = doseUnit === 'mcg' ? 250 : 0.25;
      const p2Dose = doseUnit === 'mcg' ? 500 : 0.50;
      const p3Dose = doseUnit === 'mcg' ? 750 : 0.75;
      const u = doseUnit === 'mcg' ? 'mcg' : 'mg';

      return [
        createPhase('phase_micro_low', p1Dose, u, lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Pauta Inicial' : 'Initial Protocol', doseUnit === 'mcg' ? '250 mcg' : '0.25 mg'),
        createPhase('phase_micro_std', p2Dose, u, lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Estándar' : 'Standard', lang === 'es' ? 'Pauta Estándar' : 'Standard Protocol', doseUnit === 'mcg' ? '500 mcg' : '0.50 mg'),
        createPhase('phase_micro_opt', p3Dose, u, lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Intensiva' : 'Intensive', lang === 'es' ? 'Pauta Intensiva' : 'Intensive Protocol', doseUnit === 'mcg' ? '750 mcg' : '0.75 mg')
      ];
    }

    // 9. Standard Fallback scaled safely to concentration bounds (≤ 80 Units)
    const maxSafeDose = Math.min(vMg, conc * 0.85);
    const d1 = +(Math.max(0.25, Math.min(1.0, maxSafeDose * 0.35)).toFixed(2));
    const d2 = +(Math.max(d1, Math.min(2.0, maxSafeDose * 0.65)).toFixed(2));
    const d3 = +(Math.max(d2, Math.min(2.5, maxSafeDose)).toFixed(2));

    return [
      createPhase('phase_gen_p1', d1, 'mg', lang === 'es' ? 'FASE 1' : 'PHASE 1', lang === 'es' ? 'Inicio' : 'Initial', lang === 'es' ? 'Pauta Inicial' : 'Initial Protocol', `${d1} mg`),
      createPhase('phase_gen_p2', d2, 'mg', lang === 'es' ? 'FASE 2' : 'PHASE 2', lang === 'es' ? 'Mantenimiento' : 'Maintenance', lang === 'es' ? 'Pauta Regular' : 'Standard Protocol', `${d2} mg`),
      createPhase('phase_gen_p3', d3, 'mg', lang === 'es' ? 'FASE 3' : 'PHASE 3', lang === 'es' ? 'Avanzada' : 'Advanced', lang === 'es' ? 'Pauta Óptima' : 'Optimized Protocol', `${d3} mg`)
    ];
  }, [product, safeVialMg, safeBacMl, concentrationMgMl, doseUnit, lang, activeSelectedProtocol]);

  // Handler for user choosing a different protocol from the dropdown selector
  const handleProtocolChange = (newProtoId) => {
    triggerHaptic('selection');
    setSelectedProtocolId(newProtoId);
    const targetProto = (associatedProtocols || []).find(p => (p.id === newProtoId || p.slug === newProtoId));
    if (targetProto) {
      const phList = (targetProto.phases && targetProto.phases.length > 0) ? targetProto.phases : targetProto.phasesSummary;
      if (Array.isArray(phList) && phList.length > 0) {
        const first = phList[0];
        const p1 = extractDoseFromProtocolPhase(first, 0, phList.length, product, safeVialMg);
        setDoseUnit(p1.unit);
        setDoseValue(p1.dose);
        setSelectedPhaseId(first.id || 'phase_proto_1');
      }
    }
  };

  // Synchronize phase & doses whenever the selected protocol ID changes
  useEffect(() => {
    if (clinicalPhases && clinicalPhases.length > 0) {
      const p1 = clinicalPhases[0];
      setDoseUnit(p1.unit);
      setDoseValue(p1.dose);
      setSelectedPhaseId(p1.id);
    }
  }, [selectedProtocolId]);

  const activePhaseId = useMemo(() => {
    if (selectedPhaseId === 'custom') return 'custom';
    if (selectedPhaseId) {
      const found = clinicalPhases.find(p => p.id === selectedPhaseId);
      if (found) {
        const pMg = found.unit === 'mcg' ? found.dose / 1000 : found.dose;
        const currentMg = doseUnit === 'mcg' ? (parseFloat(doseValue) || 0) / 1000 : (parseFloat(doseValue) || 0);
        if (Math.abs(pMg - currentMg) < 0.01) return found.id;
      }
    }
    const currentMg = doseUnit === 'mcg' ? (parseFloat(doseValue) || 0) / 1000 : (parseFloat(doseValue) || 0);
    for (const p of clinicalPhases) {
      const pMg = p.unit === 'mcg' ? p.dose / 1000 : p.dose;
      if (Math.abs(pMg - currentMg) < 0.01) return p.id;
    }
    return 'custom';
  }, [clinicalPhases, doseValue, doseUnit, selectedPhaseId]);

  const activePhaseObj = useMemo(() => {
    if (activePhaseId !== 'custom') {
      const found = clinicalPhases.find(p => p.id === activePhaseId);
      if (found) return found;
    }
    return {
      id: 'custom',
      phaseLabel: lang === 'es' ? 'LIBRE' : 'CUSTOM',
      name: lang === 'es' ? 'Titulación Libre' : 'Manual Titration',
      title: lang === 'es' ? 'Dosis Personalizada' : 'Custom Target Dose',
      badge: lang === 'es' ? 'Manual' : 'Fine-Tune',
      dose: doseValue,
      unit: doseUnit,
      subtitle: `${syringeUnits.toFixed(0)} UI (${liquidVolumeMl.toFixed(2)} mL) · ~${totalDosesInVial} ${lang === 'es' ? 'dosis' : 'doses'}`
    };
  }, [clinicalPhases, activePhaseId, doseValue, doseUnit, syringeUnits, liquidVolumeMl, totalDosesInVial, lang]);

  const activePhase = activePhaseObj;

  // Detect whether active parameters differ from official monograph protocol (declared after activePhaseId to avoid TDZ)
  const isModifiedFromBaseline = useMemo(() => {
    if (!baselineState) return false;
    const vialChanged = Math.abs(vialMg - baselineState.baseMg) > 0.01;
    const bacChanged = Math.abs(bacWaterMl - baselineState.baseBac) > 0.01;
    // Official clinical phases conform to the protocol monograph
    const isCustomDose = activePhaseId === 'custom';
    return vialChanged || bacChanged || isCustomDose;
  }, [baselineState, vialMg, bacWaterMl, activePhaseId]);

  // ── Dynamic Dose Presets for Fine-Tuning Pills aligned with peptide dosimetry ──
  const dynamicDosePresets = useMemo(() => {
    if (doseUnit === 'mcg') return DOSE_PRESETS_MCG;
    const pName = String(product?.name || product?.slug || product?.id || product?.title || '').toLowerCase();
    if (pName.includes('semaglutide') || pName.includes('cagrilintide')) {
      return [0.25, 0.5, 1.0, 1.7, 2.4];
    }
    if (pName.includes('tirzepatide')) {
      return [2.5, 5.0, 7.5, 10.0, 12.5, 15.0];
    }
    if (pName.includes('retatrutide') || pName.includes('glp')) {
      return [1.0, 2.0, 4.0, 6.0, 9.0, 12.0];
    }
    if (pName.includes('nad')) {
      return [25, 50, 75, 100, 150, 200];
    }
    if (isBlend) {
      return BLEND_DOSE_PRESETS_MG;
    }
    return [0.25, 0.5, 1.0, 2.0, 2.5, 5.0];
  }, [doseUnit, product, isBlend]);

  const handleResetToBaseline = () => {
    if (!baselineState) return;
    triggerHaptic('success');
    setVialMg(baselineState.baseMg);
    setBacWaterMl(baselineState.baseBac);
    if (clinicalPhases && clinicalPhases.length > 0) {
      setDoseUnit(clinicalPhases[0].unit);
      setDoseValue(clinicalPhases[0].dose);
      setSelectedPhaseId(clinicalPhases[0].id);
      updateUrlParams(clinicalPhases[0].id, clinicalPhases[0].dose, clinicalPhases[0].unit);
    } else {
      setDoseUnit(baselineState.baseUnit);
      setDoseValue(baselineState.baseDose);
      setSelectedPhaseId(null);
    }
    const msg = lang === 'es'
      ? 'Parámetros de reconstitución restaurados a la Fase 1 de la monografía.'
      : 'Reconstitution parameters restored to Phase 1 monograph protocol.';
    notifier.success(msg);
  };

  // ── URL Deep Linking synchronization ──
  const updateUrlParams = (phaseId, doseVal, unitVal) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (phaseId && phaseId !== 'custom') {
        url.searchParams.set('phase', phaseId);
      } else {
        url.searchParams.delete('phase');
      }
      // Preserve catalog ?dose= param (vial size). Use targetDose for custom injection dose.
      if (doseVal && phaseId === 'custom') {
        url.searchParams.set('targetDose', `${doseVal}${unitVal || 'mg'}`);
      } else {
        url.searchParams.delete('targetDose');
      }
      safeReplaceState(url.toString());
    } catch {
      // Safe fallback
    }
  };

  const handleSelectPhase = (phase) => {
    triggerHaptic('selection');

    const dMg = phase.unit === 'mcg' ? phase.dose / 1000 : phase.dose;
    const advice = fullStrategy?.phases?.find(ph => Math.abs(ph.doseMg - dMg) <= 0.05);
    const needsVialChange = advice && advice.recommendedVialMg > vialMg;

    // Count how many setState changes will trigger the safety useEffect (only vialMg/bacWaterMl changes fire it).
    // Each vial-related setState triggers one re-run; dose/unit/phaseId changes do NOT (excluded from deps).
    isCalibratingRef.current = needsVialChange ? 2 : 0; // setVialMg + setBacWaterMl = 2 potential re-runs

    setSelectedPhaseId(phase.id);
    setDoseUnit(phase.unit);
    setDoseValue(phase.dose);
    updateUrlParams(phase.id, phase.dose, phase.unit);

    if (needsVialChange) {
      setVialMg(advice.recommendedVialMg);
      setBacWaterMl(advice.recommendedBacMl);
      notifier.info(
        lang === 'es'
          ? `⚡ Vial optimizado a ${advice.recommendedVialMg} mg para ${phase.phaseLabel || phase.name} (${advice.resultUnits} UI en 1 pinchazo)`
          : `⚡ Vial optimized to ${advice.recommendedVialMg} mg for ${phase.phaseLabel || phase.name} (${advice.resultUnits} Units single draw)`
      );
    }
  };

  const handleSelectCustom = () => {
    triggerHaptic('selection');
    setSelectedPhaseId('custom');
    updateUrlParams('custom', doseValue, doseUnit);
    setTimeout(() => {
      const input = document.getElementById('irg-dose-input-stepper');
      if (input) {
        input.focus();
        input.select?.();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 50);
  };

  const handleCustomDoseChange = (newVal, newUnit = doseUnit) => {
    const clamped = Math.max(0.01, parseFloat(newVal) || 0);
    setDoseValue(clamped);
    const newMg = newUnit === 'mcg' ? clamped / 1000 : clamped;
    const matching = clinicalPhases.find(p => {
      const pMg = p.unit === 'mcg' ? p.dose / 1000 : p.dose;
      return Math.abs(pMg - newMg) < 0.01;
    });
    if (matching && selectedPhaseId !== 'custom') {
      setSelectedPhaseId(matching.id);
      updateUrlParams(matching.id, clamped, newUnit);
    } else {
      setSelectedPhaseId('custom');
      updateUrlParams('custom', clamped, newUnit);
    }
  };

  // Initial mount: load URL params if specified, defaulting always to Phase 1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const urlPhase = params.get('phase');
      const urlTargetDose = params.get('targetDose') || params.get('injectionDose') || params.get('drawDose');
      const targetParam = urlPhase || initialPhase;
      if (targetParam && clinicalPhases.length > 0) {
        if (targetParam === 'custom') {
          setSelectedPhaseId('custom');
        } else {
          const cleanQ = targetParam.trim().toLowerCase();
          const matched = clinicalPhases.find(p => {
            if (p.id === targetParam || p.id.endsWith(targetParam)) return true;
            if (cleanQ === 'phase_1' || cleanQ === 'phase-1' || cleanQ === 'fase_1' || cleanQ === 'fase-1' || cleanQ === '1') {
              return p.phaseNum === 1 || p.id.includes('p1') || p.id.includes('phase_1');
            }
            if (cleanQ === 'phase_2' || cleanQ === 'phase-2' || cleanQ === 'fase_2' || cleanQ === 'fase-2' || cleanQ === '2') {
              return p.phaseNum === 2 || p.id.includes('p2') || p.id.includes('phase_2');
            }
            if (cleanQ === 'phase_3' || cleanQ === 'phase-3' || cleanQ === 'fase_3' || cleanQ === 'fase-3' || cleanQ === '3') {
              return p.phaseNum === 3 || p.id.includes('p3') || p.id.includes('phase_3');
            }
            if (cleanQ === 'phase_4' || cleanQ === 'phase-4' || cleanQ === 'fase_4' || cleanQ === 'fase-4' || cleanQ === '4') {
              return p.phaseNum === 4 || p.id.includes('p4') || p.id.includes('phase_4');
            }
            if (cleanQ === 'phase_5' || cleanQ === 'phase-5' || cleanQ === 'fase_5' || cleanQ === 'fase-5' || cleanQ === '5') {
              return p.phaseNum === 5 || p.id.includes('p5') || p.id.includes('phase_5');
            }
            return false;
          });
          if (matched) {
            setSelectedPhaseId(matched.id);
            setDoseUnit(matched.unit);
            setDoseValue(matched.dose);
            return;
          }
        }
      }
      if (urlTargetDose) {
        const numMatch = urlTargetDose.match(/(\d+(?:\.\d+)?)/);
        const unitMatch = urlTargetDose.includes('mcg') ? 'mcg' : 'mg';
        if (numMatch) {
          const val = parseFloat(numMatch[1]);
          setDoseValue(val);
          setDoseUnit(unitMatch);
          setSelectedPhaseId('custom');
          return;
        }
      }
      // Authoritative starting point is strictly Phase 1
      if (clinicalPhases && clinicalPhases.length > 0) {
        setDoseUnit(clinicalPhases[0].unit);
        setDoseValue(clinicalPhases[0].dose);
        setSelectedPhaseId(clinicalPhases[0].id);
      }
    } catch {
      // Safe fallback
    }
  }, [clinicalPhases]);

  // Preset arrays are defined as module-level frozen constants (above the component)

  // Extract available vial lot sizes strictly from the genuine catalog presentations
  const productVialOptions = useMemo(() => {
    // 1. Direct availableStrengths prop passed from parent view
    if (Array.isArray(availableStrengths) && availableStrengths.length > 0) {
      const parsed = availableStrengths.map(st => {
        const rawStr = st?.name || st?.id || '';
        const s = String(rawStr);
        const mgMatches = [...s.matchAll(/(\d+(?:\.\d+)?)\s*mg/gi)];
        if (mgMatches.length > 0) {
          const sum = mgMatches.reduce((acc, m) => acc + parseFloat(m[1]), 0);
          if (sum > 0) return { mg: sum, label: st?.name || `${sum} mg` };
        }
        if (s.includes('|') || s.includes('+') || s.includes('/')) {
          const parts = s.split(/[|+/]/);
          let total = 0;
          for (const part of parts) {
            const m = part.match(/(\d+(?:\.\d+)?)/);
            if (m) total += parseFloat(m[1]);
          }
          if (total > 0) return { mg: total, label: st?.name || `${total} mg` };
        }
        const m = s.match(/(\d+(\.\d+)?)/);
        return m ? { mg: parseFloat(m[1]), label: st?.name || `${m[1]} mg` } : null;
      }).filter(Boolean);

      if (parsed.length > 0) {
        const seen = new Set();
        return parsed.filter(item => {
          if (seen.has(item.mg)) return false;
          seen.add(item.mg);
          return true;
        }).sort((a, b) => a.mg - b.mg);
      }
    }

    // 2. From product.processedHierarchy.strengths
    const rawHierarchy = product?.processedHierarchy?.strengths;
    if (Array.isArray(rawHierarchy) && rawHierarchy.length > 0) {
      const seen = new Set();
      const list = [];
      for (const st of rawHierarchy) {
        const s = String(st?.name || st?.id || '');
        const mgMatches = [...s.matchAll(/(\d+(?:\.\d+)?)\s*mg/gi)];
        let total = 0;
        if (mgMatches.length > 0) {
          total = mgMatches.reduce((acc, m) => acc + parseFloat(m[1]), 0);
        } else {
          const m = s.match(/(\d+(\.\d+)?)/);
          total = m ? parseFloat(m[1]) : 0;
        }
        if (total > 0 && !seen.has(total)) {
          seen.add(total);
          list.push({ mg: total, label: st?.name || `${total} mg` });
        }
      }
      if (list.length > 0) return list.sort((a, b) => a.mg - b.mg);
    }

    // 3. Fallback: strictly the current active presentation lot size
    if (initialVialMg && initialVialMg > 0) {
      return [{ mg: initialVialMg, label: selectedStrength?.name || `${initialVialMg} mg` }];
    }

    return [{ mg: 10, label: '10 mg' }];
  }, [availableStrengths, product, initialVialMg, selectedStrength]);

  const dynamicVialPresets = useMemo(() => {
    return productVialOptions.map(opt => opt.mg);
  }, [productVialOptions]);

  const dynamicBacPresets = useMemo(() => {
    const list = [...BAC_PRESETS];
    if (safeBacMl && !list.includes(safeBacMl)) {
      list.push(safeBacMl);
      list.sort((a, b) => a - b);
    }
    return list;
  }, [safeBacMl]);

  // ── Pen / Cartridge Pharmacokinetic Calculations ───────────────────────────
  const penVolumeMl = selectedStrength?.volume_ml || 3.0;
  const penTotalMg = initialVialMg > 0 ? initialVialMg : 60;
  const penConcentrationMgMl = penTotalMg / penVolumeMl;
  const penConcentrationMcgMl = penConcentrationMgMl * 1000;

  const [penDoseUnit, setPenDoseUnit] = useState('mg');
  const [penDoseValue, setPenDoseValue] = useState(isBlend ? 1.0 : 0.5);

  const {
    penDoseMg,
    penVolumePerDoseMl,
    penClicks,
    penTotalDoses
  } = useMemo(() => {
    const dMg = penDoseUnit === 'mcg' ? (parseFloat(penDoseValue) || 0) / 1000 : (parseFloat(penDoseValue) || 0);
    const vol = penConcentrationMgMl > 0 ? dMg / penConcentrationMgMl : 0;
    // Standard dial pens: 100 clicks / units per 1.0 mL (1 click = 0.01 mL)
    const clicks = Math.max(1, Math.round(vol * 100));
    const doses = vol > 0 ? Math.floor(penVolumeMl / vol) : 0;
    return {
      penDoseMg: dMg,
      penVolumePerDoseMl: vol,
      penClicks: clicks,
      penTotalDoses: doses
    };
  }, [penDoseUnit, penDoseValue, penConcentrationMgMl, penVolumeMl]);

  // ── Nasal Spray Calculations ───────────────────────────────────────────────
  const sprayVolumeMl = selectedStrength?.volume_ml || 10.0;
  const sprayTotalMg = initialVialMg > 0 ? initialVialMg : 30;
  const sprayConcentrationMgMl = sprayTotalMg / sprayVolumeMl;
  // Standard metered pump nozzle: 0.1 mL per actuation (~100 sprays per 10 mL bottle)
  const sprayActuationVolumeMl = 0.1;
  const sprayTotalActuations = Math.round(sprayVolumeMl / sprayActuationVolumeMl);
  const sprayMgPerActuation = sprayConcentrationMgMl * sprayActuationVolumeMl;
  const sprayMcgPerActuation = Math.round(sprayMgPerActuation * 1000);
  const [sprayPuffs, setSprayPuffs] = useState(1);
  const [penPresentationMode, setPenPresentationMode] = useState(isCartridge ? 'cartridge' : 'pen');

  // Keep internal pen/cartridge mode strictly synchronized with parent activeFormatId
  useEffect(() => {
    setPenPresentationMode(isCartridge ? 'cartridge' : 'pen');
  }, [isCartridge]);

  // ── Dedicated Pre-filled Pen & Cartridge View ──────────────────────────────
  if (isPenOrCartridge) {
    const isCartridgeActive = penPresentationMode === 'cartridge';
    const isEsPen = lang === 'es';

    return (
      <div className="irg-wrapper">
        {/* ── Header ── */}
        <div className="irg-header">
          <div className="irg-header-left">
            <div className="irg-badge" style={{ background: isCartridgeActive ? '#f0fdf4' : '#eff6ff', color: isCartridgeActive ? '#15803d' : '#1d4ed8', borderColor: isCartridgeActive ? '#bbf7d0' : '#bfdbfe' }}>
              <Sparkles size={13} />
              <span>
                {isCartridgeActive
                  ? (isEsPen ? 'Cartucho de Recambio 3 mL (Para Pluma Reutilizable)' : '3 mL Standalone Refill Cartridge (For Reusable Pen)')
                  : (isEsPen ? 'Pluma Inyectora Precargada (Lista Para Usar)' : 'Pre-filled Multi-Dose Injector Pen (Ready to Use)')}
              </span>
            </div>
            <h2 className="irg-title">
              <Thermometer size={20} color="#003666" />
              {isCartridgeActive
                ? (isEsPen ? 'Cartucho de Recambio 3 mL — Carga en Pluma y Calibración de Dial' : '3 mL Refill Cartridge — Pen Loading & Dial Dosing Guide')
                : (isEsPen ? 'Pluma Precargada 3 mL — Dosificación por Clics y Administración' : 'Pre-filled Pen Dial Dosing & Administration Guide')}
            </h2>
            <p className="irg-subtitle">
              {isCartridgeActive
                ? (isEsPen
                    ? 'Se suministra el cartucho de vidrio borosilicato de 3 mL precargado (sin el cuerpo exterior de la pluma). Insértelo en su pluma reutilizable (Paso 1) y dosifique exactamente igual que una pluma precargada — sin agua bacteriostática ni mezclas.'
                    : 'Supplied as a standalone sterile pre-filled 3 mL borosilicate glass cartridge (without the outer pen body). Load into your reusable pen first (Step 1), then dial clicks identically to a pre-filled pen — zero manual mixing.')
                : (isEsPen
                    ? 'Dispositivo completo precargado de fábrica con 3.0 mL de solución estéril listo para enroscar aguja 31G/32G y marcar los clics exactos. Sin mezcla ni preparación manual.'
                    : 'Complete factory-assembled pre-filled pen containing 3.0 mL sterile liquid. Simply attach a sterile 31G/32G pen needle and dial your exact clicks — zero manual preparation.')}
            </p>
          </div>
        </div>

        {/* ── Workspace ── */}
        <div className="irg-workspace">
          {/* Left Column: Parameter Controls */}
          <div className="irg-controls-panel">
            {/* Presentation Format Switcher: Device vs Refill */}
            <div style={{
              display: 'flex',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '8px',
              gap: '4px',
              marginBottom: '14px'
            }}>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPenPresentationMode('pen');
                  if (typeof onFormatChange === 'function') {
                    const penFmt = availableFormats.find(f => (f.id || '').toLowerCase().includes('pen') && !(f.id || '').toLowerCase().includes('cartridge'))
                      || availableFormats.find(f => (f.id || '').toLowerCase().includes('pen'));
                    if (penFmt) onFormatChange(penFmt.id);
                  }
                }}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: !isCartridgeActive ? '#ffffff' : 'transparent',
                  color: !isCartridgeActive ? '#003666' : '#64748b',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  boxShadow: !isCartridgeActive ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {lang === 'es' ? '🖊️ Bolígrafo Completo' : '🖊️ Complete Pen Device'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPenPresentationMode('cartridge');
                  if (typeof onFormatChange === 'function') {
                    const cartFmt = availableFormats.find(f => (f.id || '').toLowerCase().includes('cartridge') && !(f.id || '').toLowerCase().includes('pen'))
                      || availableFormats.find(f => (f.id || '').toLowerCase().includes('cartridge'));
                    if (cartFmt) onFormatChange(cartFmt.id);
                  }
                }}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: isCartridgeActive ? '#ffffff' : 'transparent',
                  color: isCartridgeActive ? '#003666' : '#64748b',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  boxShadow: isCartridgeActive ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {lang === 'es' ? '🔄 Recambio Cartucho 3 mL' : '🔄 3 mL Refill Cartridge'}
              </button>
            </div>

            {/* Device Info */}
            <div className="irg-control-group">
              <div className="irg-control-label-row">
                <label className="irg-label">
                  <FlaskConical size={14} color="#0284c7" />
                  {isCartridgeActive
                    ? (isEsPen ? 'Contenido Activo del Cartucho' : 'Cartridge Active Content')
                    : (t.penDeviceContent || (isEsPen ? 'Contenido Activo de la Pluma' : 'Pen Active Content'))}
                </label>
                <span className="irg-val-badge font-mono">{selectedStrength?.name || `${penTotalMg} mg`}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.4 }}>
                {isEsPen ? 'Formulación líquida estéril precargada:' : 'Pre-filled sterile liquid formulation:'} <strong>{penVolumeMl.toFixed(1)} mL</strong>
              </div>
              <div className="irg-concentration-tag">
                <span className="irg-ct-label">{isEsPen ? 'Concentración Nominal:' : 'Nominal Concentration:'}</span>
                <strong className="irg-ct-val font-mono">
                  {penConcentrationMgMl.toFixed(2)} mg/mL ({Math.round(penConcentrationMcgMl).toLocaleString()} mcg/mL)
                </strong>
              </div>
            </div>

            {/* Target Dose */}
            <div className="irg-control-group">
              <div className="irg-control-label-row">
                <label className="irg-label">
                  <CheckCircle2 size={14} color="#0284c7" />
                  {t.targetDoseLabel || 'Target Dose to Administer'}
                </label>
                <div className="irg-unit-toggle">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setPenDoseUnit('mg');
                    }}
                    className={`irg-toggle-btn ${penDoseUnit === 'mg' ? 'active' : ''}`}
                  >
                    mg
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setPenDoseUnit('mcg');
                    }}
                    className={`irg-toggle-btn ${penDoseUnit === 'mcg' ? 'active' : ''}`}
                  >
                    mcg
                  </button>
                </div>
              </div>

              <div className="irg-pills-row">
                {(penDoseUnit === 'mg' ? PEN_DOSE_PRESETS_MG : PEN_DOSE_PRESETS_MCG).map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setPenDoseValue(val);
                    }}
                    className={`irg-pill-btn ${penDoseValue === val ? 'active' : ''}`}
                  >
                    {val} {penDoseUnit}
                  </button>
                ))}
              </div>

              <div className="irg-dose-stepper">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setPenDoseValue(prev => Math.max(0.05, +(prev - (penDoseUnit === 'mg' ? 0.25 : 50)).toFixed(2)));
                  }}
                  className="irg-step-btn"
                  title="Decrease dose"
                >
                  −
                </button>
                <div className="irg-dose-input-wrap">
                  <input
                    type="number"
                    inputMode="decimal"
                    autoComplete="off"
                    step={penDoseUnit === 'mg' ? '0.1' : '25'}
                    min="0.05"
                    value={penDoseValue}
                    onChange={(e) => setPenDoseValue(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="irg-dose-input font-mono"
                    aria-label="Target pen dose value"
                  />
                  <span className="irg-dose-unit-affix">{penDoseUnit}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setPenDoseValue(prev => +(prev + (penDoseUnit === 'mg' ? 0.25 : 50)).toFixed(2));
                  }}
                  className="irg-step-btn"
                  title="Increase dose"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Dial Calibration & Realistic Pen Visualizer */}
          <div className="irg-visualizer-panel">
            <div className="irg-result-highlight-card">
              <div className="irg-rh-header">
                <span className="irg-rh-title">
                  {isCartridgeActive
                    ? (isEsPen ? 'Calibración de Dial · Cartucho 3 mL' : '3 mL Cartridge Dial Calibration')
                    : (isEsPen ? 'Calibración de Dial · Pluma Multidosis' : 'Multi-Dose Pen Dial Calibration')}
                </span>
                <span className="irg-rh-spec font-mono">{isEsPen ? '1 Clic = 0.01 mL' : '1 Click = 0.01 mL'}</span>
              </div>

              <div className="irg-rh-metrics">
                <div className="irg-metric-box">
                  <span className="irg-mb-label">{t.penDialLabel || (isEsPen ? 'Ajuste del Dial' : 'Dial Setting')}</span>
                  <span className="irg-mb-val font-mono text-sky-950">
                    {penClicks} <small className="text-sky-700">{isEsPen ? 'Clics / Unidades' : 'Clicks / Units'}</small>
                  </span>
                </div>
                <div className="irg-metric-box">
                  <span className="irg-mb-label">{t.liquidVol || (isEsPen ? 'Volumen Líquido' : 'Liquid Volume')}</span>
                  <span className="irg-mb-val font-mono text-sky-950">
                    {penVolumePerDoseMl.toFixed(2)} <small className="text-sky-700">mL</small>
                  </span>
                </div>
                <div className="irg-metric-box">
                  <span className="irg-mb-label">
                    {isCartridgeActive
                      ? (isEsPen ? 'Dosis en el Cartucho' : 'Total Doses in Cartridge')
                      : (t.penDosesInDevice || (isEsPen ? 'Dosis en la Pluma' : 'Total Doses in Pen'))}
                  </span>
                  <span className="irg-mb-val font-mono text-emerald-800">
                    ~{penTotalDoses} <small className="text-emerald-700">{isEsPen ? 'dosis' : 'doses'}</small>
                  </span>
                </div>
              </div>
            </div>

            {/* Realistic CSS Pen Graphic Stage */}
            <div className="irg-pen-stage" aria-label={`Pen display calibrated to ${penClicks} clicks`}>
              <div className="irg-pen-container">
                {/* Needle Hub */}
                <div className="irg-pen-needle">
                  <div className="irg-pen-needle-steel" />
                  <div className="irg-pen-needle-hub" />
                </div>

                {/* Cartridge Liquid Reservoir */}
                <div className="irg-pen-cartridge">
                  <div className="irg-pen-liquid-core" />
                  <div className="irg-pen-graduations">
                    <div className="irg-pen-tick" />
                    <div className="irg-pen-tick" />
                    <div className="irg-pen-tick" />
                    <div className="irg-pen-tick" />
                  </div>
                </div>

                {/* Pen Barrel Body */}
                <div className="irg-pen-body">
                  <div className="irg-pen-grip-lines" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="irg-pen-dial-window" title="Dose Dial Indicator">
                    <span className="irg-pen-dial-number font-mono">{penClicks}</span>
                  </div>
                </div>

                {/* Dial Knob & Thumb Button */}
                <div className="irg-pen-knob-wrap">
                  <div className="irg-pen-knob" />
                  <div className="irg-pen-button" />
                </div>
              </div>

              <div className="irg-pen-caption">
                <ShieldCheck size={13} color="#38bdf8" />
                <span>
                  {isEsPen
                    ? 'Compatible con agujas estándar ISO 11608-2 para pluma (31G / 32G × 4mm / 5mm) · 1 Clic = 0.01 mL'
                    : 'Compatible with standard ISO 11608-2 pen needles (31G / 32G × 4mm / 5mm) · 1 Click = 0.01 mL'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Protocol Steps for Pen vs Cartridge (Cartridge includes Phase 1: Loading into Reusable Pen) */}
        <div className="irg-protocol-steps">
          <h3 className="irg-steps-heading">
            {isCartridgeActive
              ? (isEsPen
                  ? 'Protocolo de Carga de Cartucho (3 mL) y Administración en Pluma Reutilizable'
                  : '3 mL Refill Cartridge Loading & Reusable Pen Administration Protocol')
              : (isEsPen
                  ? 'Protocolo Clínico de Administración (Pluma Precargada Multidosis)'
                  : 'Clinical Administration Protocol (Pre-filled Multi-Dose Pen)')}
          </h3>

          {isCartridgeActive && (
            <div style={{
              marginBottom: '12px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontSize: '0.8rem',
              lineHeight: 1.5,
            }}>
              <strong>{isEsPen ? '¿Cuál es la diferencia frente a la Pluma Precargada?' : 'Difference vs. Pre-filled Injector Pen:'}</strong>{' '}
              {isEsPen
                ? 'El cartucho de 3 mL contiene exactamente la misma solución líquida estéril y usa los mismos clics, pero se vende suelto para recargar su pluma metálica reutilizable. Solo requiere realizar el Paso 1 (inserción del cartucho) antes de colocar la aguja.'
                : 'The 3 mL refill cartridge contains the exact same sterile pre-filled liquid and uses identical dial clicks, but is sold standalone to reload your reusable metal pen. Simply complete Step 1 (cartridge insertion) before attaching your needle.'}
            </div>
          )}

          <div className="irg-steps-grid">
            {isCartridgeActive && (
              <div className="irg-step-card" style={{ borderColor: '#86efac', background: '#f8fff9' }}>
                <div className="irg-step-number" style={{ background: '#16a34a' }}>1</div>
                <div className="irg-step-content">
                  <h4 className="irg-step-title">
                    {isEsPen ? 'Fase 1 · Insertar Cartucho en Pluma Reutilizable' : 'Phase 1 · Load Cartridge into Reusable Pen'}
                  </h4>
                  <p className="irg-step-desc">
                    {isEsPen
                      ? 'Desenrosque el portacartuchos de su pluma reutilizable, retraiga el émbolo interno completamente a cero, introduzca el cartucho de vidrio de 3 mL (séptum hacia la punta) y enrosque el cuerpo firmemente hasta hacer tope.'
                      : 'Unscrew the cartridge holder from your reusable pen body, retract the internal plunger rod fully back to zero, slide the sterile 3 mL glass cartridge in (rubber septum facing front), and screw the barrel firmly back until locked.'}
                  </p>
                </div>
              </div>
            )}

            <div className="irg-step-card">
              <div className="irg-step-number">{isCartridgeActive ? 2 : 1}</div>
              <div className="irg-step-content">
                <h4 className="irg-step-title">
                  {isEsPen ? 'Inspección y Colocación de Aguja 31G/32G' : 'Clarity Check & Attach 31G/32G Pen Needle'}
                </h4>
                <p className="irg-step-desc">
                  {isEsPen
                    ? 'Verifique que la solución del cartucho sea 100% transparente, limpie el séptum con alcohol 70% y enrosque una aguja estéril nueva (31G/32G × 4–5 mm) en cada aplicación.'
                    : 'Inspect liquid clarity through the cartridge window, swab the rubber septum with 70% alcohol, and firmly screw on a fresh sterile ISO pen needle (31G/32G × 4–5 mm).'}
                </p>
              </div>
            </div>

            <div className="irg-step-card">
              <div className="irg-step-number">{isCartridgeActive ? 3 : 2}</div>
              <div className="irg-step-content">
                <h4 className="irg-step-title">
                  {isEsPen ? 'Purgado de Aire (1–2 Clics de Prueba)' : 'Air-Purge Priming (1–2 Test Clicks)'}
                </h4>
                <p className="irg-step-desc">
                  {isEsPen
                    ? 'Marque 1–2 clics de prueba, sostenga la pluma en vertical con la aguja hacia arriba y pulse el botón hasta ver aparecer una gota transparente en la punta.'
                    : 'Dial 1–2 test clicks, hold the pen upright with the needle pointing up, and press the injection button until a clear droplet appears at the needle tip.'}
                </p>
              </div>
            </div>

            <div className="irg-step-card">
              <div className="irg-step-number">{isCartridgeActive ? 4 : 3}</div>
              <div className="irg-step-content">
                <h4 className="irg-step-title">
                  {isEsPen ? `Marcar ${penClicks} Clics e Inyectar SubQ (90°)` : `Dial ${penClicks} Clicks & SubQ Injection (90°)`}
                </h4>
                <p className="irg-step-desc">
                  {isEsPen
                    ? `Gire el dial hasta ${penClicks} clics (${penVolumePerDoseMl.toFixed(2)} mL). Inserte a 90° en tejido subcutáneo abdominal o periumbilical, pulse a fondo y mantenga 6–10 segundos antes de retirar.`
                    : `Turn the dial window to ${penClicks} clicks (${penVolumePerDoseMl.toFixed(2)} mL). Insert at 90° into subcutaneous tissue, depress fully, and hold 6–10 seconds before withdrawing.`}
                </p>
              </div>
            </div>

            <div className="irg-step-card">
              <div className="irg-step-number">{isCartridgeActive ? 5 : 4}</div>
              <div className="irg-step-content">
                <h4 className="irg-step-title">
                  {isEsPen ? 'Retirar Aguja y Refrigerar (2°C–8°C)' : 'Discard Needle & Refrigerate (2°C–8°C)'}
                </h4>
                <p className="irg-step-desc">
                  {isEsPen
                    ? 'Desenrosque y deseche la aguja inmediatamente en contenedor de punzantes. Coloque el capuchón protector y guarde la pluma (y cartuchos de reserva) en nevera entre 2°C y 8°C. Nunca congelar ni guardar con aguja puesta.'
                    : 'Unscrew and discard the needle immediately into a sharps container. Replace the protective cap and refrigerate the pen (and spare cartridges) at 2°C–8°C. Never freeze or store with a needle attached.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="irg-disclaimer">
          <p>
            <strong>{isEsPen ? 'Aviso Clínico:' : 'Clinical Verification Notice:'}</strong>{' '}
            {isCartridgeActive
              ? (isEsPen
                  ? 'Los cartuchos de recambio de 3 mL vienen formulados en medio líquido estéril de fábrica y listos para cargar en plumas reutilizables compatibles (ISO 11608-2). No requieren reconstitución manual ni jeringas de insulina.'
                  : '3 mL refill cartridges are factory-formulated in sterile liquid media ready for loading into compatible ISO 11608-2 reusable injector pens. Zero manual mixing or insulin syringes required.')
              : (isEsPen
                  ? 'Las plumas multidosis precargadas vienen formuladas de fábrica en solución líquida estéril lista para usar. No requieren mezcla manual ni jeringas de insulina; confirme siempre los clics con su médico prescriptor.'
                  : 'Pre-filled multi-dose pens are factory-formulated in sterile liquid media ready to dial. Zero manual mixing or insulin syringes required; confirm individual click titration with an authorized physician.')}
          </p>
        </div>
      </div>
    );
  }

  // ── Intranasal Spray Administration Protocol View ────────────────────────
  if (isSpray) {
    const isEs = lang === 'es';
    const activeDoseMg = +(sprayPuffs * sprayMgPerActuation).toFixed(3);
    const activeDoseMcg = Math.round(sprayPuffs * sprayMcgPerActuation);
    const doseLabel = activeDoseMcg >= 1000 
      ? `${activeDoseMg.toFixed(2)} mg` 
      : `${activeDoseMcg} mcg`;
    const remainingDoses = Math.floor(sprayTotalActuations / Math.max(1, sprayPuffs));

    return (
      <div className="irg-wrapper">
        {/* Header */}
        <div className="irg-header">
          <div className="irg-header-left">
            <div className="irg-badge" style={{ background: '#fdf4ff', color: '#86198f', borderColor: '#f0abfc' }}>
              <Sparkles size={13} />
              <span>{isEs ? 'Sistema de Administración Intranasal' : 'Intranasal Delivery System'}</span>
            </div>
            <h2 className="irg-title">
              <Thermometer size={20} color="#003666" />
              {isEs 
                ? 'Protocolo Clínico de Administración y Dosificación Intranasal' 
                : 'Clinical Intranasal Administration & Metered Dosing Protocol'}
            </h2>
            <p className="irg-subtitle">
              {isEs 
                ? 'Sistema de pulverización dosificada de absorción transmucosa en vehículo isotónico estéril. Absorción directa cerebro/mucosa eludiendo el metabolismo hepático de primer paso sin inyecciones ni agujas.'
                : 'Metered-dose mucosal delivery system formulated in sterile isotonic buffered vehicle. Direct mucosal absorption bypassing first-pass hepatic metabolism with zero needles or reconstitution.'}
            </p>
          </div>
        </div>

        {/* Workspace */}
        <div className="irg-workspace">
          {/* Controls / Specifications Panel */}
          <div className="irg-controls-panel">
            <h3 className="irg-panel-heading">{isEs ? 'Especificaciones del Dispositivo Nasal' : 'Nasal Device Specifications'}</h3>
            
            <div className="irg-summary-card" style={{ marginBottom: '16px' }}>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Mecanismo' : 'Mechanism'}</span>
                <span className="irg-sum-val">{isEs ? 'Bomba Nasal Dosificada (0.1 mL / spray)' : 'Metered Mucosal Pump (0.1 mL / spray)'}</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Contenido Total' : 'Total Formulation'}</span>
                <span className="irg-sum-val font-mono">{selectedStrength?.name || `${sprayTotalMg} mg`} ({sprayVolumeMl} mL)</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Dosis por Pulverización' : 'Dose per Spray'}</span>
                <span className="irg-sum-val font-semibold text-purple-900 font-mono">
                  {sprayMcgPerActuation >= 1000 ? `${sprayMgPerActuation.toFixed(2)} mg` : `${sprayMcgPerActuation} mcg`} (0.1 mL)
                </span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Pulverizaciones en Frasco' : 'Bottle Capacity'}</span>
                <span className="irg-sum-val font-mono">~{sprayTotalActuations} {isEs ? 'sprays dosificados' : 'metered sprays'}</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Reconstitución' : 'Reconstitution'}</span>
                <span className="irg-sum-val font-semibold text-emerald-700">
                  {isEs ? 'Ninguna requerida (Listo para usar)' : 'None required (Ready to use)'}
                </span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">{isEs ? 'Almacenamiento' : 'Storage Conditions'}</span>
                <span className="irg-sum-val font-semibold text-sky-900">2°C – 8°C ({isEs ? 'Posición vertical' : 'Upright'})</span>
              </div>
            </div>

            {/* Interactive Dose Titration */}
            <div className="irg-control-group">
              <div className="irg-control-label-row">
                <label className="irg-label">
                  <CheckCircle2 size={14} color="#a21caf" />
                  {isEs ? 'Pulsaciones por Toma Clínica' : 'Sprays / Puffs per Dose'}
                </label>
              </div>

              <div className="irg-pill-selector" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                {[1, 2, 3, 4].map(puffs => (
                  <button
                    key={puffs}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      setSprayPuffs(puffs);
                    }}
                    className={`irg-pill-btn ${sprayPuffs === puffs ? 'active' : ''}`}
                    style={sprayPuffs === puffs ? { background: '#86198f', borderColor: '#701a75' } : {}}
                  >
                    {puffs} {puffs === 1 ? (isEs ? 'spray' : 'spray') : (isEs ? 'sprays' : 'sprays')}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: '10px', fontSize: '0.8rem', color: '#64748b' }}>
                {sprayPuffs === 1 && (isEs ? '1 pulverización en una fosa nasal.' : '1 spray into a single nostril.')}
                {sprayPuffs === 2 && (isEs ? '1 pulverización en cada fosa nasal (bilateral).' : '1 spray into each nostril (bilateral).')}
                {sprayPuffs === 3 && (isEs ? '3 pulverizaciones alternando fosas nasales.' : '3 sprays alternating nostrils.')}
                {sprayPuffs === 4 && (isEs ? '2 pulverizaciones en cada fosa nasal (bilateral).' : '2 sprays into each nostril (bilateral).')}
              </div>
            </div>
          </div>

          {/* Right Column: Visual Metrics & Protocol Steps */}
          <div className="irg-visual-panel">
            {/* Highlight Metric Card */}
            <div className="irg-result-highlight-card" style={{ borderLeft: '4px solid #86198f' }}>
              <div className="irg-rh-header">
                <span className="irg-rh-title">{isEs ? 'Dosis Activa Entregada' : 'Total Delivered Active Dose'}</span>
                <span className="irg-rh-spec font-mono text-purple-800">
                  {sprayPuffs} × 0.1 mL = {(sprayPuffs * sprayActuationVolumeMl).toFixed(2)} mL
                </span>
              </div>

              <div className="irg-rh-metrics">
                <div className="irg-metric-box">
                  <span className="irg-mb-label">{isEs ? 'Dosis Activa Total' : 'Active Compound'}</span>
                  <span className="irg-mb-val font-mono text-purple-950 font-bold">
                    {doseLabel}
                  </span>
                </div>
                <div className="irg-metric-box">
                  <span className="irg-mb-label">{isEs ? 'Volumen Mucoso' : 'Mucosal Volume'}</span>
                  <span className="irg-mb-val font-mono text-slate-800">
                    {(sprayPuffs * sprayActuationVolumeMl).toFixed(2)} <small className="text-slate-500">mL</small>
                  </span>
                </div>
                <div className="irg-metric-box">
                  <span className="irg-mb-label">{isEs ? 'Tomas por Frasco' : 'Full Doses in Bottle'}</span>
                  <span className="irg-mb-val font-mono text-slate-800">
                    ~{remainingDoses} <small className="text-slate-500">{isEs ? 'tomas' : 'doses'}</small>
                  </span>
                </div>
              </div>
            </div>

            {/* Protocol Steps */}
            <div className="irg-protocol-steps" style={{ marginTop: '16px' }}>
              <h3 className="irg-steps-heading">{isEs ? 'Protocolo Clínico de Aplicación Transmucosa' : 'Step-by-Step Mucosal Protocol'}</h3>
              <div className="irg-steps-grid">
                <div className="irg-step-card">
                  <div className="irg-step-number" style={{ background: '#86198f' }}>1</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">{isEs ? 'Cebado de la Boquilla' : 'Priming the Nozzle'}</h4>
                    <p className="irg-step-desc">
                      {isEs
                        ? 'En el primer uso o tras >5 días sin utilizar, presione el pulsador 2–3 veces al aire hasta obtener una micronización fina y constante.'
                        : 'On first clinical use or after 5+ days of non-use, pump 2–3 times into the air until a uniform fine aerosol mist is emitted.'}
                    </p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number" style={{ background: '#86198f' }}>2</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">{isEs ? 'Higiene y Despeje Nasal' : 'Clear Nasal Passages'}</h4>
                    <p className="irg-step-desc">
                      {isEs
                        ? 'Suénese suavemente antes de aplicar. Mantenga la cabeza recta o ligeramente inclinada hacia adelante para evitar deglutir la solución.'
                        : 'Gently blow nose before administration. Keep head tilted slightly forward to avoid swallowing the formulation.'}
                    </p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number" style={{ background: '#86198f' }}>3</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">{isEs ? 'Ángulo de Insuflación' : 'Angle of Application'}</h4>
                    <p className="irg-step-desc">
                      {isEs
                        ? 'Inserte la punta en la fosa nasal y ocluya la fosa contraria. Apunte hacia la oreja del mismo lado (lejos del tabique nasal). Presione firmemente inhalando con suavidad.'
                        : 'Insert tip into nostril, occlude opposite nostril. Aim slightly outward toward the ear (away from septum). Press actuator firmly while inhaling gently.'}
                    </p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number" style={{ background: '#86198f' }}>4</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">{isEs ? 'Absorción y Cuidados' : 'Absorption & Hygiene'}</h4>
                    <p className="irg-step-desc">
                      {isEs
                        ? 'Exhale por la boca. No aspire con fuerza ni se suene la nariz durante 15 minutos. Limpie el aplicador con una gasa estéril y coloque la tapa.'
                        : 'Exhale through mouth. Do not sniff forcefully or blow nose for 15 minutes. Wipe nozzle with a sterile wipe and replace protective cap.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clinical Disclaimer */}
        <div className="irg-disclaimer">
          <p>
            <strong>{isEs ? 'Aviso de Verificación Clínica:' : 'Clinical Verification Notice:'}</strong>{' '}
            {isEs
              ? 'Los péptidos en spray nasal están formulados en solución estéril e isotónica y no requieren reconstitución manual con disolventes. La pauta de dosificación y frecuencia debe ser confirmada por un profesional médico habilitado.'
              : 'Intranasal peptides are formulated in sterile, buffered isotonic media and require zero manual solvent dilution. Dosage and administration frequency must be confirmed by an authorized medical practitioner.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Oral Capsule / Gastro-Resistant Protocol View ─────────────────────────
  if (isOral) {
    return (
      <div className="irg-wrapper">
        <div className="irg-header">
          <div className="irg-header-left">
            <div className="irg-badge">
              <Sparkles size={13} />
              <span>Enteric Gastro-Resistant Delivery</span>
            </div>
            <h2 className="irg-title">
              <Thermometer size={20} color="#003666" />
              Clinical Oral Administration Protocol
            </h2>
            <p className="irg-subtitle">
              Engineered acid-resistant enteric matrix designed to shield active peptide bonds from gastric degradation, ensuring targeted systemic absorption in the small intestine.
            </p>
          </div>
        </div>

        <div className="irg-workspace">
          <div className="irg-controls-panel">
            <h3 className="irg-panel-heading">Oral Formulation Parameters</h3>
            
            <div className="irg-summary-card" style={{ marginBottom: '16px' }}>
              <div className="irg-sum-item">
                <span className="irg-sum-label">Capsule Technology</span>
                <span className="irg-sum-val">pH-Dependent Acid-Resistant HPMC</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">Active Dose</span>
                <span className="irg-sum-val">{selectedStrength?.name || 'Standard Unit Dose'}</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">Administration Timing</span>
                <span className="irg-sum-val font-semibold text-sky-950">Fasting / Empty stomach</span>
              </div>
              <div className="irg-sum-item">
                <span className="irg-sum-label">Storage Conditions</span>
                <span className="irg-sum-val font-semibold text-sky-900">15°C – 25°C (Cool, dry place)</span>
              </div>
            </div>
          </div>

          <div className="irg-visual-panel">
            <div className="irg-protocol-steps" style={{ marginTop: 0 }}>
              <h3 className="irg-steps-heading">Clinical Ingestion Guidelines</h3>
              <div className="irg-steps-grid">
                <div className="irg-step-card">
                  <div className="irg-step-number">1</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">Fasting Administration</h4>
                    <p className="irg-step-desc">Take first thing in the morning upon waking, or at least 2 hours after food intake to optimize gastric transit time.</p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number">2</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">Swallow Whole with Water</h4>
                    <p className="irg-step-desc">Ingest capsule whole with 200–250 mL of room-temperature water. Do not chew, open, or dissolve the capsule.</p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number">3</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">Post-Ingestion Window</h4>
                    <p className="irg-step-desc">Wait at least 30 to 45 minutes before eating or drinking hot coffee/tea to allow safe passage into the duodenum.</p>
                  </div>
                </div>
                <div className="irg-step-card">
                  <div className="irg-step-number">4</div>
                  <div className="irg-step-content">
                    <h4 className="irg-step-title">Protection from Humidity</h4>
                    <p className="irg-step-desc">Keep bottle tightly sealed with desiccant pouch inside. Avoid exposure to high heat and direct sunlight.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="irg-disclaimer">
          <p>
            <strong>Clinical Verification Notice:</strong> Enteric capsules rely on intact coatings to bypass stomach acid. Never break or dissolve the capsule prior to ingestion.
          </p>
        </div>
      </div>
    );
  }

  // ── Standard Lyophilized Vial & Syringe Reconstitution View ─────────────────

  // ── Derived Posology & Vial-Yield variables (used in Clinical Administration Profile grid) ──
  const safeDosesPerVial = totalDosesInVial > 0 ? Math.floor(totalDosesInVial) : 0;

  // Infer dosing frequency from product name / protocol
  const _productName = (product?.name || product?.slug || '').toLowerCase();
  const _isWeekly = _productName.includes('tirzepatide') || _productName.includes('semaglutide') || _productName.includes('glp');
  const _isDaily = !_isWeekly && (
    _productName.includes('bpc') || _productName.includes('tb500') || _productName.includes('ghk') ||
    _productName.includes('peptide') || _productName.includes('igf')
  );
  const doseFrequency = activeSelectedProtocol?.dosing_frequency
    || activeSelectedProtocol?.administration_frequency
    || (activeSelectedProtocol?.phases?.[0]?.administration_frequency)
    || (_isWeekly ? 'Weekly (q7d)' : _isDaily ? 'Daily (q24h)' : 'Per protocol');
  const administrationTiming = activeSelectedProtocol?.administration_timing
    || (_isWeekly ? 'Morning / Fasted' : _isDaily ? 'Morning or Bedtime' : 'Per physician guidance');

  // Vial supply duration: how many days / weeks does one vial last at current dose
  const _daysPerVial = (safeDosesPerVial > 0 && doseMg > 0)
    ? (_isWeekly ? safeDosesPerVial * 7 : safeDosesPerVial)
    : 0;
  const safeDaysDuration = Math.round(_daysPerVial) || 0;
  const safeWeeksDuration = safeDaysDuration > 0 ? +(safeDaysDuration / 7).toFixed(1) : 0;

  return (
    <div className="irg-wrapper">
      {/* ── Subtitle / Instructions ── */}
      <div className="irg-header" style={{ borderBottom: 'none', paddingBottom: '0.25rem', marginBottom: '0.5rem' }}>
        <p className="irg-subtitle">
          {t.interactiveCalcSubtitle || 'Simulate precise Bacteriostatic Water (BAC) volume and target dose to visualize the exact draw line on a U-100 insulin syringe in real time.'}
        </p>
      </div>

      {/* ── Protocol Baseline Tracking Bar ── */}
      <div className={`irg-baseline-bar ${isModifiedFromBaseline ? 'modified' : 'standard'}`}>
        <div className="irg-baseline-info">
          {isModifiedFromBaseline ? (
            <>
              <span className="irg-baseline-icon-warn">⚠️</span>
              <div className="irg-baseline-text">
                <strong>{lang === 'es' ? 'Parámetros modificados (Simulación clínica orientativa):' : 'Reference Parameters Modified (Clinical Simulation Model):'}</strong>
                <span> {lang === 'es' ? 'Dosis a extraer' : 'Target Draw'}: {doseValue} {doseUnit} · {lang === 'es' ? 'Diluyente' : 'Diluent'}: {safeBacMl.toFixed(1)} mL BAC · {lang === 'es' ? 'Vial' : 'Vial'}: {safeVialMg} mg</span>
                <span className="irg-baseline-origin">
                  {lang === 'es'
                    ? `Línea base estándar de monografía: ${baselineState.baseDose} mg dosis · ${baselineState.baseBac.toFixed(1)} mL agua BAC (${((baselineState.baseMg) / (baselineState.baseBac)).toFixed(1)} mg/mL). Advertencia: Los valores del simulador son orientativos. El médico prescriptor es el único responsable de determinar la dosificación adecuada y pauta definitiva.`
                    : `Standard Monograph Baseline: ${baselineState.baseDose} mg target dose · ${baselineState.baseBac.toFixed(1)} mL BAC Water (${((baselineState.baseMg) / (baselineState.baseBac)).toFixed(1)} mg/mL). Notice: Simulator values are strictly indicative. The prescribing physician must establish the final adequate therapeutic dosage and administration protocol.`}
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="irg-baseline-icon-check">●</span>
              <div className="irg-baseline-text">
                <strong>{lang === 'es' ? 'Línea base de referencia de la monografía (Orientativo):' : 'Monograph Baseline Reference Model (Indicative):'}</strong>
                <span> {lang === 'es' ? `Sincronizado con la tabla analítica (${safeVialMg} mg vial · ${safeBacMl.toFixed(1)} mL diluyente BAC · ${concentrationMgMl.toFixed(1)} mg/mL). Sujeto a prescripción médica final.` : `Synchronized with monograph table (${safeVialMg} mg vial · ${safeBacMl.toFixed(1)} mL BAC diluent · ${concentrationMgMl.toFixed(1)} mg/mL concentration). Subject to prescribing physician clinical authorization.`}</span>
              </div>
            </>
          )}
        </div>
        {isModifiedFromBaseline && (
          <button
            type="button"
            onClick={handleResetToBaseline}
            className="irg-baseline-reset-btn"
            title={lang === 'es' ? 'Restablecer todos los parámetros a la línea base de la monografía' : 'Reset all parameters to monograph baseline'}
          >
            {lang === 'es' ? '↺ Restablecer a línea base' : '↺ Reset to Standard Baseline'}
          </button>
        )}
      </div>

      {/* ── 1. Vial Solution Preparation Block (Top Horizontal Grid) ── */}
      <div className="irg-vial-prep-block">
        <div className="irg-vial-prep-grid">
          {/* Control 1: Vial Active Content */}
          <div className="irg-control-group">
            <div className="irg-control-label-row">
              <label className="irg-label">
                <FlaskConical size={14} color="#0284c7" />
                {t.vialContentLabel || 'Vial Active Content'}
              </label>
              <span className="irg-val-badge font-mono">{safeVialMg} mg</span>
            </div>
            <div className="irg-pills-row">
              {productVialOptions.map(opt => (
                <button
                  key={opt.mg}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setVialMg(opt.mg);
                    if (typeof onStrengthChange === 'function') {
                      onStrengthChange(opt.label || `${opt.mg} mg`);
                    }
                  }}
                  className={`irg-pill-btn ${safeVialMg === opt.mg ? 'active' : ''}`}
                >
                  {opt.mg} mg
                </button>
              ))}
            </div>
            {isBlend && (
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.35rem', lineHeight: 1.35 }}>
                Lot Formulation: <strong style={{ color: '#003666' }}>{selectedStrength?.name || `${safeVialMg} mg`}</strong>
              </div>
            )}
          </div>

          {/* Control 2: Bacteriostatic Water Added */}
          <div className="irg-control-group">
            <div className="irg-control-label-row">
              <label className="irg-label">
                <Droplets size={14} color="#0284c7" />
                {t.bacWaterLabel || 'BAC Water Added (Solvent)'}
              </label>
              <span className="irg-val-badge font-mono">{safeBacMl.toFixed(1)} mL</span>
            </div>
            <div className="irg-pills-row">
              {dynamicBacPresets.map(ml => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setBacWaterMl(ml);
                  }}
                  className={`irg-pill-btn ${safeBacMl === ml ? 'active' : ''}`}
                >
                  {ml.toFixed(1)} mL
                </button>
              ))}
            </div>
            <div className="irg-slider-row">
              <input
                type="range"
                min="0.5"
                max="10.0"
                step="0.5"
                value={safeBacMl}
                onChange={(e) => {
                  triggerHaptic('tap');
                  setBacWaterMl(parseFloat(e.target.value));
                }}
                className="irg-range-slider"
                aria-label="BAC Water Volume Slider"
              />
            </div>
          </div>
        </div>

        {/* Global Concentration Banner */}
        <div className="irg-solution-banner">
          <div className="irg-sb-icon">💡</div>
          <div className="irg-sb-body">
            <div className="irg-sb-title">
              <span>{lang === 'es' ? 'Concentración Nominal del Vial:' : 'Nominal Vial Concentration:'}</span>
              <strong className="font-mono font-bold text-sky-950"> {concentrationMgMl.toFixed(2)} mg/mL</strong>
              <span className="irg-sb-tag font-mono"> ({Math.round(concentrationMcgMl).toLocaleString()} mcg/mL · {safeVialMg} mg en {safeBacMl.toFixed(1)} mL BAC)</span>
            </div>
            <div className="irg-sb-desc">
              {lang === 'es' 
                ? 'La concentración es uniforme en todo el volumen. Seleccione la fase clínica o ajuste libremente los mg/mcg a extraer en la jeringa:' 
                : 'Uniform concentration across vial volume. Select your clinical phase or adjust exact dose to draw in the U-100 syringe below:'}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Target Dose & Precision Syringe Calibration Workspace ── */}
      <div className="irg-workspace">
        
        {/* ── CLINICAL PATHWAY: 4-Step Linear Flow ── */}
        {(activeSelectedProtocol || primaryProtocol) && (() => {
          const proto = activeSelectedProtocol || primaryProtocol;
          const phases = clinicalPhases || [];
          const isEs = lang === 'es';
          return (
            <div style={{ gridColumn: '1 / -1', marginBottom: '20px' }}>

              {/* ── Section Header ── */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                flexWrap: 'wrap', gap: '8px', marginBottom: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '30px', height: '30px', borderRadius: '7px',
                    background: 'rgba(56,189,248,0.15)', border: '1px solid rgba(56,189,248,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', flexShrink: 0
                  }}>
                    <Activity size={16} />
                  </div>
                  <div>
                    <div style={{
                      fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.08em',
                      textTransform: 'uppercase', color: '#7dd3fc', display: 'flex',
                      alignItems: 'center', gap: '6px', flexWrap: 'wrap'
                    }}>
                      <span>{isEs ? 'VÍA CLÍNICA INTERACTIVA' : 'CLINICAL PATHWAY'}</span>
                      {proto.duration && <span style={{ background: 'rgba(56,189,248,0.2)', color: '#e0f2fe', padding: '1px 6px', borderRadius: '4px', fontSize: '0.62rem' }}>{proto.duration}</span>}
                      {proto.phasesCount && <span style={{ background: 'rgba(255,255,255,0.12)', color: '#e0f2fe', padding: '1px 6px', borderRadius: '4px', fontSize: '0.62rem' }}>{proto.phasesCount} {isEs ? 'fases' : 'phases'}</span>}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                      {isEs ? 'Sigue los 4 pasos para configurar y administrar tu dosis' : 'Follow 4 steps to configure and administer your dose'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <a href="/proto" target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: '0.7rem', color: '#64748b', textDecoration: 'none', padding: '4px 10px', borderRadius: '6px', border: '1px solid #334155', background: 'transparent', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Layers size={12} />{isEs ? 'Todos los protocolos ↗' : 'All protocols ↗'}
                  </a>
                  <a href={`/proto/${proto.slug || proto.id}`} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: '0.7rem', color: '#38bdf8', textDecoration: 'none', padding: '4px 10px', borderRadius: '6px', border: '1px solid rgba(56,189,248,0.4)', background: 'rgba(56,189,248,0.08)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FileText size={12} />{isEs ? 'Ver protocolo completo ↗' : 'Full protocol ↗'}
                  </a>
                </div>
              </div>

              {/* ── GCP Wizard: 4-Step Progressive Disclosure ── */}
              <div className="irg-wizard-root">

                {/* ─── Stepper bar ─── */}
                <div className="irg-wizard-stepper" role="list" aria-label="Clinical pathway steps">
                  {[
                    { n: 1, label: isEs ? 'Protocolo' : 'Protocol' },
                    { n: 2, label: isEs ? 'Fases' : 'Phases' },
                    { n: 3, label: isEs ? 'Viales' : 'Vials' },
                    { n: 4, label: isEs ? 'Preparar' : 'Prepare' }
                  ].map(({ n, label }, i) => {
                    const done = n < activeStep;
                    const cur  = n === activeStep;
                    return (
                      <React.Fragment key={n}>
                        {i > 0 && <div className={`irg-ws-connector ${done ? 'done' : ''}`} />}
                        <button
                          type="button"
                          role="listitem"
                          aria-current={cur ? 'step' : undefined}
                          onClick={() => setActiveStep(n)}
                          className={`irg-ws-step ${done ? 'done' : ''} ${cur ? 'active' : ''}`}
                        >
                          <div className="irg-ws-circle">{done ? '✓' : n}</div>
                          <span className="irg-ws-label">{label}</span>
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* ─── Two-column body: content + summary ─── */}
                <div className="irg-wizard-body">

                  {/* ─── MAIN CONTENT PANEL ─── */}
                  <div className="irg-wizard-content">

                    {/* STEP 1 — Protocol */}
                    {activeStep === 1 && (
                      <div className="irg-wstep-panel">
                        <div className="irg-wstep-heading">
                          <span className="irg-wstep-num">1</span>
                          <div>
                            <div className="irg-wstep-title">{isEs ? 'Selecciona el protocolo' : 'Select Protocol'}</div>
                            <div className="irg-wstep-sub">{isEs ? 'Elige el plan de tratamiento para este péptido' : 'Choose the treatment plan for this peptide'}</div>
                          </div>
                        </div>
                        <div className="irg-wstep-rows">
                          {(associatedProtocols && associatedProtocols.length > 0 ? associatedProtocols : [proto]).filter(Boolean).map(p => {
                            const isSel = (p.id || p.slug) === (proto.id || proto.slug);
                            return (
                              <button
                                key={p.id || p.slug}
                                type="button"
                                onClick={() => { handleProtocolChange(p.id || p.slug); }}
                                className={`irg-wrow ${isSel ? 'selected' : ''}`}
                              >
                                <div className="irg-wrow-radio">
                                  <div className={`irg-wrow-dot ${isSel ? 'filled' : ''}`} />
                                </div>
                                <div className="irg-wrow-body">
                                  <div className="irg-wrow-name">
                                    {p.name}
                                    {p.isPrimary && <span className="irg-wrow-primary-tag">★ Primary</span>}
                                  </div>
                                  <div className="irg-wrow-meta">
                                    <span>{p.duration || '8 Weeks'}</span>
                                    <span className="irg-wrow-dot-sep">·</span>
                                    <span>{p.phasesCount || phases.length} {isEs ? 'fases' : 'phases'}</span>
                                    {p.category && <><span className="irg-wrow-dot-sep">·</span><span>{p.category}</span></>}
                                  </div>
                                  {p.description && <div className="irg-wrow-desc">{p.description}</div>}
                                </div>
                                {isSel && <div className="irg-wrow-check">✓</div>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* STEP 2 — Phases */}
                    {activeStep === 2 && (
                      <div className="irg-wstep-panel">
                        <div className="irg-wstep-heading">
                          <span className="irg-wstep-num">2</span>
                          <div>
                            <div className="irg-wstep-title">{isEs ? 'Selecciona la fase activa' : 'Select Active Phase'}</div>
                            <div className="irg-wstep-sub">{proto.name} · {proto.duration || ''}</div>
                          </div>
                        </div>
                        <div className="irg-wstep-rows">
                          {phases.map((phase, idx) => {
                            const isPhSel = activePhaseId === phase.id;
                            const dMg = phase.unit === 'mcg' ? phase.dose / 1000 : phase.dose;
                            const advice = fullStrategy?.phases?.find(ph => Math.abs(ph.doseMg - dMg) <= 0.05);
                            return (
                              <button
                                key={phase.id}
                                type="button"
                                onClick={() => handleSelectPhase(phase)}
                                className={`irg-wrow ${isPhSel ? 'selected' : ''}`}
                              >
                                <div className="irg-wrow-radio">
                                  <div className={`irg-wrow-dot ${isPhSel ? 'filled' : ''}`} />
                                </div>
                                <div className="irg-wrow-body">
                                  <div className="irg-wrow-name">
                                    {phase.name}
                                    {isPhSel && <span className="irg-wrow-active-tag">✓ {isEs ? 'Activa' : 'Active'}</span>}
                                  </div>
                                  <div className="irg-wrow-meta">
                                    <span className="irg-wrow-dose-badge">{phase.dose} {phase.unit}</span>
                                    {phase.timing && <><span className="irg-wrow-dot-sep">·</span><span>{phase.timing}</span></>}
                                    {advice && <><span className="irg-wrow-dot-sep">·</span><span className="irg-wrow-vial-badge">Vial: {advice.recommendedVialMg} mg</span></>}
                                  </div>
                                </div>
                                <div className="irg-wrow-phase-num">{phase.phaseNum || idx + 1}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* STEP 3 — Vials to Buy */}
                    {activeStep === 3 && (
                      <div className="irg-wstep-panel">
                        <div className="irg-wstep-heading">
                          <span className="irg-wstep-num">3</span>
                          <div>
                            <div className="irg-wstep-title">{isEs ? 'Viales a comprar' : 'Vials to Procure'}</div>
                            <div className="irg-wstep-sub">{isEs ? 'Lista de viales para el ciclo completo' : 'Procurement list for the full cycle'}</div>
                          </div>
                        </div>
                        <div className="irg-wstep-procurement">
                          {fullStrategy?.phases?.length > 0 ? (
                            <>
                              <div className="irg-wstep-table-header">
                                <span>{isEs ? 'Fase' : 'Phase'}</span>
                                <span>{isEs ? 'Dosis' : 'Dose'}</span>
                                <span>{isEs ? 'Vial' : 'Vial'}</span>
                                <span>{isEs ? 'Cant.' : 'Qty'}</span>
                              </div>
                              {fullStrategy.phases.map((ph, i) => {
                                const isCur = Math.abs(ph.doseMg - doseMg) <= 0.05;
                                return (
                                  <div key={i} className={`irg-wstep-table-row ${isCur ? 'current' : ''}`}>
                                    <span className="irg-wrow-name">{ph.name}</span>
                                    <span className="irg-wrow-dose-badge">{ph.doseMg} mg</span>
                                    <span className="irg-wrow-vial-badge">{ph.recommendedVialMg} mg</span>
                                    <span className="irg-wrow-qty">{ph.vialsNeeded || 1}×</span>
                                  </div>
                                );
                              })}
                              <div className="irg-wstep-total-row">
                                <span>{isEs ? 'Total viales' : 'Total vials'}:</span>
                                <strong>{fullStrategy.phases.reduce((acc, ph) => acc + (ph.vialsNeeded || 1), 0)} {isEs ? 'viales' : 'vials'}</strong>
                              </div>
                            </>
                          ) : (
                            <div className="irg-wrow">
                              <div className="irg-wrow-body">
                                <div className="irg-wrow-name">{safeVialMg} mg vial</div>
                                <div className="irg-wrow-meta">{safeBacMl.toFixed(1)} mL BAC · {concentrationMgMl.toFixed(2)} mg/mL</div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STEP 4 — Reconstitution */}
                    {activeStep === 4 && (
                      <div className="irg-wstep-panel">
                        <div className="irg-wstep-heading">
                          <span className="irg-wstep-num">4</span>
                          <div>
                            <div className="irg-wstep-title">{isEs ? 'Reconstitución' : 'Reconstitution'}</div>
                            <div className="irg-wstep-sub">{isEs ? 'Preparación del vial paso a paso' : 'Step-by-step vial preparation'}</div>
                          </div>
                        </div>
                        <div className="irg-wstep-rows">
                          {[
                            {
                              num: '①',
                              label: isEs ? 'Reconstituir' : 'Reconstitute',
                              highlight: false,
                              text: isEs
                                ? <><strong>{safeVialMg} mg</strong> + <strong>{safeBacMl.toFixed(1)} mL</strong> BAC. Inyectar lentamente a 45° por la pared del vial.</>
                                : <><strong>{safeVialMg} mg</strong> + <strong>{safeBacMl.toFixed(1)} mL</strong> BAC Water. Inject slowly down glass wall at 45°.</>
                            },
                            {
                              num: '②',
                              label: isEs ? 'Concentración' : 'Concentration',
                              highlight: false,
                              text: <><strong>{concentrationMgMl.toFixed(2)} mg/mL</strong> · {Math.round(concentrationMcgMl).toLocaleString()} mcg/mL</>
                            },
                            {
                              num: '③',
                              label: isEs ? 'Extraer en U-100' : 'Draw in U-100 Syringe',
                              highlight: true,
                              text: activePhase && activePhaseId !== 'custom'
                                ? <><strong>{activePhase.syringeUnits} UI</strong> ({activePhase.volMl} mL) {isEs ? 'para' : 'for'} {activePhase.dose} {activePhase.unit}</>
                                : <><strong>{syringeUnits.toFixed(0)} UI</strong> ({liquidVolumeMl.toFixed(2)} mL) {isEs ? 'para' : 'for'} {doseValue} {doseUnit}</>
                            },
                            {
                              num: '④',
                              label: isEs ? 'Rendimiento por vial' : 'Vial Yield',
                              highlight: false,
                              text: <><strong>{safeDosesPerVial} {isEs ? 'dosis' : 'doses'}</strong> / {isEs ? 'vial' : 'vial'} · {doseFrequency}</>
                            }
                          ].map(step => (
                            <div key={step.num} className={`irg-wrecon-row ${step.highlight ? 'highlight' : ''}`}>
                              <div className="irg-wrecon-num">{step.num}</div>
                              <div className="irg-wrecon-body">
                                <div className="irg-wrecon-label">{step.label}</div>
                                <div className="irg-wrecon-text">{step.text}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="irg-wstep-note">
                          {isEs ? '↓ Ajusta los parámetros y visualiza en la jeringa U-100 debajo' : '↓ Adjust parameters and visualize on the U-100 syringe below'}
                        </div>
                      </div>
                    )}

                  </div>{/* end irg-wizard-content */}

                  {/* ─── SUMMARY PANEL (sticky on desktop) ─── */}
                  <div className="irg-wizard-summary">
                    <div className="irg-wsum-title">{isEs ? 'Resumen del Ciclo' : 'Cycle Summary'}</div>
                    <div className="irg-wsum-rows">
                      <div className={`irg-wsum-row ${activeStep >= 1 ? 'done' : ''}`}>
                        <div className="irg-wsum-icon">{activeStep > 1 ? '✓' : '●'}</div>
                        <div className="irg-wsum-body">
                          <div className="irg-wsum-label">{isEs ? 'Protocolo' : 'Protocol'}</div>
                          <div className="irg-wsum-val">{proto.name}</div>
                          <div className="irg-wsum-meta">{proto.duration} · {proto.phasesCount || phases.length} {isEs ? 'fases' : 'phases'}</div>
                        </div>
                      </div>
                      <div className={`irg-wsum-row ${activePhaseId ? 'done' : 'pending'}`}>
                        <div className="irg-wsum-icon">{activePhase && activePhaseId !== 'custom' ? '✓' : '○'}</div>
                        <div className="irg-wsum-body">
                          <div className="irg-wsum-label">{isEs ? 'Fase' : 'Phase'}</div>
                          <div className="irg-wsum-val">{activePhase?.name || '—'}</div>
                          <div className="irg-wsum-meta">{activePhase ? `${activePhase.dose} ${activePhase.unit} · ${activePhase.timing || ''}` : isEs ? 'Selecciona una fase' : 'Select a phase'}</div>
                        </div>
                      </div>
                      <div className={`irg-wsum-row ${activeStep >= 3 ? 'done' : 'pending'}`}>
                        <div className="irg-wsum-icon">○</div>
                        <div className="irg-wsum-body">
                          <div className="irg-wsum-label">{isEs ? 'Viales' : 'Vials'}</div>
                          <div className="irg-wsum-val">
                            {fullStrategy?.phases?.length > 0
                              ? `${fullStrategy.phases.reduce((a, p) => a + (p.vialsNeeded || 1), 0)} ${isEs ? 'viales' : 'vials'}`
                              : `${safeVialMg} mg vial`}
                          </div>
                          <div className="irg-wsum-meta">{safeVialMg} mg · {safeBacMl.toFixed(1)} mL BAC</div>
                        </div>
                      </div>
                      <div className={`irg-wsum-row ${activeStep >= 4 ? 'done' : 'pending'}`}>
                        <div className="irg-wsum-icon">○</div>
                        <div className="irg-wsum-body">
                          <div className="irg-wsum-label">{isEs ? 'Reconstitución' : 'Reconstitution'}</div>
                          <div className="irg-wsum-val">{safeVialMg} mg + {safeBacMl.toFixed(1)} mL BAC</div>
                          <div className="irg-wsum-meta">{syringeUnits.toFixed(0)} UI · {safeDosesPerVial} {isEs ? 'dosis/vial' : 'doses/vial'}</div>
                        </div>
                      </div>
                    </div>
                    <div className="irg-wsum-footer">
                      <div className="irg-wsum-stat">
                        <span>{isEs ? 'Frecuencia' : 'Frequency'}:</span>
                        <strong>{doseFrequency}</strong>
                      </div>
                      <div className="irg-wsum-stat">
                        <span>{isEs ? 'Dosis/vial' : 'Doses/vial'}:</span>
                        <strong>{safeDosesPerVial}</strong>
                      </div>
                    </div>
                  </div>

                </div>{/* end irg-wizard-body */}

                {/* ─── Bottom Navigation Bar ─── */}
                <div className="irg-wizard-nav">
                  <button
                    type="button"
                    className="irg-wnav-back"
                    onClick={() => setActiveStep(s => Math.max(1, s - 1))}
                    disabled={activeStep === 1}
                  >
                    ← {isEs ? 'Anterior' : 'Back'}
                  </button>
                  <div className="irg-wnav-dots">
                    {[1,2,3,4].map(n => (
                      <button key={n} type="button" onClick={() => setActiveStep(n)}
                        className={`irg-wnav-dot ${n === activeStep ? 'active' : ''}`}
                      />
                    ))}
                  </div>
                  {activeStep < 4 ? (
                    <button
                      type="button"
                      className="irg-wnav-next"
                      onClick={() => setActiveStep(s => Math.min(4, s + 1))}
                    >
                      {isEs ? 'Continuar' : 'Continue'} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="irg-wnav-next done"
                      onClick={() => { const el = document.getElementById('irg-syringe-section'); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); }}
                    >
                      {isEs ? 'Ver Jeringa ↓' : 'View Syringe ↓'}
                    </button>
                  )}
                </div>


              </div>{/* end irg-wizard-root */}
            </div>
          );
        })()}



        {/* Left Column: Target Dose Selector & Step Stepper */}
        <div className="irg-controls-panel">
          
          <div className="irg-control-group">
            <div className="irg-control-label-row">
              <label className="irg-label">
                <CheckCircle2 size={14} color="#0284c7" />
                {t.targetDoseLabel || 'Target Injection Dose to Draw'}
              </label>
              <span className="irg-val-badge font-mono">{doseValue} {doseUnit}</span>
            </div>

            {/* 🖥️ Desktop / Laptop: Protocol Phase Selector Cards (Auto-fit Columns + Custom) */}
            <div className="irg-phase-cards-grid">
              {clinicalPhases.map((phase, idx) => {
                const isActive = activePhaseId === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => handleSelectPhase(phase)}
                    className={`irg-phase-card ${isActive ? 'active' : ''}`}
                    title={`${phase.phaseLabel}: ${phase.name} — ${phase.dose} ${phase.unit} (${phase.subtitle})`}
                  >
                    <div className="irg-pc-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="irg-pc-num-circle">{phase.phaseNum || idx + 1}</span>
                        <span className="irg-pc-overline">{phase.phaseLabel}</span>
                      </div>
                      <span className="irg-pc-badge">{phase.badge}</span>
                    </div>
                    <div className="irg-pc-title">{phase.name}</div>
                    {phase.timing && (
                      <div className="irg-pc-timing-badge">
                        ⏱️ {phase.timing}
                      </div>
                    )}
                    {(() => {
                      const dMg = phase.unit === 'mcg' ? phase.dose / 1000 : phase.dose;
                      const advice = fullStrategy?.phases?.find(ph => Math.abs(ph.doseMg - dMg) <= 0.05);
                      if (!advice) return null;
                      return (
                        <div style={{
                          display: 'inline-block',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          background: '#f0fdf4',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          width: 'fit-content',
                          marginTop: '2px'
                        }}>
                          Vial: {advice.recommendedVialMg} mg
                        </div>
                      );
                    })()}
                    <div className="irg-pc-dose-row">
                      <span className="irg-pc-num font-mono">{phase.dose}</span>
                      <span className="irg-pc-unit">{phase.unit}</span>
                    </div>
                    <div className="irg-pc-quick-reconstitution">
                      <span>💉 <strong>{phase.syringeUnits} UI</strong></span>
                      <span style={{ opacity: 0.5 }}>•</span>
                      <span>{phase.injectionsPerVial ?? phase.dosesPerVial} {lang === 'es' ? 'dosis' : 'doses'}</span>
                    </div>
                    <div className="irg-pc-status">
                      {isActive ? (
                        <span className="irg-pc-status-active">✓ {lang === 'es' ? 'Fase Activa' : 'Active Phase'}</span>
                      ) : (
                        <span className="irg-pc-select-hint">{lang === 'es' ? 'Seleccionar' : 'Select'}</span>
                      )}
                    </div>
                  </button>
                );
              })}

              {/* Custom / Manual Titration Card on Desktop */}
              <button
                type="button"
                onClick={handleSelectCustom}
                className={`irg-phase-card custom ${activePhaseId === 'custom' ? 'active' : ''}`}
                title={lang === 'es' ? 'Ajustar dosis libremente en micro-titulación' : 'Fine-tune custom dose freely'}
              >
                <div className="irg-pc-header">
                  <span className="irg-pc-overline">{lang === 'es' ? 'LIBRE' : 'CUSTOM'}</span>
                  <span className="irg-pc-badge">{lang === 'es' ? 'Manual' : 'Fine-Tune'}</span>
                </div>
                <div className="irg-pc-title">{lang === 'es' ? 'Personalizada' : 'Custom Dose'}</div>
                <div className="irg-pc-dose-row">
                  <span className="irg-pc-num font-mono">{doseValue}</span>
                  <span className="irg-pc-unit">{doseUnit}</span>
                </div>
                <div className="irg-pc-quick-reconstitution">
                  <span>💉 <strong>{Number.isInteger(Math.round(syringeUnits * 10) / 10) ? Math.round(syringeUnits) : syringeUnits.toFixed(1)} UI</strong></span>
                  <span style={{ opacity: 0.5 }}>•</span>
                  <span>{totalDosesInVial} {lang === 'es' ? 'dosis' : 'doses'}</span>
                </div>
                <div className="irg-pc-status">
                  {activePhaseId === 'custom' ? (
                    <span className="irg-pc-status-active">✓ {lang === 'es' ? 'Dosis Activa' : 'Active Dose'}</span>
                  ) : (
                    <span className="irg-pc-select-hint">{lang === 'es' ? 'Ajustar' : 'Fine-Tune'}</span>
                  )}
                </div>
              </button>
            </div>

            {/* 📱 Mobile: Segmented Pill Bar + Active Detail Summary Card */}
            <div className="irg-mobile-phase-container">
              <div className="irg-mobile-segmented-bar" role="tablist" aria-label="Clinical Phase Selector">
                {clinicalPhases.map(phase => {
                  const isActive = activePhaseId === phase.id;
                  return (
                    <button
                      key={phase.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectPhase(phase)}
                      className={`irg-mobile-tab-btn ${isActive ? 'active' : ''}`}
                    >
                      <span className="irg-mtb-label">{phase.phaseLabel}</span>
                      <span className="irg-mtb-dose font-mono">{phase.dose} {phase.unit}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activePhaseId === 'custom'}
                  onClick={handleSelectCustom}
                  className={`irg-mobile-tab-btn ${activePhaseId === 'custom' ? 'active' : ''}`}
                >
                  <span className="irg-mtb-label">{lang === 'es' ? 'LIBRE' : 'CUSTOM'}</span>
                  <span className="irg-mtb-dose font-mono">{doseValue} {doseUnit}</span>
                </button>
              </div>

              {/* Active Phase Summary Card on Mobile */}
              <div className={`irg-mobile-active-card ${activePhaseId === 'custom' ? 'custom' : ''}`}>
                <div className="irg-mac-left">
                  <div className="irg-mac-tag-row">
                    <span className="irg-mac-phase-name">{activePhaseObj.phaseLabel}: {activePhaseObj.name}</span>
                    <span className="irg-mac-badge">{activePhaseObj.badge}</span>
                  </div>
                  <div className="irg-mac-sub font-mono">{activePhaseObj.subtitle}</div>
                </div>
                <div className="irg-mac-right">
                  <div className="irg-mac-dose-wrap font-mono">
                    <span className="irg-mac-num">{activePhaseObj.dose}</span>
                    <span className="irg-mac-unit">{activePhaseObj.unit}</span>
                  </div>
                  <span className="irg-mac-active-pill">✓ {lang === 'es' ? 'Activa' : 'Active'}</span>
                </div>
              </div>
            </div>

            {/* Fine-Tuning & Micro-Titration Header */}
            <div className="irg-fine-tune-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="irg-ft-label">
                  {lang === 'es' ? 'Ajuste manual o micro-titulación:' : 'Fine-tuning & micro-titration:'}
                </span>
                {activePhaseId === 'custom' && (
                  <span className="irg-custom-active-tag font-mono">
                    ● {lang === 'es' ? 'Dosis Manual' : 'Custom Dose'}: {doseValue} {doseUnit}
                  </span>
                )}
              </div>
              <div className="irg-unit-toggle">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setDoseUnit('mg');
                  }}
                  className={`irg-toggle-btn ${doseUnit === 'mg' ? 'active' : ''}`}
                >
                  mg
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setDoseUnit('mcg');
                  }}
                  className={`irg-toggle-btn ${doseUnit === 'mcg' ? 'active' : ''}`}
                >
                  mcg
                </button>
              </div>
            </div>

            <div className="irg-pills-row">
              {dynamicDosePresets.map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    handleCustomDoseChange(val);
                  }}
                  className={`irg-pill-btn ${doseValue === val ? 'active' : ''}`}
                >
                  {val} {doseUnit}
                </button>
              ))}
            </div>

            <div className="irg-dose-stepper">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  const step = doseUnit === 'mg' ? 0.25 : 50;
                  handleCustomDoseChange(Math.max(0.05, +(doseValue - step).toFixed(2)));
                }}
                className="irg-step-btn"
                title="Decrease dose"
              >
                −
              </button>
              <div className="irg-dose-input-wrap">
                <input
                  id="irg-dose-input-stepper"
                  type="number"
                  inputMode="decimal"
                  autoComplete="off"
                  step={doseUnit === 'mg' ? '0.1' : '25'}
                  min="0.05"
                  value={doseValue}
                  onChange={(e) => handleCustomDoseChange(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="irg-dose-input font-mono"
                  aria-label="Target dose value"
                />
                <span className="irg-dose-unit-affix">{doseUnit}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  const step = doseUnit === 'mg' ? 0.25 : 50;
                  handleCustomDoseChange(+(doseValue + step).toFixed(2));
                }}
                className="irg-step-btn"
                title="Increase dose"
              >
                +
              </button>
            </div>
          </div>

        </div>

        {/* Right Column: Precision U-100 Syringe Visualizer */}
        <div className="irg-visualizer-panel">
          
          <div className="irg-result-highlight-card">
            <div className="irg-rh-header">
              <span className="irg-rh-title">{t.syringeDrawHeading || 'U-100 Syringe Visual Calibration'}</span>
              <span className="irg-rh-spec font-mono">U-100 (1 mL = 100 U)</span>
            </div>

            <div className="irg-rh-metrics">
              <div className="irg-metric-box">
                <span className="irg-mb-label">{t.unitsToDraw || 'Draw to Exact Mark'}</span>
                <span className="irg-mb-val font-mono text-sky-950">
                  {syringeUnits.toFixed(1)} <small className="text-sky-700">Units</small>
                </span>
              </div>
              <div className="irg-metric-box">
                <span className="irg-mb-label">{t.liquidVol || 'Liquid Volume'}</span>
                <span className="irg-mb-val font-mono text-sky-950">
                  {liquidVolumeMl.toFixed(2)} <small className="text-sky-700">mL</small>
                </span>
              </div>
              <div className="irg-metric-box">
                <span className="irg-mb-label">{t.dosesInVial || 'Total Doses in Vial'}</span>
                <span className="irg-mb-val font-mono text-emerald-800">
                  ~{totalDosesInVial} <small className="text-emerald-700">doses</small>
                </span>
                <span className="irg-mb-subtext">{lang === 'es' ? `a ${doseValue} ${doseUnit}/dosis` : `at ${doseValue} ${doseUnit}/dose`}</span>
              </div>
            </div>

            {/* Clinical Phase-by-Phase Vial Strategy & Ergonomics Alert */}
            {phaseVialAdvice?.matchedPhase && (isOverSyringe || safeVialMg < phaseVialAdvice.matchedPhase.recommendedVialMg || (doseMg >= 7.5 && safeVialMg <= 10)) ? (
              <div 
                className="irg-alert-clinical-phase"
                style={{
                  background: '#ffffff',
                  border: '1px solid #fde68a',
                  borderLeft: '4px solid #d97706',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  boxShadow: '0 2px 8px rgba(217, 119, 6, 0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ShieldAlert size={17} color="#d97706" />
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#92400e' }}>
                      {lang === 'es' ? 'Recomendación Clínica de Viales por Fase (USP <797>)' : 'Clinical Phase-Specific Vial Strategy (USP <797>)'}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 7px', borderRadius: '4px', background: '#fef3c7', color: '#b45309' }}>
                    {phaseVialAdvice.matchedPhase.name}
                  </span>
                </div>

                <div style={{ fontSize: '0.78rem', color: '#78350f', lineHeight: 1.45 }}>
                  {isOverSyringe ? (
                    lang === 'es'
                      ? `⚠️ El vial actual (${safeVialMg} mg) desborda la jeringa U-100 a ${liquidVolumeMl.toFixed(2)} mL (${syringeUnits.toFixed(0)} UI), forzando 2 pinchazos semanales, dolor dérmico y reflujo.`
                      : `⚠️ Current vial (${safeVialMg} mg) overflows U-100 syringe to ${liquidVolumeMl.toFixed(2)} mL (${syringeUnits.toFixed(0)} Units), forcing 2 separate weekly injections and leakage risk.`
                  ) : (
                    lang === 'es'
                      ? `ℹ️ Para esta fase de ${doseValue} ${doseUnit}, el vial actual de ${safeVialMg} mg rinde pocas dosis (~${totalDosesInVial}) o tiene volumen subóptimo.`
                      : `ℹ️ For this target dose of ${doseValue} ${doseUnit}, current ${safeVialMg} mg vial yields few doses (~${totalDosesInVial}).`
                  )}
                </div>

                {/* Recommended vs Avoid badges */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', padding: '0.5rem 0.65rem' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase' }}>
                      {lang === 'es' ? '✅ Vial Recomendado a Comprar' : '✅ Recommended Vial to Purchase'}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#14532d', marginTop: '2px' }}>
                      {phaseVialAdvice.matchedPhase.recommendedVial}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '3px' }}>
                      {phaseVialAdvice.matchedPhase.rationale}
                    </div>
                  </div>

                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '0.5rem 0.65rem' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase' }}>
                      {lang === 'es' ? '❌ Desaconsejado Comprar' : '❌ Avoid Purchasing'}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#7f1d1d', marginTop: '2px' }}>
                      {phaseVialAdvice.matchedPhase.avoidVials}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#b91c1c', marginTop: '3px' }}>
                      {phaseVialAdvice.matchedPhase.whyAvoid}
                    </div>
                  </div>
                </div>

                {/* 1-Click Action to Calibrate to 50 UI Sweet Spot */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '2px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontWeight: 700, color: '#0369a1' }}>
                      {lang === 'es' ? '💉 Sweet Spot Clínico:' : '💉 Clinical Sweet Spot:'}
                    </span>
                    <span>
                      {phaseVialAdvice.matchedPhase.resultUnits} {lang === 'es' ? 'UI' : 'Units'} (0.50 mL) · {lang === 'es' ? '1 solo pinchazo indoloro (31G)' : '1 single painless micro-injection (31G)'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('impact');
                        setVialMg(phaseVialAdvice.matchedPhase.recommendedVialMg);
                        setBacWaterMl(phaseVialAdvice.matchedPhase.recommendedBacMl);
                        notifier.info(
                          lang === 'es'
                            ? `Vial calibrado a ${phaseVialAdvice.matchedPhase.recommendedVialMg} mg — Inyección calibrada a ${phaseVialAdvice.matchedPhase.resultUnits} UI (0.50 mL)`
                            : `Vial calibrated to ${phaseVialAdvice.matchedPhase.recommendedVialMg} mg — Draw calibrated to ${phaseVialAdvice.matchedPhase.resultUnits} Units (0.50 mL)`
                        );
                      }}
                      style={{
                        background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '5px 12px',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <span>⚡</span>
                      <span>
                        {lang === 'es'
                          ? `Calibrar con Vial de ${phaseVialAdvice.matchedPhase.recommendedVialMg} mg (${phaseVialAdvice.matchedPhase.resultUnits} UI)`
                          : `Calibrate with ${phaseVialAdvice.matchedPhase.recommendedVialMg} mg Vial (${phaseVialAdvice.matchedPhase.resultUnits} Units)`}
                      </span>
                    </button>

                    {fullStrategy?.phases && (
                      <button
                        type="button"
                        onClick={() => setShowFullStrategyTable(!showFullStrategyTable)}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          color: '#334155',
                          borderRadius: '6px',
                          padding: '5px 10px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {showFullStrategyTable
                          ? (lang === 'es' ? 'Ocultar Guía' : 'Hide Guide')
                          : (lang === 'es' ? '📋 Ver Todas las Fases' : '📋 View All Phases')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : isOverSyringe ? (
              <div className="irg-alert irg-alert-warning" role="alert" style={{ background: '#fffbeb', borderColor: '#fde68a', color: '#92400e' }}>
                <AlertTriangle size={16} color="#d97706" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span>
                    {lang === 'es' 
                      ? `La dosis requiere ${liquidVolumeMl.toFixed(2)} mL (${syringeUnits.toFixed(0)} UI). Se recomienda dividir en 2 cargas de ${(syringeUnits / 2).toFixed(0)} UI, o reducir el volumen de agua BAC para mayor concentración.`
                      : `Target dose requires ${liquidVolumeMl.toFixed(2)} mL (${syringeUnits.toFixed(0)} Units). Divide into 2 draws of ${(syringeUnits / 2).toFixed(0)} Units each, or dilute with less BAC water.`}
                  </span>
                  {safeBacMl > 1.0 && (
                    <button
                      type="button"
                      onClick={() => setBacWaterMl(1.0)}
                      style={{
                        alignSelf: 'flex-start',
                        background: '#ffffff',
                        border: '1px solid #f59e0b',
                        color: '#b45309',
                        borderRadius: '6px',
                        padding: '2px 8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginTop: '2px'
                      }}
                    >
                      {lang === 'es' ? '⚡ Reconstituir con 1.0 mL BAC (más concentrado)' : '⚡ Reconstitute with 1.0 mL BAC (higher concentration)'}
                    </button>
                  )}
                </div>
              </div>
            ) : isUnderMeasured ? (
              <div className="irg-alert irg-alert-info" role="status">
                <Info size={16} />
                <span>{t.tipSmallVolume || 'ℹ Small draw volume (< 5 Units). Consider adding more BAC water for easier and more precise visual measurement.'}</span>
              </div>
            ) : fullStrategy?.phases ? (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2px' }}>
                <button
                  type="button"
                  onClick={() => setShowFullStrategyTable(!showFullStrategyTable)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#0284c7',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  {showFullStrategyTable
                    ? (lang === 'es' ? 'Ocultar Guía de Compra de Viales' : 'Hide Vial Purchase Guide')
                    : (lang === 'es' ? '💡 Guía de Compra de Viales por Fases' : '💡 Phase-by-Phase Vial Purchasing Guide')}
                </button>
              </div>
            ) : null}

            {/* Complete Phase-by-Phase Purchasing Guide Table */}
            {showFullStrategyTable && fullStrategy?.phases && (
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '0.85rem',
                marginTop: '0.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                fontSize: '0.75rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span style={{ fontWeight: 800, color: '#0f172a' }}>
                    {lang === 'es' ? `📋 Guía de Compra de Viales por Fase — ${fullStrategy.name}` : `📋 Phase-by-Phase Vial Purchasing Guide — ${fullStrategy.name}`}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{fullStrategy.indication}</span>
                </div>

                <DataTable
                  pagination={false}
                  enableAskAtlas={false}
                  columns={[
                    {
                      key: 'name',
                      label: lang === 'es' ? 'Fase del Tratamiento' : 'Phase',
                      render: (val, ph) => {
                        const isCurrent = Math.abs(ph.doseMg - doseMg) <= 0.05;
                        return (
                          <span style={{ fontWeight: isCurrent ? 800 : 600, color: isCurrent ? '#1e40af' : '#0f172a' }}>
                            {val}
                            {isCurrent && <span style={{ marginLeft: '4px', fontSize: '0.65rem', background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: '3px' }}>Activa</span>}
                          </span>
                        );
                      },
                    },
                    {
                      key: 'targetDose',
                      label: lang === 'es' ? 'Dosis' : 'Dose',
                      render: (val) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{val}</span>,
                    },
                    {
                      key: 'recommendedVial',
                      label: lang === 'es' ? '✅ Vial Recomendado a Comprar' : '✅ Buy Vial',
                      render: (val) => <span style={{ color: '#15803d', fontWeight: 700 }}>{val}</span>,
                    },
                    {
                      key: 'avoidVials',
                      label: lang === 'es' ? '❌ Desaconsejado' : '❌ Avoid',
                      render: (val) => <span style={{ color: '#b91c1c' }}>{val}</span>,
                    },
                    {
                      key: 'recommendedBacMl',
                      label: lang === 'es' ? 'Dilución & UI' : 'Dilution & UI',
                      render: (_, ph) => (
                        <span style={{ color: '#475569' }}>
                          {ph.recommendedBacMl} mL BAC → <strong>{ph.resultUnits} UI</strong> ({ph.volumeMl} mL)
                        </span>
                      ),
                    },
                    {
                      key: 'action',
                      label: lang === 'es' ? 'Acción' : 'Action',
                      align: 'right',
                      render: (_, ph) => {
                        const isCurrent = Math.abs(ph.doseMg - doseMg) <= 0.05;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              isCalibratingRef.current = 2;
                              setDoseValue(ph.doseMg);
                              setDoseUnit('mg');
                              if (ph.recommendedVialMg) setVialMg(ph.recommendedVialMg);
                              if (ph.recommendedBacMl) setBacWaterMl(ph.recommendedBacMl);
                              if (ph.phaseId) {
                                setSelectedPhaseId(ph.phaseId);
                                updateUrlParams(ph.phaseId, ph.doseMg, 'mg');
                              }
                              notifier.info(`Fase seleccionada: ${ph.name} — Vial ${ph.recommendedVialMg || 10} mg`);
                            }}
                            style={{
                              background: isCurrent ? '#0284c7' : '#e2e8f0',
                              color: isCurrent ? '#ffffff' : '#334155',
                              border: 'none',
                              borderRadius: '4px',
                              padding: '2px 8px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {isCurrent ? (lang === 'es' ? 'Calibrado' : 'Active') : (lang === 'es' ? 'Seleccionar' : 'Select')}
                          </button>
                        );
                      },
                    },
                  ]}
                  data={fullStrategy.phases.map((ph, pIdx) => ({ id: ph.phaseId || String(pIdx), ...ph }))}
                />
              </div>
            )}
            {/* Clinical Reconstitution Specifications & Hardware Card (Compact, Zero Text Duplication) */}
            <div className="irg-reconstitution-specs-card">
              <div className="irg-specs-header">
                <div className="irg-specs-title">
                  <Droplets size={15} color="#0284c7" />
                  <span>{lang === 'es' ? 'Especificaciones Asépticas & Hardware' : 'Aseptic Hardware & Storage Specifications'}</span>
                </div>
                <span className="irg-specs-badge">USP &lt;797&gt; Compounding</span>
              </div>

              <div className="irg-specs-grid">
                <div className="irg-spec-item">
                  <div className="irg-spec-label">{lang === 'es' ? 'Diluyente Estéril' : 'Sterile Diluent'}</div>
                  <div className="irg-spec-content">
                    <div className="irg-spec-val">
                      {lang === 'es' ? `${safeBacMl.toFixed(1)} mL Agua Bacteriostática (0.9% BA)` : `${safeBacMl.toFixed(1)} mL Bacteriostatic Water (0.9% BA)`}
                    </div>
                    <div className="irg-spec-desc font-mono">
                      {concentrationMgMl.toFixed(2)} mg/mL ({Math.round(concentrationMcgMl).toLocaleString()} mcg/mL)
                    </div>
                  </div>
                </div>

                <div className="irg-spec-item">
                  <div className="irg-spec-label">{lang === 'es' ? 'Aguja de Reconstitución' : 'Reconstitution Needle'}</div>
                  <div className="irg-spec-content">
                    <div className="irg-spec-val">21G – 23G × 1.5" (38 mm)</div>
                    <div className="irg-spec-desc">
                      {lang === 'es' ? 'Previene daño al tapón y alivia el vacío' : 'Prevents stopper coring & normalizes vacuum'}
                    </div>
                  </div>
                </div>

                <div className="irg-spec-item">
                  <div className="irg-spec-label">{lang === 'es' ? 'Aguja de Inyección' : 'Administration Needle'}</div>
                  <div className="irg-spec-content">
                    <div className="irg-spec-val">31G × 5/16" (8 mm) Ultra-Fine</div>
                    <div className="irg-spec-desc">
                      {lang === 'es' ? 'Inyección subcutánea indolora' : 'Virtually painless subcutaneous draw'}
                    </div>
                  </div>
                </div>

                <div className="irg-spec-item">
                  <div className="irg-spec-label">{lang === 'es' ? 'Caducidad & Conservación' : 'BUD & Cold-Chain Storage'}</div>
                  <div className="irg-spec-content">
                    <div className="irg-spec-val font-mono">❄️ 2°C – 8°C · 28 {lang === 'es' ? 'Días' : 'Days'}</div>
                    <div className="irg-spec-desc">
                      {lang === 'es' ? 'Refrigerar en vertical. No congelar ni agitar' : 'Keep refrigerated upright. Do not freeze or shake'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* ── Realistic Interactive U-100 Syringe Graphic (Dedicated Full-Width Line) ── */}
        <div 
          id="irg-syringe-section"
          className="irg-syringe-stage-row" 
          style={{ gridColumn: '1 / -1', width: '100%', scrollMarginTop: '100px' }}
          aria-label={`Insulin syringe displaying ${syringeUnits.toFixed(1)} units`}
        >
          <div className="irg-syringe-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#003666',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Syringe size={17} />
              </span>
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Precision U-100 Syringe Visual Calibration
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  Full-scale visual calibration for standard U-100 insulin syringes (100 Units = 1.0 mL)
                </div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: '#f0f9ff',
              border: '1.5px solid #bae6fd',
              borderRadius: '8px',
              padding: '6px 14px'
            }}>
              <span style={{ fontSize: '0.76rem', color: '#0369a1', fontWeight: 600 }}>
                Target Dose: <strong>{doseValue} {doseUnit}</strong> →
              </span>
              <span style={{
                fontSize: '1.15rem',
                fontWeight: 900,
                color: isOverSyringe ? '#d97706' : '#003666',
                fontFamily: 'monospace'
              }}>
                {Number.isInteger(Math.round(syringeUnits * 10) / 10) ? Math.round(syringeUnits) : syringeUnits.toFixed(1)} <small style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7' }}>Units</small>
              </span>
              <span style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
                ({liquidVolumeMl.toFixed(2)} mL)
              </span>
            </div>
          </div>
          
          <div className="irg-syringe-container">
            {/* Needle tip */}
            <div className="irg-syringe-needle">
              <div className="irg-needle-steel" />
              <div className="irg-needle-hub" />
            </div>

            {/* Syringe Glass Barrel */}
            <div className="irg-syringe-barrel">
              
              {/* Fluid column */}
              <div 
                className={`irg-syringe-liquid ${isOverSyringe ? 'overfill' : ''}`}
                style={{ width: `${fillPct}%` }}
              >
                <div className="irg-liquid-meniscus" />
                <div className="irg-liquid-gloss" />
              </div>

              {/* Rubber Plunger Stopper that slides dynamically */}
              <div 
                className="irg-syringe-stopper"
                style={{ left: `${fillPct}%` }}
              >
                <div className="irg-stopper-rubber" />
                <div className="irg-stopper-shaft" />
              </div>

              {/* Laser Graduations (0 to 100 U with major, medium and minor ticks) */}
              <div className="irg-syringe-ticks" aria-hidden="true">
                {Array.from({ length: 51 }, (_, i) => i * 2).map(tick => {
                  const isMajor = tick % 10 === 0;
                  const isMid = tick % 5 === 0 && !isMajor;
                  return (
                    <div 
                      key={tick} 
                      className={`irg-tick-mark ${isMajor ? 'major' : isMid ? 'medium' : 'minor'}`}
                      style={{ left: `${tick}%` }}
                    >
                      <div className="irg-tick-line" />
                      {isMajor && <span className="irg-tick-num font-mono">{tick}</span>}
                    </div>
                  );
                })}
              </div>

              {/* Sweet Spot 50 UI / 0.5 mL Golden Standard Guideline (shown when near 50 UI or using 50-UI strategy) */}
              {(Math.abs(syringeUnits - 50) <= 5 || Boolean(fullStrategy?.phases?.length)) && (
                <div 
                  className="irg-sweet-spot-guide"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    bottom: 0,
                    width: '2px',
                    background: 'repeating-linear-gradient(to bottom, #0284c7, #0284c7 4px, transparent 4px, transparent 8px)',
                    zIndex: 4,
                    pointerEvents: 'none'
                  }}
                >
                  <div style={{
                    position: 'absolute',
                    top: '-22px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#e0f2fe',
                    border: '1px solid #7dd3fc',
                    color: '#0369a1',
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    padding: '1px 6px',
                    borderRadius: '4px',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px'
                  }}>
                    🎯 50 UI Sweet Spot (0.5 mL)
                  </div>
                </div>
              )}

              {/* Active Alignment Callout Arrow with dynamic safe clamping */}
              {syringeUnits > 0 && (
                <div 
                  className="irg-syringe-pointer"
                  style={{ 
                    left: `${fillPct}%`,
                    transform: fillPct > 80 ? 'translateX(-95%)' : fillPct < 15 ? 'translateX(-5%)' : 'translateX(-50%)'
                  }}
                >
                  <div className="irg-pointer-pill font-mono">
                    {isOverSyringe ? (
                      <span>▲ 100 U max ({liquidVolumeMl.toFixed(2)} mL total)</span>
                    ) : (
                      <span>
                        ▲ {Number.isInteger(Math.round(syringeUnits * 10) / 10) ? Math.round(syringeUnits) : syringeUnits.toFixed(1)} U ({liquidVolumeMl.toFixed(2)} mL)
                        {Math.abs(syringeUnits - 50) <= 2 && ' 🎯 Optimal'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Syringe Finger Flange & Plunger Thumb Cap */}
            <div className="irg-syringe-flange">
              <div className="irg-flange-lip" />
            </div>
          </div>

          <div className="irg-syringe-caption" style={{ marginTop: '1.25rem', width: '100%', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={14} color="#0284c7" />
              <span>{t.syringeModelSpec || 'U-100 Insulin Syringe (1.0 mL = 100 Units · 1 Unit = 0.01 mL)'}</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 600 }}>
              🎯 Active Draw: {Number.isInteger(Math.round(syringeUnits * 10) / 10) ? Math.round(syringeUnits) : syringeUnits.toFixed(1)} UI ({liquidVolumeMl.toFixed(2)} mL) · {concentrationMgMl.toFixed(2)} mg/mL ({Math.round(concentrationMcgMl).toLocaleString()} mcg/mL)
            </div>
          </div>
        </div>

        {/* 📊 Clinical Administration & Vial Yield Matrix (Full-Width Span) */}
        <div 
          className="irg-admin-yield-console" 
          style={{
            gridColumn: '1 / -1',
            width: '100%',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '14px 18px',
            marginTop: '0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
            borderBottom: '1px solid #f1f5f9',
            paddingBottom: '8px'
          }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FlaskConical size={14} color="#0284c7" />
              Clinical Administration &amp; Posology Profile
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#0d9488', background: '#f0fdfa', border: '1px solid #ccfbf1', padding: '2px 8px', borderRadius: '4px' }}>
                {safeVialMg} mg / {safeBacMl.toFixed(1)} mL ({concentrationMgMl.toFixed(2)} mg/mL)
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setShowVialLabelModal(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  color: '#003666',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                title="Generate printable USP <797> compliant multi-dose vial expiration sticker"
              >
                🏷️ Print Vial Label
              </button>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1px',
            background: '#e2e8f0',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            overflow: 'hidden'
          }}>
            {/* Slot 1: Draw Per Injection */}
            <div style={{ background: '#ffffff', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Draw Per Injection
              </span>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#003666', fontFamily: 'monospace' }}>
                {doseValue} {doseUnit}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600 }}>
                {Number.isInteger(Math.round(syringeUnits * 10) / 10) ? Math.round(syringeUnits) : syringeUnits.toFixed(1)} Units · {liquidVolumeMl.toFixed(2)} mL
              </span>
            </div>

            {/* Slot 2: Frequency & Target Window */}
            <div style={{ background: '#ffffff', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Frequency &amp; Cadence
              </span>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
                {doseFrequency || 'Weekly (q7d)'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                {administrationTiming || 'Morning / Fasted'}
              </span>
            </div>

            {/* Slot 3: Doses Per Single Vial */}
            <div style={{ background: '#ffffff', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Vial Yield (Doses)
              </span>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0d9488', fontFamily: 'monospace' }}>
                {safeDosesPerVial} {safeDosesPerVial === 1 ? 'dose' : 'doses'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                Per single {safeVialMg} mg vial
              </span>
            </div>

            {/* Slot 4: Duration / Supply Period */}
            <div style={{ background: '#ffffff', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '0.67rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Vial Longevity
              </span>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0369a1', fontFamily: 'monospace' }}>
                {safeDaysDuration} {safeDaysDuration === 1 ? 'day' : 'days'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                {safeWeeksDuration} week supply
              </span>
            </div>
          </div>
        </div>

        {/* ── Protocol Cycle Vial Procurement & Sizing Matrix (Full-Width Span) ── */}
        <div style={{ gridColumn: '1 / -1', width: '100%' }}>
          <ProtocolCycleVialProcurementMatrix
            strategy={fullStrategy}
            product={product}
            currentDoseMg={doseMg}
            currentVialMg={safeVialMg}
            currentBacMl={safeBacMl}
            clinicalPhases={clinicalPhases}
            availableVialOptions={productVialOptions}
            isDaily={_isDaily}
            onCalibratePhase={(ph) => {
              triggerHaptic('selection');
              const targetVial = ph.recommendedVialMg || safeVialMg;
              const targetBac = ph.recommendedBacMl || safeBacMl;
              // Always set to 2 to guard both potential re-renders (vialMg + bacWaterMl useEffect fires)
              isCalibratingRef.current = 2;
              setVialMg(targetVial);
              setBacWaterMl(targetBac);
              if (typeof onStrengthChange === 'function') {
                onStrengthChange(`${targetVial} mg`);
              }
              if (ph.doseUnit === 'mcg' && ph.doseRaw) {
                setDoseUnit('mcg');
                setDoseValue(ph.doseRaw);
              } else {
                setDoseUnit('mg');
                setDoseValue(ph.doseMg);
              }
              if (ph.phaseId) {
                setSelectedPhaseId(ph.phaseId);
                updateUrlParams(ph.phaseId, ph.doseUnit === 'mcg' && ph.doseRaw ? ph.doseRaw : ph.doseMg, ph.doseUnit || 'mg');
              }
              notifier.info(
                lang === 'es'
                  ? `⚡ Calibrado a ${ph.name}: ${ph.targetDose || `${ph.doseMg} mg`} en vial de ${targetVial} mg (${ph.resultUnits || 50} UI)`
                  : `⚡ Calibrated to ${ph.name}: ${ph.targetDose || `${ph.doseMg} mg`} · ${targetVial} mg vial (${ph.resultUnits || 50} UI)`
              );
              const syringeEl = document.getElementById('irg-syringe-section');
              if (syringeEl) {
                syringeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }
            }}
            lang="en"
          />
        </div>

      </div>

      {/* ── Collapsible Step-by-Step Aseptic Handling Protocol (Progressive Disclosure · Rule #26) ── */}
      <details
        style={{
          marginTop: '12px',
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        <summary
          style={{
            padding: '12px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontWeight: 700,
            fontSize: '0.84rem',
            color: '#1a73e8',
            background: '#f8fafc',
            listStyle: 'none',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={15} color="#1a73e8" />
            <span>
              {lang === 'es'
                ? 'Ver Guía Paso a Paso de Reconstitución Aséptica y Administración (4 Pasos)'
                : 'View Step-by-Step Aseptic Reconstitution & Administration Guide (4 Steps)'}
            </span>
          </span>
          <ChevronDown size={16} color="#5f6368" />
        </summary>
        <div style={{ padding: '8px 12px 14px', borderTop: '1px solid #e2e8f0' }}>
          <ClinicalHandlingProtocolStepper
            product={product}
            activeFormatId={activeFormatId}
            lang={lang}
            dynamicSolventText={dynamicSolventText}
          />
        </div>
      </details>

      {/* ── Prescriber Directive & Clinical Governance Notice (Pharma English) ── */}
      <div className="irg-prescriber-notice">
        <div className="irg-pn-header">
          <ShieldAlert size={16} color="#003666" />
          <span className="irg-pn-title">Clinical Pharmacopeial Directive &amp; Prescriber Responsibility Notice</span>
        </div>
        <p className="irg-pn-body">
          All reconstitution volumes, diluent ratios, nominal concentration values, and volumetric syringe calibrations displayed within this simulator represent theoretical compounding and laboratory reference models based on pharmacopeial standards. They are provided solely for clinical calculation and orientation purposes.
        </p>
        <p className="irg-pn-highlight">
          <strong>Mandatory Prescriber Directive:</strong> The licensed attending physician holds sole medical and legal responsibility for determining, calibrating, and prescribing the final therapeutic dosage, titration cadence, reconstitution diluent volume, and volumetric administration tailored to individual patient clinical requirements and biomarker profiles. This module does not constitute automated prescribing instructions or direct patient self-administration guidance.
        </p>
      </div>

      {/* ── USP <797> Reconstituted Vial Label Modal ── */}
      <VialReconstitutionLabelModal
        isOpen={showVialLabelModal}
        onClose={() => setShowVialLabelModal(false)}
        product={product}
        vialMg={safeVialMg}
        bacWaterMl={safeBacMl}
        doseValue={doseValue}
        doseUnit={doseUnit}
        syringeUnits={syringeUnits}
        liquidVolumeMl={liquidVolumeMl}
        concentrationMgMl={concentrationMgMl}
      />
    </div>
  );
}
