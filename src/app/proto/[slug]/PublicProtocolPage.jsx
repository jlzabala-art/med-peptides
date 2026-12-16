"use client";

import React, { useState, useEffect, useTransition, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import ClinicalGanttTimeline from '../../../components/protocol/ClinicalGanttTimeline';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useHidePricing } from '@/context/PricingVisibilityContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { resolveProtocolClinicalEvidence } from '@/constants/protocolClinicalEvidence';
import PublicClinicalJsonLd from '@/components/shared/PublicClinicalJsonLd';
import { 
  generateDynamicReconData, 
  generateDynamicSupplySummary, 
  generateDynamicWeeklySchedule,
  matchClinicalBenchmark
} from '../../../utils/clinicalDosingEngine';
import { 
  SUPPORTED_LANGUAGES, 
  getProtocolTranslations, 
  GOAL_TRANSLATIONS 
} from '../../../utils/protocolTranslations';
import '../../../components/product/PublicDatasheetView.css';
import { 
  FileText, ShieldCheck, Sparkles, FlaskConical, 
  Activity, CheckCircle2, AlertTriangle, Droplets, 
  Thermometer, Copy, Check, Clock,
  ExternalLink, Layers, ArrowRight, Package, Syringe,
  Calendar, CalendarDays, Zap, Box, RotateCcw, Info, QrCode, BarChart3,
  Moon, ShieldAlert, Calculator, Printer, ShoppingBag
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { Mail, Lock } from 'lucide-react';
import PublicInstitutionalInquiryDrawer from '@/components/shared/PublicInstitutionalInquiryDrawer';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import PublicPageShell from '@/components/shared/public/PublicPageShell';
import PublicPageHero from '@/components/shared/public/PublicPageHero';
import PublicSectionCard from '@/components/shared/public/PublicSectionCard';
import PublicKpiGrid from '@/components/shared/public/PublicKpiGrid';
import PublicSegmentedControl from '@/components/shared/public/PublicSegmentedControl';
import ProtocolClinicalOutcomesCard from '@/components/protocol/ProtocolClinicalOutcomesCard';
import ProtocolPersonalizationEngine from '@/components/protocol/ProtocolPersonalizationEngine';
import ProtocolClinicalCompanionCard from '@/components/protocol/ProtocolClinicalCompanionCard';
import ProtocolAnatomicalTargetingCard from '@/components/protocol/ProtocolAnatomicalTargetingCard';
import ProtocolIncretinSafetyCard from '@/components/protocol/ProtocolIncretinSafetyCard';
import ProtocolSomatotropicAxisCard from '@/components/protocol/ProtocolSomatotropicAxisCard';
import ProtocolImmuneModulationCard from '@/components/protocol/ProtocolImmuneModulationCard';
import LongevityEpigeneticCalculator from '@/components/protocol/LongevityEpigeneticCalculator';
import ImmuneResilienceCalculator from '@/components/protocol/ImmuneResilienceCalculator';
import RecoveryLoadCalculator from '@/components/protocol/RecoveryLoadCalculator';
import ProtocolDetailSidebar from '@/components/protocol/ProtocolDetailSidebar';
import { PUBLIC_APP_VERSION, getPublicVersionInfo } from '../../../config/publicVersionConfig';
import { generateProtocolGuidePdf } from '../../../services/protocolGuideExportService';

// ── Extracted Modular Subcomponents & Diagnostic Helpers ──
import { 
  extractBiomarkerCalibrationFromUrl, 
  computeCalibrationDisplay 
} from '../../../utils/biomarkerCalibrationHelper';
import BiomarkerCalibrationBanner from '@/components/protocol/BiomarkerCalibrationBanner';
import PhysicianCalibrationBanner from '@/components/protocol/PhysicianCalibrationBanner';
import ProtocolCompoundsSection from '@/components/protocol/ProtocolCompoundsSection';
import ProtocolReconstitutionConsole from '@/components/protocol/ProtocolReconstitutionConsole';
import ProtocolPosologyConsole from '@/components/protocol/ProtocolPosologyConsole';
import ProtocolSupplyLogisticsCard from '@/components/protocol/ProtocolSupplyLogisticsCard';
import ProtocolWeeklyRoadmapCard from '@/components/protocol/ProtocolWeeklyRoadmapCard';
import ProtocolBiomarkersSafetyCard from '@/components/protocol/ProtocolBiomarkersSafetyCard';
import ProtocolSafetyExclusionsCard from '@/components/protocol/ProtocolSafetyExclusionsCard';
import ProtocolQrModal from '@/components/protocol/ProtocolQrModal';
import ProtocolCosmeticsAdjunctsCard from '@/components/protocol/ProtocolCosmeticsAdjunctsCard';
import ColwayProtocolStreamlinedView from '@/components/protocol/ColwayProtocolStreamlinedView';
import ProductSectionFooterNav from '@/components/product/ProductSectionFooterNav';

export default function PublicProtocolPage({ protocol, slug, baseUrl, similarProtocols = [] }) {
  const workspace = usePublicWorkspace?.() || null;
  const hidePricing = useHidePricing();
  const evidenceProfile = useMemo(() => resolveProtocolClinicalEvidence(protocol), [protocol]);
  const [lang, setLang] = useState(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlLang = urlParams.get('lang');
      if (urlLang && SUPPORTED_LANGUAGES.some(l => l.code === urlLang)) return urlLang;
    }
    return 'en';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handleGlobalLang = (e) => {
        if (e.detail && SUPPORTED_LANGUAGES.some(l => l.code === e.detail)) {
          setLang(e.detail);
        }
      };
      window.addEventListener('atlas_lang_change', handleGlobalLang);
      return () => window.removeEventListener('atlas_lang_change', handleGlobalLang);
    }
  }, []);

  const [copied, setCopied] = useState(false);
  const [copiedBlueprint, setCopiedBlueprint] = useState(false);
  const [isInquiryDrawerOpen, setIsInquiryDrawerOpen] = useState(false);
  const [activeReconTab, setActiveReconTab] = useState(0);
  const [activeRoadmapPhase, setActiveRoadmapPhase] = useState(0);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const [dynamicTranslations, setDynamicTranslations] = useState({});
  const requestedLangs = useRef(new Set());
  const [, startTransition] = useTransition();

  // ── Active section state (Single-section display rule) ──
  const [activeSection, setActiveSection] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const hash = window.location.hash.replace('#', '').trim();
      if (hash) return hash;
    }
    return '';
  });

  // ── Biomarker Calibration State (Precision Diagnostic Integration) ──
  const [biomarkerCalibration, setBiomarkerCalibration] = useState(() => {
    return extractBiomarkerCalibrationFromUrl(slug, protocol?.category);
  });

  // ── Anatomical & Musculoskeletal Kinetic Calibration State ──
  const [anatomicalCalibration, setAnatomicalCalibration] = useState(null);

  // ── Physician Clinical Calibration State (Doctor Dosage Titration) ──
  const [physicianCalibration, setPhysicianCalibration] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const docName = params.get('doctor_name');
    const calApi = params.get('calibrated_api');
    if (docName || calApi) {
      return {
        doctorName: docName || 'Treating Physician',
        doctorSlug: params.get('calibrated_by') || '',
        calibratedApi: calApi || 'Active Peptide Formulation',
        calibratedDose: params.get('calibrated_dose') || 'Personalized',
        standardDose: params.get('standard_dose') || 'Standard literature benchmark',
        patientName: params.get('patient') || '',
        rxCode: params.get('rx') || '',
        status: params.get('status') || 'physician_calibrated'
      };
    }
    return null;
  });

  const handleClearPhysicianCalibration = () => {
    setPhysicianCalibration(null);
    if (typeof window !== 'undefined' && window.history) {
      const url = new URL(window.location.href);
      ['calibrated_by', 'doctor_name', 'calibrated_api', 'calibrated_dose', 'standard_dose', 'patient', 'rx', 'status'].forEach((k) => url.searchParams.delete(k));
      window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
    }
    toast.success(lang === 'es' ? 'Restablecido a la vista estándar de farmacopea' : 'Reset to standard pharmacopeia protocol view');
  };

  const handleClearCalibration = () => {
    setBiomarkerCalibration(null);
    if (typeof window !== 'undefined' && window.history) {
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
    toast.success(lang === 'es' ? 'Vista restablecida al protocolo general' : 'Reset to general protocol view');
  };

  const calibrationDisplay = useMemo(() => {
    return computeCalibrationDisplay(biomarkerCalibration, lang);
  }, [biomarkerCalibration, lang]);

  const publicUrl = `${baseUrl}/proto/${slug}`;
  const t = getProtocolTranslations(lang);

  const protocolCode = protocol?.protocol_id || protocol?.shortCode || protocol?.id || (typeof slug === 'string' ? slug.substring(0, 12).toUpperCase() : 'WMT-001');
  const baseName = protocol?.name || protocol?.title || 'Clinical Protocol Blueprint';
  const category = protocol?.category || protocol?.goal || protocol?.therapeutic_category || 'Regenerative Recovery';
  const rawDuration = protocol?.durationWeeks ? `${protocol.durationWeeks} ${t.weeksLabel || 'Weeks'}` : (protocol?.duration || `12 ${t.weeksLabel || 'Weeks'}`);
  const baseDescription = protocol?.description || protocol?.summary || protocol?.overview_summary || protocol?.clinicalRationale || '';

  const items = useMemo(() => {
    if (Array.isArray(protocol?.items) && protocol.items.length > 0) return protocol.items;
    if (Array.isArray(protocol?.bom) && protocol.bom.length > 0) return protocol.bom;
    if (Array.isArray(protocol?.products) && protocol.products.length > 0) return protocol.products;
    if (Array.isArray(protocol?.peptides) && protocol.peptides.length > 0) return protocol.peptides;
    if (Array.isArray(protocol?.compounds) && protocol.compounds.length > 0) return protocol.compounds;

    // Dynamically derive distinct compounds from phases
    if (Array.isArray(protocol?.phases) && protocol.phases.length > 0) {
      const distinct = new Map();
      protocol.phases.forEach((ph, pIdx) => {
        const rawDrugs = [...(ph.compounds || []), ...(ph.items || []), ...(ph.drugs_used || [])];
        rawDrugs.forEach(d => {
          const rawSlug = d.product_slug || d.slug || (d.productId ? String(d.productId).toLowerCase().replace(/-vial.*$/, '') : null);
          const rawName = d.name || d.product_name || d.product_slug || d.productId || '';
          if (!rawName && !rawSlug) return;
          const bm = matchClinicalBenchmark(rawName || rawSlug);
          const cleanName = bm?.canonicalName || rawName;
          const key = (rawSlug || cleanName).toLowerCase().replace(/[^a-z0-9]/g, '');
          if (key && !distinct.has(key)) {
            distinct.set(key, {
              ...d,
              id: key,
              name: cleanName,
              slug: rawSlug || key,
              format: d.format || (lang === 'es' ? 'Vial Liofilizado Estéril (Polvo)' : 'Lyophilized Sterile API'),
              route: d.route || 'Subcutaneous (SubQ)',
              dosage: d.selected_strength || (bm ? `${bm.defaultVialMg} mg Vial` : null),
              timing: d.dosing_frequency && !d.weekly_dose?.includes('Consult protocol')
                ? `${d.dosing_frequency.replace('_', ' ')} • ${d.weekly_dose}`
                : (bm?.cadence || (lang === 'es' ? 'Titulación por fases' : 'Phased titration')),
              phaseCoverage: `Phase ${pIdx + 1}`
            });
          }
        });
      });
      if (distinct.size > 0) return Array.from(distinct.values());
    }
    return [];
  }, [protocol, lang]);
  const phases = protocol?.phases || [];

  // Check if protocol includes injectable/lyophilized vials or is purely non-injectable (oral/topical/cosmetic)
  const hasVials = useMemo(() => {
    const protoDelivery = String(protocol?.delivery_mode || protocol?.route || protocol?.format || '').toLowerCase();
    if (protoDelivery.includes('topical') || protoDelivery.includes('oral') || protoDelivery.includes('cosmetic') || protoDelivery.includes('supplement')) {
      const hasInjectable = items.some(it => {
        const r = String(it.route || '').toLowerCase();
        const f = String(it.format || it.presentation || it.dosageForm || '').toLowerCase();
        return r.includes('subcutaneous') || r.includes('subq') || r.includes('injection') || r.includes('intramuscular') || f.includes('vial') || f.includes('lyophilized');
      });
      if (!hasInjectable) return false;
    }

    if (!items || items.length === 0) return true;
    const allNonVial = items.every(it => {
      const r = String(it.route || '').toLowerCase();
      const f = String(it.format || it.presentation || it.dosageForm || '').toLowerCase();
      const name = String(it.name || it.product_name || it.id || '').toLowerCase();
      const isOralOrTopicalRoute = r.includes('topical') || r.includes('oral') || r.includes('cutánea') || r.includes('enteral') || r.includes('dermal');
      const isNonVialFormat = f.includes('tube') || f.includes('bottle') || f.includes('capsule') || f.includes('caps') || f.includes('cream') || f.includes('serum') || f.includes('shampoo') || f.includes('peeling') || f.includes('gel');
      const isColwayOrNutri = it.is_supplement || it.is_topical || it.isCosmetic || name.includes('colvita') || name.includes('colway') || name.includes('vege') || name.includes('diamond');
      return (isOralOrTopicalRoute || isNonVialFormat || isColwayOrNutri) && !r.includes('subcutaneous') && !r.includes('subq') && !r.includes('injection') && !f.includes('vial') && !f.includes('lyophilized');
    });

    return !allNonVial;
  }, [protocol, items]);

  // Strict check if protocol is Colway or purely cosmeceutical/nutricosmetic
  const isColwayProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || protocol?.name || '').toLowerCase();
    const pClass = String(protocol?.clinical_metadata?.protocol_class || '').toLowerCase();
    return s.includes('colway') || title.includes('colway') || pClass.includes('cosmeceutical');
  }, [slug, protocol]);

  // Check if protocol is Colway or purely cosmeceutical/nutricosmetic
  const isColwayOrCosmetic = useMemo(() => {
    return isColwayProtocol || !hasVials;
  }, [isColwayProtocol, hasVials]);

  const hasOral = useMemo(() => {
    return (items || []).some(it => {
      const r = String(it.route || '').toLowerCase();
      const f = String(it.format || it.presentation || it.dosageForm || '').toLowerCase();
      const name = String(it.name || it.product_name || it.id || '').toLowerCase();
      return r.includes('oral') || r.includes('enteral') || f.includes('caps') || f.includes('tablet') || name.includes('colvita');
    });
  }, [items]);

  const hasTopical = useMemo(() => {
    return (items || []).some(it => {
      const r = String(it.route || '').toLowerCase();
      const f = String(it.format || it.presentation || it.dosageForm || '').toLowerCase();
      const name = String(it.name || it.product_name || it.id || '').toLowerCase();
      return r.includes('topical') || r.includes('dermal') || r.includes('cutánea') || f.includes('cream') || f.includes('serum') || f.includes('gel') || f.includes('peeling') || f.includes('shampoo') || f.includes('mask') || (!hasVials && !name.includes('colvita'));
    });
  }, [items, hasVials]);

  // ── Version & Update Date System (Homogeneous GCP Standard) ──
  const versionInfo = useMemo(() => {
    const rawUpdated = protocol?.updatedAt || protocol?._updatedAt;
    let d = new Date();
    if (rawUpdated) {
      if (typeof rawUpdated.toDate === 'function') d = rawUpdated.toDate();
      else {
        const parsed = new Date(rawUpdated);
        if (!isNaN(parsed.getTime())) d = parsed;
      }
    }
    const updatedAtDate = d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    return getPublicVersionInfo(protocol?.version, updatedAtDate, lang);
  }, [protocol, lang]);

  // On-demand AI translation for protocol when non-English is selected
  useEffect(() => {
    if (lang === 'en' || !protocol?.id) return;
    if (requestedLangs.current.has(lang)) return;

    const rawDesc = protocol?.description || protocol?.summary || protocol?.clinicalRationale || '';
    if (!rawDesc) return;

    requestedLangs.current.add(lang);

    fetch('/api/ai-translate-clinical', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetId: protocol.id,
        targetType: 'protocol',
        targetLang: lang,
        fields: {
          description: rawDesc,
          name: protocol.name || protocol.title || '',
        },
      }),
    })
      .then(res => res.json())
      .then(data => {
        if (data?.ok && data?.translations) {
          setDynamicTranslations(prev => ({
            ...prev,
            [lang]: data.translations,
          }));
        }
      })
      .catch(() => {});
  }, [lang, protocol?.id, protocol?.description, protocol?.summary, protocol?.clinicalRationale, protocol?.name, protocol?.title]);

  const handleLangChange = (nextLang) => {
    startTransition(() => setLang(nextLang));
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('atlas_portal_lang', nextLang);
        localStorage.setItem('atlas_catalog_lang', nextLang);
        window.dispatchEvent(new CustomEvent('atlas_lang_change', { detail: nextLang }));
      } catch {
        // ignore storage errors
      }
      const url = new URL(window.location.href);
      url.searchParams.set('lang', nextLang);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      triggerHaptic('light');
      toast.success(t.copySuccessToast);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Could not copy link');
    }
  };

  // Biomarkers extraction or clinical fallbacks
  const biomarkers = useMemo(() => {
    if (Array.isArray(protocol?.biomarkers) && protocol.biomarkers.length > 0) {
      return protocol.biomarkers;
    }
    if (Array.isArray(protocol?.monitoring) && protocol.monitoring.length > 0) {
      return protocol.monitoring.map((m, idx) => ({
        phase: lang === 'es' ? `Control Dérmico (Semana ${m.week || (idx + 1) * 4})` : `Dermal Evaluation (Week ${m.week || (idx + 1) * 4})`,
        tests: Array.isArray(m.labs) ? m.labs.join(', ') : (m.labs || (lang === 'es' ? 'Análisis Dérmico Visia, Ecografía Cutánea' : 'Visia Skin Analysis, Dermal Ultrasound')),
        notes: m.note || (lang === 'es' ? 'Evaluación de espesor epidérmico y elasticidad cutánea.' : 'Evaluation of epidermal thickness and dermal elasticity.')
      }));
    }
    if (isColwayOrCosmetic) {
      return [
        {
          phase: lang === 'es' ? 'Evaluación Cutánea Basal' : 'Baseline Dermal Assessment',
          tests: lang === 'es' ? 'Fotodocumentación Estándar, Análisis Visia, Nivel de Hidratación Cutánea' : 'Standardized Photodocumentation, Visia Analysis, Corneometry Hydration',
          notes: lang === 'es' ? 'Establecer línea base de profundidad de arrugas y barrera epidérmica.' : 'Establish baseline wrinkle depth and epidermal barrier integrity.'
        },
        {
          phase: lang === 'es' ? 'Control de Neocolagénesis (Semana 6)' : 'Neocollagenesis Review (Week 6)',
          tests: lang === 'es' ? 'Biometría Dérmica, Elasticidad Cutánea (Cutometría)' : 'Dermal Biometrics, Cutometry Skin Elasticity',
          notes: lang === 'es' ? 'Verificar incremento en firmeza dérmica y tolerancia cutánea.' : 'Assess dermal firmness increase and cutaneous tolerance.'
        }
      ];
    }
    return [
      {
        phase: lang === 'es' ? 'Evaluación Basal Inicial' : 'Baseline Pre-Screening',
        tests: lang === 'es' 
          ? 'Panel Metabólico Completo (CMP), Insulina Basal, Perfil Lipídico, hs-CRP, Frecuencia Cardíaca en Reposo'
          : 'Comprehensive Metabolic Panel (CMP), Fasting Insulin, Lipid Profile, hs-CRP, Resting Heart Rate',
        notes: lang === 'es'
          ? 'Realizar previo a la Fase 1 para establecer línea de base metabólica y verificar tolerancia cardíaca.'
          : 'Conduct prior to Phase 1 induction to establish metabolic baseline and ensure cardiac tolerance.'
      },
      {
        phase: lang === 'es' ? 'Punto de Control de Titulación (Semana 6)' : 'Mid-Cycle Titration Checkpoint (Week 6)',
        tests: lang === 'es' 
          ? 'Glucosa en Ayunas, Función Renal (BUN/Creatinina), Transaminasas Hepáticas (AST/ALT), Electrolitos'
          : 'Fasting Glucose, Renal Function (BUN/Creatinine), Liver Enzymes (AST/ALT), Electrolytes',
        notes: lang === 'es'
          ? 'Monitorizado en Semana 6 durante el escalado para verificar aclaramiento renal y respuesta glucémica.'
          : 'Monitored at Week 6 during Phase 2 escalation to verify renal clearance and glycemic response.'
      },
      {
        phase: lang === 'es' ? 'Evaluación de Consolidación Post-Ciclo (Semana 14)' : 'Post-Cycle Consolidation Assessment (Week 14)',
        tests: lang === 'es' 
          ? 'HbA1c, Cascada Hormonal Completa, Perfil Lipídico, Composición Corporal (DEXA)'
          : 'HbA1c, Full Hormone Cascade, Lipid Panel, Body Composition (DEXA)',
        notes: lang === 'es'
          ? 'Efectuada 2 semanas tras finalizar para evaluar optimización metabólica sostenida y retención de masa magra.'
          : 'Conducted 2 weeks following protocol completion to evaluate sustained metabolic enhancement and lean mass retention.'
      }
    ];
  }, [protocol, lang, isColwayOrCosmetic]);

  const handleCopyLabRequisition = () => {
    try {
      const text = biomarkers.map((b, i) => 
        `[${b.phase || `Checkpoint ${i + 1}`}]\nRequired Tests: ${b.tests}\nClinical Rationale: ${b.notes || 'Routine clinical monitoring'}\n`
      ).join('\n');
      navigator.clipboard.writeText(
        `CLINICAL LABORATORY REQUISITION CHECKLIST\nProtocol: ${displayName}\nReference Code: ${protocol?.code || 'PR-001'}\n\n${text}`
      );
      triggerHaptic('success');
      toast.success(lang === 'es' ? 'Orden de analítica copiada al portapapeles ✓' : 'Lab checklist copied to clipboard ✓');
    } catch {
      toast.error('Could not copy lab checklist');
    }
  };

  // Dynamic translated texts
  const dynT = dynamicTranslations[lang] || {};
  const displayName = dynT.name || (lang === 'es' && protocol?.name_es) || baseName;
  const displayDescription = dynT.description || (lang === 'es' && protocol?.description_es) || baseDescription;
  const displayDuration = anatomicalCalibration?.cycleWeeks
    ? (lang === 'es' ? `${anatomicalCalibration.cycleWeeks} Semanas` : `${anatomicalCalibration.cycleWeeks} Weeks`)
    : (lang === 'es'
        ? rawDuration.replace(/\bWeeks?\b/i, 'Semanas').replace(/\bDays?\b/i, 'Días').replace(/\bMonths?\b/i, 'Meses')
        : rawDuration);

  // Protocol Supply Engine — Single Source of Truth
  const supplySummary = useMemo(() => {
    return generateDynamicSupplySummary(protocol, anatomicalCalibration);
  }, [protocol, anatomicalCalibration]);

  const handleCopyClinicalBlueprint = async () => {
    try {
      const activeItemsList = items.map((it, idx) => 
        `  ${idx + 1}. ${it.name || it.product_slug} | ${it.format || 'Lyophilized Sterile API'} | Route: ${it.route || 'SubQ'} | Cadence: ${it.timing || 'Phased'}`
      ).join('\n');

      const phasesList = phases.map((ph, idx) => 
        `  Phase ${idx + 1} (${ph.duration_weeks || ph.durationWeeks || 4} wks): ${ph.name || ph.phase_name || 'Active Phase'}\n    Clinical Intent: ${ph.description || ph.clinical_intent || 'Titration & cellular optimization'}`
      ).join('\n');

      const biomarkersList = biomarkers.map((bm, idx) => 
        `  • ${bm.phase || `Checkpoint ${idx + 1}`}: ${bm.tests}`
      ).join('\n');

      const text = [
        `============================================================`,
        `CLINICAL PROTOCOL SPECIFICATION & BLUEPRINT`,
        `============================================================`,
        `Protocol ID: ${protocolCode}`,
        `Title: ${displayName}`,
        `Therapeutic Category: ${category}`,
        `Duration: ${displayDuration} (${phases.length || 3} Treatment Phases)`,
        `Specification Rev: Rev ${versionInfo.version} (${versionInfo.updatedAtDate})`,
        `Verification Standards: Atlas Services Clinical Standards (CE-IVDR Grade A)`,
        `Canonical URL: ${publicUrl}`,
        ``,
        `[1] CLINICAL RATIONALE & MECHANISM`,
        `${displayDescription || 'Phased peptide therapy for cellular repair, endocrine optimization and tissue regeneration.'}`,
        ``,
        `[2] ACTIVE FORMULATIONS & COMPOUND BLUEPRINT (BOM)`,
        activeItemsList || '  (Consult clinical documentation for proprietary formulation breakdown)',
        ``,
        `[3] SUPPLY & LOGISTICS ALLOCATION`,
        `  • Total Sterile Vials: ${supplySummary.totalVials}`,
        `  • Scheduled Injections: ${supplySummary.totalInjections} Micro-doses`,
        `  • Reconstitution Solvent: ${supplySummary.compounds.length * 2.0} mL Bacteriostatic 0.9% Benzyl Alcohol Water`,
        `  • Formulation Stability: 28 Days post-reconstitution`,
        ``,
        `[4] TITRATION & DOSING TIMELINE`,
        phasesList || '  Consult phased timeline in the verified clinical engine',
        ``,
        `[5] SEROLOGICAL SURVEILLANCE & BIOMARKER CHECKPOINTS`,
        biomarkersList || '  Routine clinical baseline and surveillance panels',
        `============================================================`,
        `Atlas Clinical Research & Compounding Platform • Medical Professional Reference Only`
      ].join('\n');

      await navigator.clipboard.writeText(text);
      setCopiedBlueprint(true);
      triggerHaptic('success');
      toast.success(lang === 'es' ? 'Blueprint clínico copiado al portapapeles ✓' : 'Clinical blueprint copied to clipboard ✓');
      setTimeout(() => setCopiedBlueprint(false), 2500);
    } catch {
      toast.error('Could not copy clinical blueprint');
    }
  };

  // Reconstitution Specs for interactive console — Single Source of Truth
  const reconData = useMemo(() => {
    return generateDynamicReconData(protocol);
  }, [protocol]);

  // 7-Day Administration Schedule Map — Single Source of Truth
  const weeklySchedule = useMemo(() => {
    return generateDynamicWeeklySchedule(protocol, activeRoadmapPhase);
  }, [protocol, activeRoadmapPhase]);

  // Safe clamped active tab index for compounds reconstitution
  const clampedReconTab = (activeReconTab >= reconData.length && reconData.length > 0) ? 0 : activeReconTab;

  const currentRecon = reconData[clampedReconTab] || reconData[0] || {
    name: displayName || 'Therapeutic Compound',
    strength: '10 mg Vial',
    solvent: '2.0 mL BAC Water',
    concentration: '5.0 mg / mL',
    storage: 'Refrigerate at 2°C – 8°C (Do Not Freeze). Protect from light. Aqueous stability: 28 days.',
    steps: [
      'Disinfect vial rubber septum using a sterile 70% isopropyl alcohol wipe.',
      'Draw exactly 2.0 mL of Bacteriostatic 0.9% Benzyl Alcohol Water using a sterile mixing syringe.',
      'Gently inject BAC water down the inside glass wall of the vial (avoid foaming).',
      'Swirl smoothly in a figure-eight motion until completely dissolved. Do not shake vigorously.'
    ],
    dosingScale: []
  };

  // Meaningful vial breakdown without any pricing mention
  const vialBreakdownText = useMemo(() => {
    if (supplySummary.compounds.length > 1) {
      return supplySummary.compounds.map(c => `${c.vials}x ${c.name.replace(/\(.*?\)/g, '').trim()}`).join(' · ');
    }
    if (supplySummary.compounds.length === 1) {
      const single = supplySummary.compounds[0];
      const cleanName = single.name.replace(/\(.*?\)/g, '').trim();
      const strengthPart = single.vialStrength ? ` (${single.vialStrength})` : '';
      return `${single.vials}x ${cleanName}${strengthPart}`;
    }
    return `${supplySummary.totalVials} Vials`;
  }, [supplySummary]);

  // Check if protocol is specifically Tirzepatide (single-agent metabolic titration)
  const isTirzepatideProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || '').toLowerCase();
    const compounds = (protocol?.items || []).map(i => String(i.name || i.title || '').toLowerCase()).join(' ');
    return (
      s.includes('tirzepatide') ||
      title.includes('tirzepatide') ||
      compounds.includes('tirzepatide') ||
      s === 'wm_001' ||
      s.includes('structured-weight-management') ||
      s.includes('glp-1-gip') ||
      protocol?.has_personalization_calculator === true
    ) && !s.includes('retatrutide');
  }, [slug, protocol]);

  // Check if protocol is a Longevity / NAD+ protocol
  const isLongevityProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || '').toLowerCase();
    return (
      s.includes('lon_') ||
      s.includes('longevity') ||
      title.includes('longevity') ||
      s.includes('nad') ||
      s.includes('epigenetic') ||
      s.includes('epithalon')
    );
  }, [slug, protocol]);

  // Check if protocol is an Immune / Thymosin protocol
  const isImmuneProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || '').toLowerCase();
    const compounds = (protocol?.items || []).map(i => String(i.name || i.title || '').toLowerCase()).join(' ');
    return (
      s.includes('immune') ||
      title.includes('immune') ||
      compounds.includes('thymosin alpha') ||
      s.includes('ta-1') ||
      s.includes('zadaxin')
    );
  }, [slug, protocol]);

  // Check if protocol is a Recovery (BPC-157 / TB-500) protocol
  const isRecoveryProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || '').toLowerCase();
    const compounds = (protocol?.items || []).map(i => String(i.name || i.title || '').toLowerCase()).join(' ');
    return (
      s.includes('rec_') ||
      s.includes('recovery') ||
      title.includes('recovery') ||
      (compounds.includes('bpc-157') && (compounds.includes('tb-500') || s.includes('rec')))
    ) && !isTirzepatideProtocol && !isImmuneProtocol;
  }, [slug, protocol, isTirzepatideProtocol, isImmuneProtocol]);

  // Check if protocol is a Hair / Scalp / Trichology protocol
  const isHairProtocol = useMemo(() => {
    const s = String(slug || protocol?.slug || protocol?.id || '').toLowerCase();
    const title = String(protocol?.protocol_title || protocol?.title || protocol?.name || '').toLowerCase();
    const goal = String(protocol?.goal || protocol?.category || '').toLowerCase();
    const compounds = (protocol?.items || []).map(i => String(i.name || i.title || '').toLowerCase()).join(' ');
    return (
      s.includes('hair') ||
      s.includes('scalp') ||
      s.includes('follic') ||
      s.includes('alopecia') ||
      title.includes('hair') ||
      title.includes('scalp') ||
      goal.includes('hair') ||
      compounds.includes('ghk-cu') && (s.includes('scalp') || title.includes('scalp') || title.includes('hair'))
    );
  }, [slug, protocol]);

  // ── Protocol Sections for Sticky Sidebar Table of Contents & Mobile QuickNav ──
  const tocSections = useMemo(() => {
    const isEs = lang === 'es';

    if (isColwayProtocol) {
      return [
        { 
          id: 'colway-regimen', 
          label: isEs ? 'Régimen de Productos & Modo de Uso' : 'Included Products & Regimen', 
          href: '#colway-regimen',
          icon: Sparkles 
        },
        { 
          id: 'colway-weekly-schedule', 
          label: isEs ? 'Rutina Semanal de Cuidados' : 'Weekly Routine & Schedule', 
          href: '#colway-weekly-schedule',
          icon: CalendarDays 
        },
        { 
          id: 'colway-tips', 
          label: isEs ? 'Consejos Clave & Conservación' : 'Essential Tips & Preservation', 
          href: '#colway-tips',
          icon: Thermometer 
        },
        { 
          id: 'colway-safety', 
          label: isEs ? 'Seguridad y Tolerabilidad' : 'Safety & Tolerability', 
          href: '#colway-safety',
          icon: ShieldCheck 
        }
      ];
    }

    return [
      { 
        id: 'included-compounds', 
        label: isEs ? 'Compuestos Activos' : 'Included Compounds', 
        href: '#included-compounds',
        icon: FlaskConical 
      },
      ...((!isColwayOrCosmetic && (protocol?.topical_adjuncts?.length > 0 || (protocol?.goal && protocol.goal.toLowerCase().includes('hair')))) ? [
        { 
          id: 'cosmeceutical-adjuncts', 
          label: isEs ? 'Coadyuvantes Tópicos' : 'Cosmeceutical Adjuncts', 
          href: '#cosmeceutical-adjuncts',
          icon: Sparkles 
        }
      ] : []),
      ...(protocol?.clinical_outcomes?.has_objective_data ? [
        { 
          id: 'clinical-outcomes', 
          label: isEs ? 'Evidencia y Endpoints' : 'Clinical Evidence & Trials', 
          href: '#clinical-outcomes',
          icon: BarChart3 
        }
      ] : []),
      ...((protocol?.companion_diagnostic || protocol?.methylation_support || (protocol?.administration_modalities && protocol.administration_modalities.length > 0)) ? [
        { 
          id: 'protocol-clinical-companion', 
          label: isEs ? 'Farmacocinética & Diagnóstico' : 'Pharmacokinetics & Diagnostics', 
          href: '#protocol-clinical-companion',
          icon: Activity 
        }
      ] : []),
      ...((protocol?.anatomical_targeting || (protocol?.mechanotherapy_phases && protocol.mechanotherapy_phases.length > 0)) ? [
        { 
          id: 'anatomical-targeting', 
          label: isEs ? 'Técnica Anatómica' : 'Anatomical Targeting', 
          href: '#anatomical-targeting',
          icon: Activity 
        }
      ] : []),
      ...((protocol?.gi_tolerance_algorithm || protocol?.lean_mass_preservation_target) ? [
        { 
          id: 'incretin-safety', 
          label: isEs ? 'Seguridad Incretinas & DEXA' : 'Incretin Safety & DEXA Guard', 
          href: '#incretin-safety',
          icon: ShieldCheck 
        }
      ] : []),
      ...(protocol?.somatotropic_axis_parameters ? [
        { 
          id: 'somatotropic-axis', 
          label: isEs ? 'Eje GH / Somatotropo' : 'Somatotropic Axis', 
          href: '#somatotropic-axis',
          icon: Moon 
        }
      ] : []),
      ...(protocol?.immune_modulation_matrix ? [
        { 
          id: 'immune-modulation', 
          label: isEs ? 'Modulación Inmune' : 'Immune Modulation Matrix', 
          href: '#immune-modulation',
          icon: ShieldAlert 
        }
      ] : []),
      { 
        id: 'pathway-timeline', 
        label: isTirzepatideProtocol 
          ? (isEs ? 'Personalización & Cronograma' : 'Titration Engine & Timeline')
          : isLongevityProtocol
          ? (isEs ? 'Motor NAD+ & Cronograma' : 'NAD+ Engine & Timeline')
          : isImmuneProtocol
          ? (isEs ? 'Dosificación Inmune & Cronograma' : 'Immune Dosing Engine & Timeline')
          : isRecoveryProtocol
          ? (isEs ? 'Carga Recuperación & Cronograma' : 'Recovery Load Engine & Timeline')
          : (isEs ? 'Cronograma Clínico' : 'Clinical Pathway Timeline'), 
        href: '#pathway-timeline',
        icon: (isTirzepatideProtocol || isLongevityProtocol || isImmuneProtocol || isRecoveryProtocol) ? Calculator : CalendarDays 
      },
      ...(hasVials ? [
        { 
          id: 'reconstitution-console', 
          label: isEs ? 'Consola de Reconstitución' : 'Reconstitution Console', 
          href: '#reconstitution-console',
          icon: Droplets 
        }
      ] : [
        { 
          id: 'posology-console', 
          label: isEs ? 'Posología & Vía de Uso' : 'Posology & Ritual', 
          href: '#posology-console',
          icon: Sparkles 
        }
      ]),
      { 
        id: 'cycle-supplies', 
        label: isEs ? 'Suministros del Ciclo' : 'Cycle Supplies & Kit', 
        href: '#cycle-supplies',
        icon: Package 
      },
      { 
        id: 'weekly-calendar', 
        label: isEs ? 'Calendario Semanal' : 'Weekly Administration Schedule', 
        href: '#weekly-calendar',
        icon: Calendar 
      },
      { 
        id: 'biomarkers-safety', 
        label: isEs ? 'Biomarcadores de Control' : 'Biomarkers & Surveillance', 
        href: '#biomarkers-safety',
        icon: Activity 
      },
      { 
        id: 'safety-governance', 
        label: isEs ? 'Gobernanza y Seguridad' : 'Clinical Safety Governance', 
        href: '#safety-governance',
        icon: ShieldCheck 
      }
    ];
  }, [lang, protocol, hasVials, isColwayOrCosmetic, isTirzepatideProtocol, isLongevityProtocol, isImmuneProtocol, isRecoveryProtocol]);

  // Guaranteed valid active section (Single-section display rule)
  const effectiveActiveSection = useMemo(() => {
    if (activeSection === 'all') return 'all';
    if (activeSection && tocSections.some(s => s.id === activeSection)) {
      return activeSection;
    }
    return tocSections[0]?.id || (isColwayProtocol ? 'colway-regimen' : 'included-compounds');
  }, [activeSection, tocSections, isColwayProtocol]);

  const handleSelectSection = useCallback((targetId) => {
    if (!targetId) return;
    setActiveSection(targetId);
    if (typeof window !== 'undefined') {
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', `#${targetId}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const { can } = useRoleAccess();
  const canPrescribe = can('create:prescriptions');

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'protocol',
        name: displayName,
        slug: protocol?.slug || protocol?.protocol_slug || slug,
        duration: displayDuration,
      },
      bottomBar: {
        summaryTitle: displayName,
        summarySubtitle: `${displayDuration} • ${phases.length || 3} ${lang === 'es' ? 'Fases' : 'Phases'}`,
        badge: lang === 'es' ? 'Protocolo Clínico' : 'Clinical Protocol',
        atlasAiLabel: 'Ask Atlas AI',
        showSections: true,
        sectionsLabel: lang === 'es' ? 'Secciones' : 'Sections',
        sectionsCount: tocSections.length,
        activeSectionIndex: Math.max(1, tocSections.findIndex(s => s.id === effectiveActiveSection) + 1),
        secondaryAction: {
          label: lang === 'es' ? 'Consultar' : 'Inquire',
          onClick: () => setIsInquiryDrawerOpen(true),
        },
        ...(canPrescribe
          ? {
              primaryAction: {
                label: lang === 'es' ? 'Prescribir / Subir Receta ➔' : 'Prescribe / E-Rx Intake ➔',
                onClick: () => {
                  window.location.href = `/rx/intake?refProtocol=${encodeURIComponent(slug)}`;
                },
              },
            }
          : {}),
      },
    },
    [displayName, protocol?.slug, protocol?.protocol_slug, slug, displayDuration, phases.length, lang, tocSections, effectiveActiveSection, canPrescribe]
  );

  return (
    <div className="public-datasheet-root">
      {/* ── Schema.org Clinical Structured Data (Rich Snippets) ── */}
      <PublicClinicalJsonLd
        type="MedicalGuideline"
        name={displayName}
        description={protocol?.description || protocol?.summary || ''}
        category={protocol?.goal || 'Clinical Protocols'}
        indications={protocol?.indications || []}
      />

      {/* ── Fixed 2-Tier Sticky Executive Navigation ── */}
      <PublicUnifiedHeader
        track="protocols"
        lang={lang}
        onLangChange={handleLangChange}
        copyUrl={publicUrl}
        inquiryContextType="protocol"
        inquiryEntity={{
          name: displayName,
          slug,
          code: protocol?.sku || protocol?.code || '',
          category: protocol?.goal || 'Clinical Protocols'
        }}
        onOpenInquiry={() => setIsInquiryDrawerOpen(true)}
        hideContactButton={true}
        loginRedirect={`/proto/${encodeURIComponent(slug)}`}
        hideTier2={false}
        breadcrumb={[
          { label: lang === 'es' ? 'Protocolos' : 'Protocols', href: '/proto' },
          { label: displayName }
        ]}
        anchorTabs={[
          { id: 'blueprint', label: lang === 'es' ? 'Plan Clínico' : 'Blueprint', href: '#blueprint' },
          { id: 'titration-phases', label: lang === 'es' ? 'Fases' : 'Phases', href: '#titration-phases', count: phases.length },
          ...(items.length > 0 ? [{
            id: 'included-compounds',
            label: lang === 'es' ? 'Compuestos Activos' : 'Active Compounds',
            href: '#included-compounds',
            count: items.length
          }] : []),
          { id: 'biomarker-panels', label: lang === 'es' ? 'Biomarcadores' : 'Biomarkers', href: '#biomarker-panels' },
          { id: 'administration-schedule', label: lang === 'es' ? 'Pauta 7 Días' : '7-Day Schedule', href: '#administration-schedule' },
        ]}
        callout={{
          message: lang === 'es'
            ? 'Uso Clínico: Especificación técnica y cálculo de dosificación verificada'
            : 'Clinical Use: Technical specification & verified dosage calculation',
          ctaLabel: lang === 'es' ? 'Portal Clínico →' : 'Clinical Portal →',
          ctaHref: `/login?tab=register&role=doctor&redirect=/proto/${encodeURIComponent(slug)}`
        }}
      />

      {/* ── Standardized Clinical Page Shell ── */}
      <PublicPageShell style={{ paddingBottom: '5rem' }}>
        {/* Universal Clinical Page Hero */}
        <PublicPageHero
          badges={
            <>
              <span className="pds-cat-tag">{category}</span>
              <span className="pds-purity-tag">
                <Clock size={13} />
                <span>{displayDuration}</span>
              </span>
              <span className="pds-cgmp-tag">
                {protocol?.evidence_grade || protocol?.evidence_level || evidenceProfile.evidenceGradeLabel}
              </span>
              <span className="pds-cgmp-tag">
                {lang === 'es' ? 'Estándares Clínicos Atlas Services' : 'Atlas Services Clinical Standards'}
              </span>
              <span className="pds-version-tag" title={`Clinical Protocol Specification Rev ${versionInfo.version}`}>
                <span className="pds-version-dot" />
                <span>Rev {versionInfo.version}</span>
              </span>
              <span className="pds-updated-tag" title="Verified clinical specification release date">
                <span>{lang === 'es' ? 'Actualizado:' : 'Updated:'} {versionInfo.updatedAtDate}</span>
              </span>
              <span className="pds-purity-tag">
                <Layers size={13} />
                <span>{phases.length || 3} {lang === 'es' ? 'Fases de Tratamiento' : 'Treatment Phases'}</span>
              </span>
              <span style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#64748b',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.2rem 0.65rem',
                borderRadius: '9999px',
              }}>
                🔒 {t.certifiedOnlyBadge}
              </span>
            </>
          }
          title={displayName}
          description={
            <>
              {displayDescription && (
                <span style={{ display: 'block', fontSize: '0.94rem', color: '#475569', lineHeight: 1.6, marginBottom: '0.65rem' }}>
                  {displayDescription}
                </span>
              )}

              {/* ── Google Cloud UX Action Buttons Strip ── */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '0.75rem',
                marginBottom: '0.25rem',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  onClick={handleCopyClinicalBlueprint}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#1e293b',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                    transition: 'all 0.15s ease'
                  }}
                  title={lang === 'es' ? 'Copiar especificación del protocolo clínico' : 'Copy technical protocol specification'}
                >
                  {copiedBlueprint ? <Check size={13} style={{ color: '#16a34a' }} /> : <Copy size={13} />}
                  <span>{copiedBlueprint ? (lang === 'es' ? 'Copiado ✓' : 'Copied ✓') : (lang === 'es' ? 'Copiar Blueprint Clínico' : 'Copy Clinical Blueprint')}</span>
                </button>

                {!hidePricing && typeof workspace?.addRfqItem === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      const bomList = Array.isArray(protocol?.bom) ? protocol.bom : [];
                      const stackItems = bomList.length > 0
                        ? bomList
                        : [{ name: displayName, sku: `PROTO-${slug}`, qty: 1, unitPrice: 0 }];
                      stackItems.forEach((bItem, idx) => {
                        const itemName = bItem.name || bItem.productName || bItem.title || displayName;
                        workspace.addRfqItem({
                          id: `proto:${slug}:${bItem.id || bItem.sku || idx}`,
                          sku: bItem.sku || `PROTO-${slug}-${idx + 1}`,
                          name: `${itemName} (${displayName})`,
                          unitPrice: Number(bItem.unitPrice || bItem.price || 0),
                          qty: Number(bItem.qty || bItem.quantity || 1),
                          source: 'protocol',
                          href: `/proto/${slug}`,
                        });
                      });
                      triggerHaptic('selection');
                      toast.success(lang === 'es' ? `Stack "${displayName}" añadido al presupuesto` : `Stack "${displayName}" added to quote cart`);
                      workspace.setIsQuoteDrawerOpen?.(true);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 12px',
                      borderRadius: '6px',
                      background: '#f0fdf4',
                      border: '1px solid #86efac',
                      color: '#166534',
                      fontSize: '0.74rem',
                      fontWeight: 750,
                      cursor: 'pointer',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                    }}
                  >
                    <ShoppingBag size={13} style={{ color: '#16a34a' }} />
                    <span>{lang === 'es' ? 'Cotizar este Stack' : 'Quote Full Stack'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isPdfGenerating}
                  onClick={async () => {
                    setIsPdfGenerating(true);
                    try {
                      await generateProtocolGuidePdf(protocol, { role: 'public', clinicName: 'Atlas Health' });
                      triggerHaptic('success');
                      toast.success(lang === 'es' ? 'PDF generado y descargado ✓' : 'PDF generated and downloaded ✓');
                    } catch (err) {
                      console.error('PDF generation failed:', err);
                      toast.error(lang === 'es' ? 'Error al generar el PDF' : 'Could not generate PDF');
                    } finally {
                      setIsPdfGenerating(false);
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    background: isPdfGenerating ? '#f1f5f9' : '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: isPdfGenerating ? '#94a3b8' : '#1e293b',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: isPdfGenerating ? 'not-allowed' : 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                    transition: 'all 0.15s ease',
                    opacity: isPdfGenerating ? 0.7 : 1
                  }}
                  title={lang === 'es' ? 'Descargar protocolo como PDF' : 'Download protocol as PDF'}
                >
                  <Printer size={13} />
                  <span>
                    {isPdfGenerating
                      ? (lang === 'es' ? 'Generando PDF…' : 'Generating PDF…')
                      : (lang === 'es' ? 'Descargar PDF' : 'Download PDF')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    color: '#0d9488',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                    transition: 'all 0.15s ease'
                  }}
                  title={lang === 'es' ? 'Ver y ampliar código QR de verificación' : 'View QR verification code'}
                >
                  <QrCode size={13} />
                  <span>{lang === 'es' ? 'Código QR' : 'QR Verification'}</span>
                </button>
              </div>
            </>
          }
          mobileSecondary={
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} style={{ color: '#0d9488', flexShrink: 0 }} />
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a' }}>
                  {t.verifiedProtocol}
                </span>
                <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace', background: '#e2e8f0', padding: '1px 6px', borderRadius: '4px' }}>
                  {protocolCode}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(true)}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#0d9488',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <QrCode size={12} />
                  <span>{lang === 'es' ? 'Ver QR' : 'View QR'}</span>
                </button>
              </div>
            </>
          }
          desktopSecondary={
            <div className="proto-no-print pds-qr-verification-box" style={{ minWidth: '150px' }}>
              <div
                onClick={() => setIsQrModalOpen(true)}
                className="pds-qr-code-wrap"
                title={lang === 'es' ? 'Clic para ampliar o imprimir código QR' : 'Click to enlarge or print QR code'}
              >
                <QRCodeSVG value={publicUrl} size={110} level="M" />
              </div>
              <div style={{ fontSize: '0.70rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
                {t.verifiedProtocol}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>
                {t.scanForAccess}
              </div>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                style={{
                  marginTop: '0.25rem',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  color: '#0d9488',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <QrCode size={11} />
                <span>{lang === 'es' ? 'Ampliar QR' : 'Enlarge QR'}</span>
              </button>
            </div>
          }
        />

        {/* ── 10-Second Clinical Summary Strip ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {lang === 'es' ? '1. Objetivo Clínico' : '1. Clinical Goal'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginTop: '3px' }}>
              {protocol?.goal || protocol?.primary_goal || protocol?.category || 'Targeted Peptide Therapy'}
            </div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {lang === 'es' ? '2. Pauta & Evidencia' : '2. Regimen & Evidence'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0369a1', marginTop: '3px' }}>
              {displayDuration} · {evidenceProfile.evidenceTier}
            </div>
          </div>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {lang === 'es' ? '3. Exclusión Principal' : '3. Key Exclusion'}
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 650, color: '#7f1d1d', marginTop: '3px' }}>
              {(protocol?.contraindications?.[0] || evidenceProfile.contraindications?.[0] || 'Physician oversight required')}
            </div>
          </div>
        </div>

        {/* ── Evidence Tier, PubMed Citations & Pre-Prescription Exclusion Checklist ── */}
        <section
          aria-label={lang === 'es' ? 'Evidencia Clínica y Seguridad' : 'Clinical Evidence & Safety Checklist'}
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '1.25rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '14px',
            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#0369a1', marginBottom: '6px' }}>
              {lang === 'es' ? 'Nivel de Evidencia & Citas PubMed' : 'Evidence Tier & PubMed References'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              {evidenceProfile.evidenceTier} · {evidenceProfile.washoutGuidance}
            </div>
            {evidenceProfile.indicationScope && (
              <div style={{ fontSize: '0.73rem', color: '#334155', marginBottom: '6px', background: '#f8fafc', padding: '6px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                <strong>{lang === 'es' ? 'Alcance de evidencia:' : 'Evidence Scope:'}</strong> {evidenceProfile.indicationScope.primaryTier} · <em>{evidenceProfile.indicationScope.note}</em>
              </div>
            )}
            {evidenceProfile.regulatoryPosture && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1' }}>
                  {evidenceProfile.regulatoryPosture.status}
                </span>
                {evidenceProfile.regulatoryPosture.coaRequired && (
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                    {lang === 'es' ? 'CoA & Cadena de Frío' : 'CoA & Cold-Chain Required'}
                  </span>
                )}
                {evidenceProfile.regulatoryPosture.wadaProhibited && (
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>
                    {evidenceProfile.regulatoryPosture.wadaNote || 'WADA Prohibited'}
                  </span>
                )}
              </div>
            )}
            {Array.isArray(evidenceProfile.coInterventions) && evidenceProfile.coInterventions.length > 0 && (
              <div style={{ marginTop: '6px', marginBottom: '6px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', padding: '7px 9px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#065f46', marginBottom: '3px' }}>
                  {lang === 'es' ? 'Co-Intervención Clínica Obligatoria' : 'Mandatory Clinical Co-Interventions'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.73rem', color: '#064e3b', lineHeight: 1.4 }}>
                  {evidenceProfile.coInterventions.map((ci, idx) => (
                    <li key={idx}>{ci}</li>
                  ))}
                </ul>
              </div>
            )}
            {Array.isArray(evidenceProfile.sequencingPhases) && evidenceProfile.sequencingPhases.length > 0 && (
              <div style={{ marginTop: '6px', marginBottom: '6px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '7px 9px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#1e40af', marginBottom: '3px' }}>
                  {lang === 'es' ? 'Secuenciación Clínica (Repair → Optimize → Fuel)' : 'Clinical Sequencing (Repair → Optimize → Fuel)'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.73rem', color: '#1e3a8a', lineHeight: 1.4 }}>
                  {evidenceProfile.sequencingPhases.map((sp, idx) => (
                    <li key={idx}>{sp}</li>
                  ))}
                </ul>
              </div>
            )}
            {Array.isArray(evidenceProfile.citations) && evidenceProfile.citations.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {evidenceProfile.citations.map((cit) => (
                  <a
                    key={cit.pmid}
                    href={`https://pubmed.ncbi.nlm.nih.gov/${cit.pmid}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '0.74rem', color: '#1d4ed8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <span>PMID {cit.pmid} ({cit.journal} {cit.year}): {cit.title}</span>
                    <ExternalLink size={11} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#b91c1c', marginBottom: '6px' }}>
              {lang === 'es' ? 'Criterios de Exclusión Pre-Prescripción' : 'Pre-Prescription Exclusion Criteria'}
            </div>
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.75rem', color: '#334155', lineHeight: 1.45 }}>
              {(protocol?.contraindications?.length ? protocol.contraindications : evidenceProfile.contraindications).map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
            {Array.isArray(evidenceProfile.stoppingRules) && evidenceProfile.stoppingRules.length > 0 && (
              <div style={{ marginTop: '10px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '7px 9px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#92400e', marginBottom: '4px' }}>
                  {lang === 'es' ? 'Criterios de Parada / Ajuste en Curso' : 'Clinical Stopping & De-Escalation Rules'}
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.73rem', color: '#78350f', lineHeight: 1.4 }}>
                  {evidenceProfile.stoppingRules.map((sr, idx) => (
                    <li key={idx}>{sr}</li>
                  ))}
                </ul>
              </div>
            )}
            <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link
                href={`/calculator?peptide=${encodeURIComponent(protocol?.compounds?.[0]?.name || protocol?.name || protocol?.title || '')}&lang=${lang}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 11px',
                  borderRadius: '6px',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                  fontSize: '0.73rem',
                  fontWeight: 750,
                  textDecoration: 'none',
                }}
              >
                <span>{lang === 'es' ? 'Calcular Dosis y Clics U-100 →' : 'Open in Calculator →'}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  const title = protocol?.name || protocol?.title || 'Clinical Protocol';
                  const compounds = (protocol?.compounds || []).map((c) => c.name).filter(Boolean).join(', ');
                  const pitch = [
                    `Hi! Here is our clinical protocol summary for *${title}*:`,
                    compounds ? `• Compounds: ${compounds}` : null,
                    `• Evidence Tier: ${evidenceProfile.evidenceTier}`,
                    `• Review full clinical blueprint & PubMed references:`,
                    typeof window !== 'undefined' ? window.location.href : `https://www.atlashealth-services.com/proto/${protocol?.slug || ''}`,
                  ].filter(Boolean).join('\n');
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(pitch);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 11px',
                  borderRadius: '6px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>📋 {lang === 'es' ? 'Pitch WhatsApp (Sin Precios)' : 'WhatsApp Pitch (No Prices)'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* ── Standardized 4-KPI Metric Grid ── */}
        <PublicKpiGrid
          items={[
            {
              icon: Clock,
              iconBg: '#eff6ff',
              iconColor: '#0284c7',
              title: t.kpiDurationTitle,
              value: displayDuration,
              subtitle: `${phases.length || 3} ${t.kpiDurationSubtitle}`,
              subColor: '#0284c7'
            },
            {
              icon: FlaskConical,
              iconBg: '#f0fdfa',
              iconColor: '#0d9488',
              title: isColwayOrCosmetic
                ? (lang === 'es' ? 'FORMULACIONES ACTIVAS' : 'ACTIVE FORMULATIONS')
                : t.kpiPeptidesTitle,
              value: `${items.length || 1} ${items.length === 1 ? t.kpiFormulation : t.kpiFormulations}`,
              subtitle: isHairProtocol 
                ? (lang === 'es' ? 'Dianas de Anágeno y Papila Dérmica' : 'Anagen & Dermal Papilla Targets')
                : (isColwayOrCosmetic
                  ? (lang === 'es' ? 'Sinergia Dermocosmética & Tópica' : 'Dermocosmetic & Topical Synergy')
                  : (items.length > 1 ? t.kpiPeptidesSubtitle : t.kpiPeptidesFallbackSubtitle)),
              subColor: '#0d9488'
            },
            {
              icon: Package,
              iconBg: '#faf5ff',
              iconColor: '#7c3aed',
              title: hasVials ? t.kpiVialsTitle : (lang === 'es' ? 'FORMULACIONES TOTALES' : 'TOTAL FORMULATIONS'),
              value: hasVials ? `${supplySummary.totalVials} ${t.kpiVialsUnit}` : `${items.length} ${lang === 'es' ? 'Productos' : 'Items'}`,
              subtitle: hasVials ? (supplySummary.compounds.length > 1 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.2rem' }}>
                  {supplySummary.compounds.map((c, i) => (
                    <span 
                      key={i} 
                      style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        background: '#f3e8ff', 
                        color: '#6b21a8', 
                        padding: '0.12rem 0.45rem', 
                        borderRadius: '4px', 
                        fontSize: '0.68rem', 
                        fontWeight: 700 
                      }}
                    >
                      {c.vials}x {c.name.replace(/\(.*?\)/g, '').trim()}
                    </span>
                  ))}
                </div>
              ) : vialBreakdownText) : (lang === 'es' ? 'Régimen Nutracéutico & Tópico' : 'Nutricosmetic & Topical Regimen'),
              subColor: '#7c3aed'
            },
            {
              icon: hasVials ? Syringe : Sparkles,
              iconBg: hasVials ? '#fff7ed' : '#f0fdf4',
              iconColor: hasVials ? '#c2410c' : '#16a34a',
              title: hasVials ? t.kpiInjectionsTitle : (lang === 'es' ? 'VÍA DE ADMINISTRACIÓN' : 'DELIVERY ROUTE'),
              value: hasVials
                ? `${supplySummary.totalInjections} ${t.kpiInjectionsUnit}`
                : (hasOral && hasTopical
                    ? (lang === 'es' ? 'Oral & Tópica' : 'Oral & Topical')
                    : (hasOral
                        ? (lang === 'es' ? 'Vía Oral' : 'Oral Administration')
                        : (lang === 'es' ? 'Vía Tópica Cutánea' : 'Topical / Dermal Route'))),
              subtitle: hasVials
                ? (isHairProtocol ? (lang === 'es' ? 'Vía SubQ / Mesoterapia Capilar' : 'SubQ & Scalp Mesotherapy') : t.kpiInjectionsSubtitle)
                : (hasOral && hasTopical
                    ? (lang === 'es' ? 'Cápsulas nativas + aplicación dérmica' : 'Native capsules + dermal skincare')
                    : (hasOral
                        ? (lang === 'es' ? 'Cápsulas orales con agua' : 'Daily oral capsules with water')
                        : (lang === 'es' ? 'No invasivo • Sin viales ni agujas' : 'Non-invasive • No needles or vials'))),
              subColor: hasVials ? '#c2410c' : '#16a34a'
            }
          ]}
        />

        {/* ── Google Cloud Console 2-Column Layout (Main Stream + Desktop Sticky Sidebar TOC) ── */}
        <div className="pds-content-with-sidebar">
          <div className="pds-main-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>

            {/* ── Physician Sovereign Clinical Calibration Banner (Doctor Dosage Personalization) ── */}
            {physicianCalibration && (
              <PhysicianCalibrationBanner
                calibration={physicianCalibration}
                onReset={handleClearPhysicianCalibration}
              />
            )}

            {isColwayProtocol ? (
              <ColwayProtocolStreamlinedView
                protocol={protocol}
                items={items}
                lang={lang}
                slug={slug}
                activeSection={effectiveActiveSection}
                onSelectSection={handleSelectSection}
                tocSections={tocSections}
              />
            ) : (
              <div className="pds-single-section-view" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                {/* ── STEP 1: Included Therapeutic Compounds & Formulations (Primary Clinical Presentation) ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'included-compounds') && (
                  <div id="included-compounds" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                    {!isColwayOrCosmetic && (
                      <BiomarkerCalibrationBanner
                        calibrationDisplay={calibrationDisplay}
                        biomarkerCalibration={biomarkerCalibration}
                        onCalibrate={(newCal) => {
                          setBiomarkerCalibration(newCal);
                          toast.success(lang === 'es' ? 'Pauta recalibrada con éxito' : 'Protocol recalibrated successfully');
                        }}
                        onClearCalibration={handleClearCalibration}
                        slug={slug}
                        protocolCategory={protocol?.category}
                        protocolTitle={protocol?.title || protocol?.name}
                        lang={lang}
                      />
                    )}
                    <ProtocolCompoundsSection 
                      items={items} 
                      lang={lang} 
                      hasVials={hasVials} 
                      isColwayOrCosmetic={isColwayOrCosmetic} 
                    />
                  </div>
                )}

                {/* ── STEP 1B: Topical Cosmeceutical & Nutraceutical Adjuncts (Colway Clinical Systems) ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'cosmeceutical-adjuncts') && (
                  !isColwayOrCosmetic && (protocol?.topical_adjuncts?.length > 0 || 
                    (protocol?.goal && (
                      protocol.goal.toLowerCase().includes('hair') ||
                      protocol.goal.toLowerCase().includes('skin') ||
                      protocol.goal.toLowerCase().includes('aging') ||
                      protocol.goal.toLowerCase().includes('aesthetic') ||
                      protocol.goal.toLowerCase().includes('recovery') ||
                      protocol.goal.toLowerCase().includes('joint') ||
                      protocol.goal.toLowerCase().includes('longevity')
                    )) ||
                    (protocol?.category && (
                      protocol.category.toLowerCase().includes('hair') ||
                      protocol.category.toLowerCase().includes('skin') ||
                      protocol.category.toLowerCase().includes('aesthetic') ||
                      protocol.category.toLowerCase().includes('recovery') ||
                      protocol.category.toLowerCase().includes('longevity')
                    ))
                  ) && (
                    <div id="cosmeceutical-adjuncts">
                      <ProtocolCosmeticsAdjunctsCard
                        products={protocol?.topical_adjuncts}
                        protocol={protocol}
                        protocolGoal={protocol?.goal || protocol?.category || 'Clinical Protocol'}
                        lang={lang}
                      />
                    </div>
                  )
                )}

                {/* ── STEP 2: Clinical Evidence & Endpoints ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'clinical-outcomes') && (
                  <div id="clinical-outcomes">
                    <ProtocolClinicalOutcomesCard protocol={protocol} lang={lang} />
                  </div>
                )}

                {/* ── STEP 3: Pharmacokinetics, Companion Diagnostics & Methylation ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'protocol-clinical-companion') && (
                  <div id="protocol-clinical-companion">
                    <ProtocolClinicalCompanionCard
                      protocol={protocol}
                      lang={lang}
                      biomarkerCalibration={biomarkerCalibration}
                    />
                  </div>
                )}

                {/* ── Anatomical Targeting with real-time reactive kinetic bridge ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'anatomical-targeting') && (
                  <div id="anatomical-targeting">
                    <ProtocolAnatomicalTargetingCard 
                      protocol={protocol} 
                      lang={lang} 
                      onCalibrationChange={setAnatomicalCalibration}
                      initialCalibration={anatomicalCalibration}
                    />
                  </div>
                )}

                {/* Specialized Axis Guard Cards */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'incretin-safety') && (
                  <div id="incretin-safety">
                    <ProtocolIncretinSafetyCard protocol={protocol} lang={lang} />
                  </div>
                )}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'somatotropic-axis') && (
                  <div id="somatotropic-axis">
                    <ProtocolSomatotropicAxisCard protocol={protocol} lang={lang} />
                  </div>
                )}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'immune-modulation') && (
                  <div id="immune-modulation">
                    <ProtocolImmuneModulationCard protocol={protocol} lang={lang} />
                  </div>
                )}

                {/* ── STEP 5: Phased Gantt Timeline & Clinical Pathway Engine ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'pathway-timeline') && (
                  <div id="pathway-timeline" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', scrollMarginTop: '100px' }}>
                    {(isTirzepatideProtocol || isLongevityProtocol || isImmuneProtocol || isRecoveryProtocol) && (
                      <div id="personalisation-engine" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {isTirzepatideProtocol && (
                          <ProtocolPersonalizationEngine protocol={protocol} lang={lang} />
                        )}
                        {isLongevityProtocol && (
                          <LongevityEpigeneticCalculator lang={lang} />
                        )}
                        {isImmuneProtocol && !isTirzepatideProtocol && (
                          <ImmuneResilienceCalculator lang={lang} />
                        )}
                        {isRecoveryProtocol && (
                          <RecoveryLoadCalculator lang={lang} />
                        )}
                      </div>
                    )}

                    <PublicSectionCard
                      icon={Layers}
                      category={lang === 'es' ? 'CRONOGRAMA DE TITULACIÓN' : 'CLINICAL PATHWAY ENGINE'}
                      title={isTirzepatideProtocol
                        ? (lang === 'es' ? 'Cronograma Clínico y Fases de Titulación' : 'Clinical Titration Timeline & Phase Distribution')
                        : t.sec2Title}
                      subtitle={
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Activity size={14} style={{ flexShrink: 0 }} />
                          <span>{t.sec2Subtitle}</span>
                        </div>
                      }
                      badge={phases.length ? `${phases.length} ${lang === 'es' ? 'Fases' : 'Phases'}` : null}
                      badgeVariant="green"
                    >
                      <ClinicalGanttTimeline 
                        protocol={protocol} 
                        calibratedDoses={anatomicalCalibration}
                        onCalibrationUpdate={setAnatomicalCalibration}
                      />
                    </PublicSectionCard>
                  </div>
                )}

                {/* ── STEP 11: Reconstitution Console OR Posology Console (Non-Injectables) ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'reconstitution-console' || effectiveActiveSection === 'posology-console') && (
                  <div id={hasVials ? "reconstitution-console" : "posology-console"}>
                    {hasVials ? (
                      <ProtocolReconstitutionConsole
                        reconData={reconData}
                        activeReconTab={activeReconTab}
                        setActiveReconTab={setActiveReconTab}
                        currentRecon={currentRecon}
                        lang={lang}
                      />
                    ) : (
                      <ProtocolPosologyConsole
                        items={items}
                        phases={phases}
                        protocol={protocol}
                        lang={lang}
                      />
                    )}
                  </div>
                )}

                {/* ── STEP 12: Cycle Supply & Logistics Blueprint ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'cycle-supplies') && (
                  <div id="cycle-supplies">
                    <ProtocolSupplyLogisticsCard
                      supplySummary={supplySummary}
                      displayDuration={displayDuration}
                      t={t}
                      hasVials={hasVials}
                      items={items}
                      lang={lang}
                    />
                  </div>
                )}

                {/* ── STEP 13: Weekly Administration Roadmap ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'weekly-calendar') && (
                  <div id="weekly-calendar">
                    <ProtocolWeeklyRoadmapCard
                      weeklySchedule={weeklySchedule}
                      phases={phases}
                      activeRoadmapPhase={activeRoadmapPhase}
                      setActiveRoadmapPhase={setActiveRoadmapPhase}
                      lang={lang}
                    />
                  </div>
                )}

                {/* ── STEP 14: Biomarker & Laboratory Surveillance ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'biomarkers-safety') && (
                  <div id="biomarkers-safety">
                    <ProtocolBiomarkersSafetyCard
                      biomarkers={biomarkers}
                      onCopyLabRequisition={handleCopyLabRequisition}
                      t={t}
                      lang={lang}
                    />
                  </div>
                )}

                {/* ── STEP 15: Safety Governance & Clinical Exclusions ── */}
                {(effectiveActiveSection === 'all' || effectiveActiveSection === 'safety-governance') && (
                  <div id="safety-governance">
                    <ProtocolSafetyExclusionsCard
                      protocol={protocol}
                      t={t}
                      lang={lang}
                    />
                  </div>
                )}

                {/* Single Section Footer Navigation Strip */}
                {effectiveActiveSection !== 'all' && (
                  <ProductSectionFooterNav
                    activeSection={effectiveActiveSection}
                    sections={tocSections}
                    onSelectSection={handleSelectSection}
                    lang={lang}
                  />
                )}
              </div>
            )}

        {/* Standardized Institutional Disclaimer & Versioning Footer */}
        <footer className="pds-disclaimer-footer" style={{ marginTop: '2.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem', marginBottom: '1.5rem' }}>
          <p className="pds-disclaimer-text" style={{ fontSize: '0.74rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 0.75rem 0' }}>
            {lang === 'es'
              ? (isColwayProtocol 
                  ? 'Aviso Institucional: Este protocolo describe pautas de cuidado dérmico y nutricosmética celular avanzada no invasiva. No sustituye la consulta médica en caso de patologías dermatológicas activas.'
                  : 'Aviso Médico Institucional: Este protocolo describe pautas de investigación clínica y formulación magistral bajo supervisión facultativa. Los compuestos descritos requieren prescripción y control analítico previo.')
              : (isColwayProtocol
                  ? 'Institutional Disclaimer: This protocol outlines advanced non-invasive cellular cosmeceutical and nutricosmetic regimens. Does not substitute medical consultation for active dermatological pathologies.'
                  : 'Institutional Medical Disclaimer: This protocol outlines clinical research blueprints and compounding specifications under authorized medical supervision. Described compounds require prescription and preliminary diagnostic evaluation.')}
          </p>
          <div className="pds-footer-metadata" style={{ fontSize: '0.70rem', color: '#94a3b8', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <span>
              Document Ref: PROTO-{slug.toUpperCase()}-2026 • Rev {versionInfo.version} • {lang === 'es' ? 'Actualizado:' : 'Updated:'} {versionInfo.updatedAtDate} • Verified on Atlas Health Clinical Engine • {new Date().getFullYear()} ATLAS HEALTH Clinical Portal
            </span>
          </div>
        </footer>
      </div>

      {/* Persistent Google Cloud Console Protocol Sidebar (Desktop Sticky + Mobile Drawer) */}
      <ProtocolDetailSidebar 
        sections={tocSections} 
        lang={lang} 
        title={lang === 'es' ? 'Secciones del Protocolo' : 'Protocol Navigation'}
        protocol={protocol}
        slug={slug}
        activeSection={effectiveActiveSection}
        onSelectSection={handleSelectSection}
        hideFloatingTrigger={true}
        similarProtocols={similarProtocols}
        topicalAdjuncts={!isColwayProtocol ? (protocol?.topical_adjuncts?.length > 0 ? protocol.topical_adjuncts : (isHairProtocol ? [
          {
            product_slug: 'colway-strengthening-shampoo',
            product_name: 'Colway Strengthening Hair Shampoo',
            step: 'Step 1 — Scalp Prep',
            key_mechanisms: ['DHT clearance (Zinc PCA)', 'pH 4.5–5.5 optimization']
          },
          {
            product_slug: 'colway-strengthening-conditioner',
            product_name: 'Colway Strengthening Conditioner',
            step: 'Step 2 — Cortex Repair',
            key_mechanisms: ['Native collagen & Keratin shield', 'Anti-breakage']
          }
        ] : null)) : null}
        onOpenQrModal={() => setIsQrModalOpen(true)}
        onCopyLabRequisition={handleCopyLabRequisition}
      />
    </div>

        {/* ── Modal QR Code Dialog ── */}
        <ProtocolQrModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          publicUrl={publicUrl}
          displayName={displayName}
          protocolCode={protocolCode}
          t={t}
          copied={copied}
          onCopyUrl={handleCopyUrl}
        />
      </PublicPageShell>

      {/* Standardized Institutional GCP Footer */}
      <PublicUnifiedFooter lang={lang || 'en'} minimal={false} />

      {/* Non-Intrusive Institutional Inquiry Drawer */}
      <PublicInstitutionalInquiryDrawer
        isOpen={isInquiryDrawerOpen}
        onClose={() => setIsInquiryDrawerOpen(false)}
        contextType="protocol"
        initialEntity={{
          name: baseName,
          code: protocolCode,
          slug: slug,
          category: category
        }}
        lang={lang}
      />
    </div>
  );
}
