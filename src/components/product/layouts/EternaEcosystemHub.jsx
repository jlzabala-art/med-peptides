'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dna,
  Download,
  Droplets,
  ExternalLink,
  FileDown,
  FlaskConical,
  HelpCircle,
  Home,
  LayoutDashboard,
  Layers,
  Lock,
  Maximize2,
  Menu,
  MessageCircle,
  MessageSquare,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Table2,
  Tag,
  X,
} from 'lucide-react';
import PublicInstitutionalInquiryDrawer from '@/components/shared/PublicInstitutionalInquiryDrawer';
import CopyableId from '@/components/ui/CopyableId';
import DataTable from '@/components/ui/DataTable';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import { trackEvent } from '@/hooks/useAnalytics';
import {
  ETERNA_AGESCAN_BIOMARKERS,
  ETERNA_CATALOG,
  ETERNA_HUB_MODULES,
  ETERNA_LEGAL_ENTITY,
} from '@/data/eternaRegistry';
import EternaEcosystemInfographics from './EternaEcosystemInfographics';
import EternaFriendlySections from './EternaFriendlySections';
import EternaAtlasAiDrawer from './EternaAtlasAiDrawer';
import EternaB2bMockup from './EternaB2bMockup';
import EternaPricingSection from './EternaPricingSection';

const HERO_IMAGES = {
  ecosystem: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-unified-wellness-ecosystem.jpg',
  wearables: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-open-wearables-smart-rings.jpg',
  biomarkers: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-dna-vs-agescan-biomarkers.jpg',
  b2b: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-b2b-clinic-platform.jpg',
};

const MODULE_ICONS = {
  dna: Dna,
  proage: Activity,
  agescan: Droplets,
  microbiota: Sparkles,
  rings: Smartphone,
  '360': Calendar,
  b2b: Building2,
};

function getHeroImageForModule(modId) {
  if (modId === 'rings') return HERO_IMAGES.wearables;
  if (modId === 'proage' || modId === 'agescan' || modId === 'microbiota') return HERO_IMAGES.biomarkers;
  if (modId === 'b2b') return HERO_IMAGES.b2b;
  return HERO_IMAGES.ecosystem;
}

/**
 * EternaEcosystemHub
 * ─────────────────────────────────────────────────────────────────────────────
 * Isolated, visual-first Wellness & Longevity Hub at `/eterna`:
 *   - Desktop (`>= 960px`): Persistent sticky left sidebar (GCP / Atlas pattern)
 *   - Mobile (`< 960px`): Slide-over Modules drawer button
 *   - Dynamic 16:9 editorial hero photography matched to the active modality
 *   - Single top bar CTA (no duplicate Share/Request buttons)
 *   - Live Firestore SSOT via `productRepositoryServer` with registry fallback
 */
const BEST_FOR = {
  dna: {
    en: 'Best if you want a one-time genetic baseline for nutrition, sport & recovery.',
    es: 'Ideal si buscas una base genética única para nutrición, deporte y recuperación.',
  },
  proage: {
    en: 'Best if you want to track how fast 5 organ systems are aging over time.',
    es: 'Ideal para medir a qué ritmo evolucionan 5 sistemas orgánicos clave.',
  },
  agescan: {
    en: 'Best if you want a clear snapshot of 35 or 48 blood biomarkers today.',
    es: 'Ideal para ver una foto real hoy de 35 o 48 biomarcadores en sangre.',
  },
  microbiota: {
    en: 'Best if you want species-level gut insights with an anonymous sample.',
    es: 'Ideal para analizar tu flora intestinal especie a especie de forma anónima.',
  },
  rings: {
    en: 'Best if you want 24/7 sleep, pulse & SpO2 trends in a slim smart ring.',
    es: 'Ideal para seguir sueño, pulso y SpO2 24/7 desde un anillo ligero.',
  },
  '360': {
    en: 'Best if you want the full year: labs, DNA, gut, ring & 4 guided reviews.',
    es: 'Ideal para el año completo: analíticas, ADN, microbiota, anillo y 4 revisiones.',
  },
  b2b: {
    en: 'Best for clinics & coaches managing clients in one white-label dashboard.',
    es: 'Ideal para clínicas y coaches que siguen a clientes en un panel marca blanca.',
  },
};

const WHERE_BADGE = {
  dna: { type: 'home', en: '100% At Home', es: '100% en Casa' },
  microbiota: { type: 'home', en: '100% At Home', es: '100% en Casa' },
  rings: { type: 'home', en: '100% At Home', es: '100% en Casa' },
  proage: { type: 'lab', en: 'EU Partner Lab · 10 min', es: 'Lab UE · 10 min' },
  agescan: { type: 'lab', en: 'EU Partner Lab · 10 min', es: 'Lab UE · 10 min' },
  '360': { type: 'hybrid', en: 'Home Kits + 2 Lab Draws', es: 'Casa + 2 Analíticas UE' },
  b2b: { type: 'digital', en: 'Web Dashboard · Cloud', es: 'Panel Web · Nube' },
};

const SIMPLE_GLOSSARY = {
  FADS1: { en: 'Plant Omega-3 efficiency', es: 'Conversión Omega-3 vegetal' },
  ACTN3: { en: 'Power vs. endurance muscle', es: 'Fuerza vs. resistencia' },
  COL5A1: { en: 'Tendon & ligament resilience', es: 'Elasticidad de tendones' },
  FOXO3: { en: 'Longevity repair pathway', es: 'Ruta genética de longevidad' },
  CETP: { en: 'Healthy cholesterol balance', es: 'Equilibrio del colesterol' },
  COMT: { en: 'Stress & focus clearance', es: 'Gestión natural del estrés' },
  OXTR: { en: 'Social bonding & calm', es: 'Empatía y vínculo social' },
  ApoB: { en: 'Artery particle load', es: 'Salud arterial' },
  HbA1c: { en: '3-month average sugar', es: 'Media de azúcar (3 meses)' },
};

const MODULE_SIMPLE_SUBS = {
  dna: { en: 'Your fixed map', es: 'Tu mapa fijo' },
  proage: { en: 'Aging pace', es: 'Tu edad real' },
  agescan: { en: "Today's labs", es: 'Analítica hoy' },
  microbiota: { en: 'Gut balance', es: 'Tu intestino' },
  rings: { en: 'Sleep & pulse', es: 'Sueño y pulso' },
  '360': { en: 'All-in-one year', es: 'Todo en 1 año' },
  b2b: { en: 'For clinics', es: 'Para clínicas' },
};

const B2B_WORKFLOW_STEPS = [
  {
    id: 'clients',
    en: {
      label: 'Clients & Alerts',
      title: '1. Morning Client Triage & Alerts',
      desc: 'Review your full roster, spot priority alerts and open any patient profile in one click.',
    },
    es: {
      label: 'Clientes y Alertas',
      title: '1. Panel Matinal de Clientes y Alertas',
      desc: 'Revisa toda tu cartera, detecta alertas prioritarias y abre cualquier ficha en un clic.',
    },
  },
  {
    id: 'genetics',
    en: {
      label: 'Genetics',
      title: '2. Genetics (Lifetime Baseline)',
      desc: 'Inspect key SNPs and genetic wellness dispositions inside the patient profile.',
    },
    es: {
      label: 'Genética',
      title: '2. Genética (Base Permanente)',
      desc: 'Consulta variantes clave y predisposiciones de bienestar dentro de la ficha del paciente.',
    },
  },
  {
    id: 'labs',
    en: {
      label: 'Blood Labs',
      title: '3. Blood Labs vs. Previous Draw',
      desc: 'Compare lab ranges against optimal wellness targets and track deltas from the prior test.',
    },
    es: {
      label: 'Analíticas',
      title: '3. Analíticas vs. Prueba Anterior',
      desc: 'Compara el rango de laboratorio frente al rango óptimo y sigue la evolución respecto al control previo.',
    },
  },
  {
    id: 'sleep',
    en: {
      label: 'Sleep',
      title: '4. Sleep Architecture & Recovery',
      desc: 'Track sleep duration, deep/REM phases and nightly recovery trends synced from wearables.',
    },
    es: {
      label: 'Sueño',
      title: '4. Arquitectura del Sueño y Recuperación',
      desc: 'Analiza duración, fases profundo/REM y tendencias nocturnas sincronizadas desde el wearable.',
    },
  },
  {
    id: 'activity',
    en: {
      label: 'Activity',
      title: '5. Daily Activity & Load',
      desc: 'Monitor movement consistency, intensity zones and active minutes across the week.',
    },
    es: {
      label: 'Actividad',
      title: '5. Actividad Diaria y Carga',
      desc: 'Supervisa constancia de movimiento, zonas de intensidad y minutos activos de la semana.',
    },
  },
  {
    id: 'glucose',
    en: {
      label: 'Glucose (CGM)',
      title: '6. Continuous Glucose (CGM)',
      desc: 'Review glycemic variability, time-in-range and post-meal spikes in one unified tab.',
    },
    es: {
      label: 'Glucosa (CGM)',
      title: '6. Glucosa Continua (CGM)',
      desc: 'Revisa variabilidad glucémica, tiempo en rango y picos posprandiales en una sola pestaña.',
    },
  },
  {
    id: 'plans',
    en: {
      label: 'Plans',
      title: '7. Action Plans Pushed to Patient App',
      desc: 'Assign structured nutrition, sleep and exercise habits that sync straight to the client app.',
    },
    es: {
      label: 'Pautas',
      title: '7. Pautas Enviadas a la App del Paciente',
      desc: 'Asigna hábitos de nutrición, sueño y ejercicio que llegan directamente a la app del cliente.',
    },
  },
];

const VALID_VIEWS = new Set(['overview', 'app', 'wearables', 'compare', 'pricing', 'insights', 'module', 'faq']);

const GUIDED_JOURNEYS = {
  b2b: [
    { id: 'b2b-portal', type: 'module', target: 'b2b', en: 'Clinic Portal', es: 'Portal Clínico' },
    { id: 'b2b-wearables', type: 'view', target: 'wearables', en: 'Wearables (8)', es: 'Wearables (8)' },
    { id: 'b2b-compare', type: 'view', target: 'compare', en: '4-Layer Map', es: 'Mapa 4 Capas' },
    { id: 'b2b-insights', type: 'view', target: 'insights', en: 'Insights & Beta', es: 'Posts y Beta' },
  ],
  b2c: [
    { id: 'b2c-overview', type: 'view', target: 'overview', en: 'How it works', es: 'Cómo funciona' },
    { id: 'b2c-app', type: 'view', target: 'app', en: 'App & Daily', es: 'App y Día' },
    { id: 'b2c-kits', type: 'module', target: 'dna', en: 'Choose Kit', es: 'Elige tu Kit' },
    { id: 'b2c-faq', type: 'view', target: 'faq', en: 'FAQ (18+)', es: 'Dudas (18+)' },
  ],
};

export default function EternaEcosystemHub({
  initialView = 'overview',
  initialModule = 'dna',
  initialVariant = null,
  initialAudience = null,
  initialB2bStep = null,
  liveProducts = [],
  relatedPosts = [],
}) {
  const [lang, setLang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const [audience, setAudience] = useState(initialAudience === 'b2b' || initialAudience === 'b2c' ? initialAudience : null);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [ageScanFilter, setAgeScanFilter] = useState('all');
  const [insightsFilter, setInsightsFilter] = useState('all');
  const [pitchTab, setPitchTab] = useState('clinic');
  const [b2bStep, setB2bStep] = useState(() => {
    if (!initialB2bStep) return 0;
    const idx = B2B_WORKFLOW_STEPS.findIndex((s) => s.id === initialB2bStep);
    return idx >= 0 ? idx : 0;
  });
  const [isB2bZoomOpen, setIsB2bZoomOpen] = useState(false);
  const [quizHasWatch, setQuizHasWatch] = useState(null);
  const [quizGoal, setQuizGoal] = useState(null);

  const safeInitialView = VALID_VIEWS.has(initialView) ? initialView : 'overview';
  const [activeView, setActiveView] = useState(safeInitialView);

  const safeInitialMod = ETERNA_HUB_MODULES.some((m) => m.id === initialModule)
    ? initialModule
    : 'dna';
  const [activeModuleId, setActiveModuleId] = useState(safeInitialMod);
  const [selectedVariants, setSelectedVariants] = useState(() => {
    const defaults = {};
    for (const m of ETERNA_HUB_MODULES) {
      if (m.variants.length > 0) {
        defaults[m.id] =
          m.id === safeInitialMod && initialVariant && m.variants.some((v) => v.id === initialVariant)
            ? initialVariant
            : m.variants[0].id;
      }
    }
    return defaults;
  });

  const liveBySlug = useMemo(() => {
    const map = new Map();
    for (const p of Array.isArray(liveProducts) ? liveProducts : []) {
      if (p?.slug) map.set(p.slug, p);
      if (p?.id) map.set(p.id, p);
    }
    return map;
  }, [liveProducts]);

  const activeModule = useMemo(
    () => ETERNA_HUB_MODULES.find((m) => m.id === activeModuleId) || ETERNA_HUB_MODULES[0],
    [activeModuleId]
  );

  const activeVariantId = activeModule.variants.length > 0
    ? (selectedVariants[activeModule.id] || activeModule.variants[0].id)
    : null;

  const activeSlug = useMemo(() => {
    if (activeModule.variants.length > 0) {
      const hit = activeModule.variants.find((v) => v.id === activeVariantId);
      return hit?.slug || activeModule.defaultSlug;
    }
    return activeModule.defaultSlug;
  }, [activeModule, activeVariantId]);

  const fallbackEntry = useMemo(
    () => ETERNA_CATALOG.find((c) => c.slug === activeSlug) || ETERNA_CATALOG[0],
    [activeSlug]
  );
  const liveDoc = liveBySlug.get(activeSlug) || null;

  const view = useMemo(() => ({
    slug: activeSlug,
    canonicalName: liveDoc?.name || fallbackEntry.canonicalName,
    shortName: liveDoc?.shortName || fallbackEntry.shortName,
    categoryLabel: isEs ? fallbackEntry.categoryLabelEs : (liveDoc?.categoryLabel || fallbackEntry.categoryLabelEn),
    summary: isEs ? (liveDoc?.descriptionEs || fallbackEntry.summaryEs) : (liveDoc?.description || fallbackEntry.summaryEn),
    sampleType: isEs ? fallbackEntry.sampleTypeEs : (liveDoc?.sampleMatrix || fallbackEntry.sampleTypeEn),
    turnaround: isEs ? fallbackEntry.turnaroundEs : (liveDoc?.turnaround || fallbackEntry.turnaroundEn),
    markerCount: liveDoc?.markerCount || fallbackEntry.markerCount,
    labPartner: liveDoc?.labPartner || fallbackEntry.labPartner,
    featuredMarkers: fallbackEntry.featuredMarkers,
    steps: isEs ? fallbackEntry.stepsEs : fallbackEntry.stepsEn,
  }), [activeSlug, fallbackEntry, isEs, liveDoc]);

  const syncUrl = (nextView, modId = null, varId = null, nextAudience = audience) => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const params = new URLSearchParams();
    if (nextAudience === 'b2b' || nextAudience === 'b2c') {
      params.set('audience', nextAudience);
    }
    if (nextView === 'module' && modId) {
      params.set('module', modId);
      if (varId) params.set('variant', varId);
    } else if (nextView && nextView !== 'overview') {
      params.set('view', nextView);
    }
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `/eterna?${qs}` : '/eterna');
  };

  const goToJourneyStep = (step, nextAudience = audience) => {
    if (!step) return;
    if (step.type === 'module') {
      setActiveModuleId(step.target);
      setActiveView('module');
      trackEvent('eterna_module_select', { module_id: step.target, audience: nextAudience || 'none', lang });
      syncUrl('module', step.target, null, nextAudience);
    } else {
      setActiveView(step.target);
      trackEvent('eterna_view_change', { view: step.target, audience: nextAudience || 'none', lang });
      syncUrl(step.target, null, null, nextAudience);
    }
    setIsMobileMenuOpen(false);
    scrollToTop();
  };

  const activateAudience = (mode, autoJump = true) => {
    const safe = mode === 'b2b' || mode === 'b2c' ? mode : null;
    setAudience(safe);
    if (safe) {
      trackEvent('eterna_audience_select', { audience: safe, lang });
      if (autoJump) {
        const firstStep = GUIDED_JOURNEYS[safe][0];
        goToJourneyStep(firstStep, safe);
        return;
      }
    }
    syncUrl(activeView, activeView === 'module' ? activeModuleId : null, activeView === 'module' ? activeVariantId : null, safe);
  };

  const scrollToTop = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchView = (nextView) => {
    const safe = VALID_VIEWS.has(nextView) ? nextView : 'overview';
    setActiveView(safe);
    trackEvent('eterna_view_change', { view: safe, lang });
    syncUrl(safe, safe === 'module' ? activeModuleId : null, safe === 'module' ? activeVariantId : null);
    setIsMobileMenuOpen(false);
    scrollToTop();
  };

  const selectModule = (modId, varId = null, shouldScroll = true) => {
    const target = ETERNA_HUB_MODULES.find((m) => m.id === modId);
    if (!target) return;
    setActiveModuleId(target.id);
    const resolvedVar = varId && target.variants.some((v) => v.id === varId)
      ? varId
      : (target.variants.length > 0 ? (selectedVariants[target.id] || target.variants[0].id) : null);
    if (resolvedVar) {
      setSelectedVariants((prev) => ({ ...prev, [target.id]: resolvedVar }));
    }
    setActiveView('module');
    trackEvent('eterna_module_select', { module_id: target.id, variant_id: resolvedVar || '', lang });
    syncUrl('module', target.id, resolvedVar);
    setIsMobileMenuOpen(false);
    if (shouldScroll) scrollToTop();
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      const shareUrl = new URL(window.location.href);
      if (!shareUrl.searchParams.has('v')) shareUrl.searchParams.set('v', '7');
      await navigator.clipboard.writeText(shareUrl.toString());
      toast.success(isEs ? 'Enlace listo para compartir copiado' : 'Shareable link copied');
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Could not copy link');
    }
  };

  const handleWhatsAppShare = () => {
    if (typeof window === 'undefined') return;
    const shareUrl = new URL(window.location.href);
    if (!shareUrl.searchParams.has('v')) shareUrl.searchParams.set('v', '7');
    if (!shareUrl.searchParams.has('utm_source')) {
      shareUrl.searchParams.set('utm_source', 'whatsapp');
      shareUrl.searchParams.set('utm_medium', 'share');
      shareUrl.searchParams.set('utm_campaign', 'eterna_hub');
    }
    trackEvent('eterna_whatsapp_share', { view: activeView, module_id: activeModule.id, lang });
    const summaryUrl = `https://www.atlashealth-services.com/api/pdf/eterna-summary?lang=${isEs ? 'es' : 'en'}`;
    const text = isEs
      ? `Mira este resumen visual de ETERNA® (${view.canonicalName}):\n${shareUrl.toString()}\n\nPDF 1 página + QR:\n${summaryUrl}`
      : `Take a look at this ETERNA® Wellness overview (${view.canonicalName}):\n${shareUrl.toString()}\n\n1-page PDF + QR:\n${summaryUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const isAgeScan = activeModule.id === 'agescan';
  const isAgeScanAdvanced = activeSlug === 'eterna-agescan-advanced-panel';
  const heroImageUrl = getHeroImageForModule(activeModule.id);

  const wellnessFaqs = [
    {
      q: isEs ? '¿Es una prueba de diagnóstico médico?' : 'Is this a medical diagnostic test?',
      a: isEs
        ? 'No. Todos los módulos ETERNA® ofrecen información orientativa de bienestar, prevención y autoconocimiento para mayores de 18 años. No sustituyen el diagnóstico ni la consulta médica.'
        : 'No. Every ETERNA® module provides informational wellness, prevention, and self-knowledge insights for adults (18+). They do not diagnose conditions or replace medical care.',
    },
    {
      q: isEs ? '¿Qué se hace en casa y qué requiere laboratorio presencial?' : 'What is done at home vs. at a partner lab?',
      a: isEs
        ? 'El test de ADN (saliva), microbiota (heces) y los anillos inteligentes se usan desde casa. Solo AgeScan (35/48 biomarcadores) requiere extracción presencial en laboratorio colaborador.'
        : 'DNA (saliva), gut microbiota (stool), and smart rings are completed from home. Only AgeScan (35/48 blood biomarkers) requires an in-person blood draw at a partner lab.',
    },
    {
      q: isEs ? '¿Cómo se protegen mis datos personales?' : 'How is my personal data protected?',
      a: isEs
        ? 'Las muestras viajan con código anónimo/seudonimizado sin tu nombre bajo cumplimiento GDPR / LOPDGDD (UE).'
        : 'Samples travel with an anonymous/pseudonymized code (no personal name) to EU partner labs under GDPR / LOPDGDD standards.',
    },
    {
      q: isEs ? '¿El anillo inteligente es un dispositivo médico?' : 'Is the smart ring a medical device?',
      a: isEs
        ? 'No. Es un wearable de bienestar diseñado para seguir tendencias de sueño, pulso en reposo, SpO2 y actividad diaria.'
        : 'No. It is a wellness wearable designed to track daily sleep, resting pulse, SpO2, and activity trends.',
    },
    {
      q: isEs ? '¿Puedo usar mi Garmin, Oura o Apple Watch?' : 'Can I keep my Garmin, Oura, or Apple Watch?',
      a: isEs
        ? 'Sí. ETERNA® sincroniza directamente con Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings y Dexcom (beta).'
        : 'Yes. ETERNA® syncs directly with Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings, and Dexcom CGM (beta).',
    },
  ];

  const renderSidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.05rem' }}>
      {/* Audience Guided Journey Switcher */}
      <div
        role="group"
        aria-label={isEs ? 'Elegir recorrido' : 'Choose guided journey'}
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4px',
          backgroundColor: '#f1f5f9',
          border: '1px solid #e2e8f0',
          borderRadius: '9px',
          padding: '3px',
        }}
      >
        {[
          { id: 'b2b', en: 'Clinics B2B', es: 'Clínicas B2B' },
          { id: 'b2c', en: 'Individual', es: 'Individual' },
        ].map((item) => {
          const active = audience === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => activateAudience(item.id, true)}
              style={{
                border: 'none',
                borderRadius: '6px',
                padding: '6px 6px',
                fontSize: '0.72rem',
                fontWeight: active ? 800 : 600,
                cursor: 'pointer',
                backgroundColor: active ? '#003666' : 'transparent',
                color: active ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap',
              }}
            >
              {isEs ? item.es : item.en}
            </button>
          );
        })}
      </div>

      {audience !== 'b2c' && (
        <div>
          <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 10px 6px' }}>
            {audience === 'b2b'
              ? (isEs ? 'ESPACIO CLÍNICA · B2B' : 'CLINIC WORKSPACE · B2B')
              : (isEs ? 'Para Clínicas · B2B' : 'For Clinics · B2B')}
          </div>
          <button
            type="button"
            onClick={() => selectModule('b2b')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '10px 10px',
              borderRadius: '8px',
              border: activeView === 'module' && activeModule.id === 'b2b' ? '1px solid #0284c7' : '1px solid #bae6fd',
              backgroundColor: activeView === 'module' && activeModule.id === 'b2b' ? '#e0f2fe' : '#f0f9ff',
              color: '#003666',
              fontSize: '0.83rem',
              fontWeight: 800,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Building2 size={16} color="#0284c7" style={{ flexShrink: 0 }} />
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
              <span style={{ lineHeight: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                <span>{isEs ? 'Plataforma Clínica' : 'Clinic Platform'}</span>
                <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #7dd3fc', borderRadius: '999px', padding: '1px 5px', letterSpacing: '0.03em' }}>
                  BETA
                </span>
              </span>
              <span style={{ fontSize: '0.67rem', fontWeight: 500, color: '#0369a1', lineHeight: 1.2, marginTop: '2px' }}>
                {isEs ? 'Flujo real 7 pasos · Gratis ene 2027' : '7-step workflow · Free until Jan 2027'}
              </span>
            </span>
          </button>
        </div>
      )}

      <div>
        <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 10px 6px' }}>
          {audience === 'b2b'
            ? (isEs ? 'Recursos B2B' : 'Clinic Resources')
            : audience === 'b2c'
              ? (isEs ? 'Tu recorrido de bienestar' : 'Your Wellness Journey')
              : (isEs ? 'Resumen visual' : 'Visual Overview')}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {(audience === 'b2b'
            ? [
                { id: 'wearables', icon: Smartphone, label: isEs ? 'Wearables abiertos (8)' : 'Open Wearables (8)' },
                { id: 'compare', icon: Table2, label: isEs ? 'Arquitectura 4 Capas' : '4-Layer Architecture' },
                { id: 'insights', icon: BookOpen, label: isEs ? 'Artículos B2B y Posts' : 'B2B Insights & Posts', count: relatedPosts.length > 0 ? relatedPosts.length : null },
                { id: 'faq', icon: HelpCircle, label: isEs ? 'RGPD y Marca Blanca' : 'GDPR & White-Label FAQ' },
              ]
            : audience === 'b2c'
              ? [
                  { id: 'overview', icon: Layers, label: isEs ? 'Inicio (Simple)' : 'Start Here' },
                  { id: 'app', icon: LayoutDashboard, label: isEs ? 'App y Día a Día' : 'App & Daily Flow' },
                  { id: 'wearables', icon: Smartphone, label: isEs ? 'Wearables (8 + Anillos)' : 'Wearables (8 + Rings)' },
                  { id: 'faq', icon: HelpCircle, label: isEs ? 'Dudas frecuentes (18+)' : 'FAQ (18+ Wellness)' },
                ]
              : [
                  { id: 'overview', icon: Layers, label: isEs ? 'Inicio (Simple)' : 'Start Here' },
                  { id: 'app', icon: LayoutDashboard, label: isEs ? 'App y Panel Web' : 'App & Dashboard' },
                  { id: 'wearables', icon: Smartphone, label: isEs ? 'Wearables (8 logos)' : 'Wearables (8)' },
                  { id: 'compare', icon: Table2, label: isEs ? 'Comparar y Mapa' : 'Compare & Map' },
                  { id: 'insights', icon: BookOpen, label: isEs ? 'Artículos y Posts' : 'Insights & Posts', count: relatedPosts.length > 0 ? relatedPosts.length : null },
                  { id: 'faq', icon: HelpCircle, label: isEs ? 'Preguntas frecuentes' : 'Wellness FAQ (18+)' },
                ]
          ).map((nav) => {
            const isActive = activeView === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => switchView(nav.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: isActive ? '1px solid #bfdbfe' : '1px solid transparent',
                  backgroundColor: isActive ? '#eff6ff' : 'transparent',
                  color: isActive ? '#003666' : '#334155',
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 800 : 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <nav.icon size={15} color={isActive ? '#003666' : '#0284c7'} style={{ flexShrink: 0 }} />
                  <span>{nav.label}</span>
                </span>
                {nav.count ? (
                  <span style={{ fontSize: '0.66rem', fontWeight: 700, color: isActive ? '#003666' : '#475569', backgroundColor: isActive ? '#dbeafe' : '#f1f5f9', borderRadius: '999px', padding: '1px 7px', flexShrink: 0 }}>
                    {nav.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Standalone Pricing Section in Sidebar (B2B & B2C) */}
      <div>
        <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 10px 6px' }}>
          {isEs ? 'Precios y Planes' : 'Pricing & Plans'}
        </div>
        <button
          type="button"
          onClick={() => switchView('pricing')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '9px 10px',
            borderRadius: '8px',
            border: activeView === 'pricing' ? '1px solid #0d9488' : '1px solid #99f6e4',
            backgroundColor: activeView === 'pricing' ? '#ccfbf1' : '#f0fdfa',
            color: '#115e59',
            fontSize: '0.82rem',
            fontWeight: 800,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <Tag size={15} color="#0f766e" style={{ flexShrink: 0 }} />
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
            <span style={{ lineHeight: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
              <span>{isEs ? 'Precios (EUR/AED)' : 'Pricing (EUR/AED)'}</span>
              {audience === 'b2b' && (
                <span style={{ fontSize: '0.56rem', fontWeight: 800, color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '999px', padding: '1px 5px', letterSpacing: '0.03em' }}>
                  BETA €0
                </span>
              )}
            </span>
            <span style={{ fontSize: '0.66rem', fontWeight: 500, color: '#0f766e', lineHeight: 1.2, marginTop: '2px' }}>
              {audience === 'b2b'
                ? 'Free €0 · Starter €39 · Growth €199'
                : audience === 'b2c'
                  ? (isEs ? 'Desde €54 · GEN age €199' : 'From €54 · GEN age €199')
                  : (isEs ? 'Planes B2B y B2C en EUR / AED' : 'B2B & B2C plans in EUR / AED')}
            </span>
          </span>
        </button>
      </div>

      <div>
        <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 10px 6px' }}>
          {audience === 'b2b'
            ? (isEs ? 'Tests que prescriben (6)' : 'Tests You Prescribe (6)')
            : audience === 'b2c'
              ? (isEs ? 'Elige tu Kit (6)' : 'Choose Your Kit (6)')
              : (isEs ? 'Pruebas y Kits (6)' : 'Tests & Kits (6)')}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {ETERNA_HUB_MODULES.filter((mod) => mod.id !== 'b2b').map((mod) => {
            const Icon = MODULE_ICONS[mod.id] || Dna;
            const isActive = activeView === 'module' && mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => selectModule(mod.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  border: isActive ? '1px solid #bfdbfe' : '1px solid transparent',
                  backgroundColor: isActive ? '#eff6ff' : 'transparent',
                  color: isActive ? '#003666' : '#334155',
                  fontSize: '0.83rem',
                  fontWeight: isActive ? 800 : 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={15} color={isActive ? '#003666' : '#64748b'} style={{ flexShrink: 0 }} />
                <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                  <span style={{ lineHeight: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                    <span>{isEs ? mod.labelEs : mod.labelEn}</span>
                    {mod.id === 'b2b' && (
                      <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '999px', padding: '1px 5px', letterSpacing: '0.03em' }}>
                        BETA
                      </span>
                    )}
                  </span>
                  {MODULE_SIMPLE_SUBS[mod.id] && (
                    <span style={{ fontSize: '0.67rem', fontWeight: 500, color: isActive ? '#0369a1' : '#64748b', lineHeight: 1.2, marginTop: '1px' }}>
                      {isEs ? MODULE_SIMPLE_SUBS[mod.id].es : MODULE_SIMPLE_SUBS[mod.id].en}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {audience === 'b2c' && (
        <button
          type="button"
          onClick={() => activateAudience('b2b', true)}
          style={{
            border: 'none',
            background: 'transparent',
            color: '#0284c7',
            fontSize: '0.73rem',
            fontWeight: 700,
            cursor: 'pointer',
            textAlign: 'left',
            padding: '2px 10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Building2 size={13} />
          <span>{isEs ? '¿Eres una clínica? Modo B2B →' : 'Are you a clinic? Switch to B2B →'}</span>
        </button>
      )}

      <div style={{ marginTop: '4px', padding: '10px 12px', borderRadius: '8px', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', fontSize: '0.73rem', color: '#115e59', lineHeight: 1.4 }}>
        <div style={{ fontWeight: 800, marginBottom: '2px' }}>18+ Wellness Only</div>
        <div>{isEs ? 'Datos seudonimizados bajo GDPR (UE). No diagnóstico.' : 'Pseudonymized GDPR (EU) flow. Not a medical diagnosis.'}</div>
      </div>

      <a
        href={`/api/pdf/eterna-summary?lang=${isEs ? 'es' : 'en'}`}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          minHeight: '38px',
          padding: '0 10px',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          backgroundColor: '#f8fafc',
          color: '#003666',
          fontSize: '0.78rem',
          fontWeight: 750,
          textDecoration: 'none',
        }}
      >
        <FileDown size={14} />
        <span>{isEs ? 'Resumen PDF (1 pág. + QR)' : '1-Page PDF + QR'}</span>
      </a>
    </div>
  );

  const renderNextStep = (label, onClick) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <button
        type="button"
        onClick={onClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          minHeight: '40px',
          padding: '0 16px',
          borderRadius: '999px',
          border: '1px solid #bfdbfe',
          backgroundColor: '#eff6ff',
          color: '#003666',
          fontSize: '0.82rem',
          fontWeight: 750,
          cursor: 'pointer',
        }}
      >
        <span>{label}</span>
        <ArrowRight size={15} />
      </button>
    </div>
  );

  const bestForCopy = BEST_FOR[activeModule.id] || BEST_FOR.dna;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        .eterna-shell {
          width: 100%;
          margin: 0;
          padding: 0;
          display: grid;
          grid-template-columns: 260px minmax(0, 1fr);
          align-items: start;
          flex: 1;
        }
        .eterna-sidebar {
          position: sticky;
          top: 56px;
          background: #ffffff;
          border-right: 1px solid #dadce0;
          min-height: calc(100vh - 56px);
          max-height: calc(100vh - 56px);
          overflow-y: auto;
          padding: 16px 12px 24px;
        }
        .eterna-main {
          display: flex;
          flex-direction: column;
          gap: 1.15rem;
          min-width: 0;
          width: 100%;
          max-width: 1180px;
          padding: 1.25rem 1.75rem 3rem;
        }
        .eterna-mobile-menu-btn {
          display: none;
        }
        .eterna-mobile-subbar {
          display: none;
        }
        .eterna-hide-xs {
          display: inline;
        }
        .eterna-hide-xs-flex {
          display: inline-flex;
        }
        .eterna-show-xs {
          display: none;
        }
        @media (max-width: 960px) {
          .eterna-shell {
            grid-template-columns: minmax(0, 1fr);
          }
          .eterna-sidebar {
            display: none;
          }
          .eterna-main {
            padding: 0.9rem 0.85rem 3rem;
          }
          .eterna-mobile-menu-btn {
            display: inline-flex;
          }
          .eterna-mobile-subbar {
            display: flex;
          }
        }
        @media (max-width: 640px) {
          .eterna-hide-xs {
            display: none;
          }
          .eterna-hide-xs-flex {
            display: none !important;
          }
          .eterna-show-xs {
            display: inline;
          }
        }
      `}</style>

      {/* Isolated Sticky Top Bar — single clean set of actions */}
      <nav
        aria-label="ETERNA Wellness Navigation"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: '#00274c',
          color: '#ffffff',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          padding: '0 1rem',
        }}
      >
        <div
          style={{
            width: '100%',
            minHeight: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexShrink: 0 }}>
            <button
              type="button"
              className="eterna-mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open modules menu"
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                flexShrink: 0,
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.28)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              <Menu size={17} />
            </button>
            <Dna size={18} color="#7dd3fc" style={{ flexShrink: 0 }} />
            <span style={{ fontWeight: 800, fontSize: '0.96rem', whiteSpace: 'nowrap' }}>
              ETERNA® <span className="eterna-hide-xs" style={{ color: '#7dd3fc', fontWeight: 600 }}>Wellness</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <div style={{ display: 'inline-flex', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: '6px', padding: '2px' }}>
              {['en', 'es'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  style={{
                    minHeight: '28px',
                    padding: '0 8px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: lang === code ? '#0284c7' : 'transparent',
                    color: '#ffffff',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsAiOpen(true)}
              aria-label="Atlas AI"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                minHeight: '34px',
                padding: '0 9px',
                borderRadius: '6px',
                border: '1px solid rgba(196,181,253,0.45)',
                backgroundColor: 'rgba(124,58,237,0.22)',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Sparkles size={13} />
              <span className="eterna-hide-xs">Atlas AI</span>
            </button>
            <button
              type="button"
              className="eterna-hide-xs-flex"
              onClick={handleWhatsAppShare}
              aria-label="WhatsApp"
              style={{
                alignItems: 'center',
                gap: '5px',
                minHeight: '34px',
                padding: '0 9px',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.28)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <MessageCircle size={13} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              className="eterna-hide-xs-flex"
              onClick={handleCopyShareLink}
              aria-label={isEs ? 'Compartir' : 'Share'}
              style={{
                alignItems: 'center',
                gap: '5px',
                minHeight: '34px',
                padding: '0 10px',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.28)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Share2 size={13} />
              <span>{isEs ? 'Compartir' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsInquiryOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: '34px',
                padding: '0 11px',
                borderRadius: '6px',
                border: '1px solid #38bdf8',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span className="eterna-hide-xs">{isEs ? 'Solicitar Info' : 'Request Info'}</span>
              <span className="eterna-show-xs">Info</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Google Cloud UX Mobile Contextual Section Bar (<960px) */}
      <button
        type="button"
        className="eterna-mobile-subbar"
        onClick={() => setIsMobileMenuOpen(true)}
        style={{
          width: '100%',
          minHeight: '44px',
          padding: '0 14px',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          border: 'none',
          borderBottom: '1px solid #dadce0',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{ fontSize: '0.82rem', fontWeight: 750, color: '#003666', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {activeView === 'overview'
            ? (isEs ? 'Inicio (Simple)' : 'Start Here')
            : activeView === 'app'
              ? (isEs ? 'App y Panel Web' : 'App & Dashboard')
              : activeView === 'wearables'
                ? (isEs ? 'Wearables (8 logos)' : 'Wearables (8)')
                : activeView === 'compare'
                  ? (isEs ? 'Comparar y Mapa' : 'Compare & Map')
                  : activeView === 'pricing'
                    ? (isEs ? 'Precios (EUR/AED)' : 'Pricing (EUR/AED)')
                    : activeView === 'insights'
                    ? (isEs ? 'Artículos y Posts' : 'Insights & Posts')
                    : activeView === 'faq'
                    ? (isEs ? 'Preguntas frecuentes' : 'Wellness FAQ (18+)')
                    : (isEs ? activeModule.labelEs : activeModule.labelEn)}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, color: '#0284c7', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '999px', padding: '3px 9px', flexShrink: 0 }}>
          <span>{isEs ? 'Secciones' : 'Sections'}</span>
          <ChevronDown size={13} />
        </span>
      </button>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 60, backgroundColor: 'rgba(15,23,42,0.52)', display: 'flex' }}
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            style={{ width: '300px', maxWidth: '86vw', height: '100%', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 32px rgba(0,0,0,0.22)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '10px 10px 10px 16px', backgroundColor: '#00274c', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: '0.94rem' }}>ETERNA® Navigation</span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                style={{ minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#ffffff' }}
              >
                <X size={19} />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px' }}>
              {renderSidebarContent()}
            </div>
            <div style={{ padding: '10px 12px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleWhatsAppShare();
                }}
                style={{ minHeight: '38px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#0f766e', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <MessageCircle size={14} />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleCopyShareLink();
                }}
                style={{ minHeight: '38px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#003666', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Share2 size={14} />
                <span>{isEs ? 'Compartir' : 'Share'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Docked Left Rail + Content Shell */}
      <div className="eterna-shell">
        <aside className="eterna-sidebar">{renderSidebarContent()}</aside>

        <main className="eterna-main">
          {audience && GUIDED_JOURNEYS[audience] && (() => {
            const steps = GUIDED_JOURNEYS[audience];
            const foundIdx = steps.findIndex((s) =>
              s.type === 'module'
                ? activeView === 'module' && (audience === 'b2c' ? activeModuleId !== 'b2b' : activeModuleId === s.target)
                : activeView === s.target
            );
            const currentIdx = foundIdx >= 0 ? foundIdx : 0;
            const prevStep = currentIdx > 0 ? steps[currentIdx - 1] : null;
            const nextStep = currentIdx < steps.length - 1 ? steps[currentIdx + 1] : null;
            return (
              <nav
                aria-label={audience === 'b2b' ? (isEs ? 'Recorrido Clínicas B2B' : 'B2B Clinic Journey') : (isEs ? 'Recorrido Individual B2C' : 'Individual B2C Journey')}
                style={{
                  backgroundColor: audience === 'b2b' ? '#f0f9ff' : '#f8fafc',
                  border: audience === 'b2b' ? '1px solid #bae6fd' : '1px solid #dadce0',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#003666', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '2px 8px', whiteSpace: 'nowrap' }}>
                    {audience === 'b2b' ? (isEs ? 'RECORRIDO B2B' : 'B2B JOURNEY') : (isEs ? 'RECORRIDO INDIVIDUAL' : 'INDIVIDUAL JOURNEY')} · {currentIdx + 1}/{steps.length}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto' }}>
                    {steps.map((s, idx) => {
                      const active = idx === currentIdx;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => goToJourneyStep(s, audience)}
                          style={{
                            border: 'none',
                            borderRadius: '999px',
                            padding: '3px 9px',
                            fontSize: '0.72rem',
                            fontWeight: active ? 750 : 500,
                            backgroundColor: active ? '#003666' : 'transparent',
                            color: active ? '#ffffff' : '#475569',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {idx + 1}. {isEs ? s.es : s.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {prevStep && (
                    <button
                      type="button"
                      onClick={() => goToJourneyStep(prevStep, audience)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '4px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <ChevronLeft size={13} />
                      {isEs ? 'Atrás' : 'Back'}
                    </button>
                  )}
                  {nextStep && (
                    <button
                      type="button"
                      onClick={() => goToJourneyStep(nextStep, audience)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '4px 10px', borderRadius: '7px', border: 'none', backgroundColor: '#003666', color: '#ffffff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {isEs ? nextStep.es : nextStep.en}
                      <ChevronRight size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={isEs ? 'Salir del recorrido guiado' : 'Exit guided journey'}
                    onClick={() => activateAudience(null, false)}
                    style={{ width: '26px', height: '26px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#64748b', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <X size={13} />
                  </button>
                </div>
              </nav>
            );
          })()}
          {/* Visual Editorial Hero Banner — shown on Overview and Modality views */}
          {(activeView === 'overview' || activeView === 'module') && (
            <section
              style={{
                position: 'relative',
                borderRadius: '14px',
                overflow: 'hidden',
                minHeight: activeView === 'overview' ? '220px' : '200px',
                display: 'flex',
                alignItems: 'flex-end',
                border: '1px solid #cbd5e1',
                boxShadow: '0 4px 18px rgba(0, 54, 102, 0.08)',
                backgroundColor: '#00274c',
              }}
            >
              <img
                src={activeView === 'overview' ? HERO_IMAGES.ecosystem : heroImageUrl}
                alt={activeView === 'overview' ? 'ETERNA Wellness Ecosystem' : view.canonicalName}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(0,39,76,0.18) 0%, rgba(0,39,76,0.84) 100%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 1, padding: '1.35rem 1.5rem', color: '#ffffff', maxWidth: '720px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(13,148,136,0.9)', color: '#ffffff', fontSize: '0.68rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {activeView === 'overview'
                    ? (isEs ? 'Bienestar Preventivo · Solo Informativo (18+)' : 'Preventive Wellness · Informational Only (18+)')
                    : view.categoryLabel}
                </div>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.8vw, 1.95rem)', fontWeight: 850, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
                  {activeView === 'overview'
                    ? (isEs
                        ? 'Deja de acumular PDFs sueltos. Mira tu energía y tu sueño en una sola app.'
                        : 'Stop collecting scattered PDFs. See your energy & sleep in one clear app.')
                    : activeModule.id === 'b2b'
                      ? (isEs
                          ? 'Convierte cada consulta puntual en seguimiento anual — sin más horas de gestión.'
                          : 'Turn one-off visits into year-round client retention — without extra admin hours.')
                      : view.canonicalName}
                </h1>
                <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'rgba(255,255,255,0.92)', lineHeight: 1.45 }}>
                  {activeView === 'overview'
                    ? (isEs
                        ? 'Conserva tu reloj actual, añade 1–3 pruebas sencillas y descubre qué hábitos te dan más resultado este mes (18+).'
                        : 'Keep your current watch, add 1–3 simple tests, and see which habits move the needle this month (18+).')
                    : activeModule.id === 'b2b'
                      ? (isEs
                          ? 'Ahorra 15–20 min por revisión con un panel claro en marca blanca: 7 vistas, 8 wearables y Beta gratuita hasta el 31 ene 2027.'
                          : 'Save 15–20 min per review with one white-label dashboard: 7 patient views, 8 wearables & free Clinic Beta until 31 Jan 2027.')
                      : view.summary}
                </p>
                {activeView === 'overview' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={() => switchView('app')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        minHeight: '36px',
                        padding: '0 14px',
                        borderRadius: '999px',
                        border: '1px solid #38bdf8',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        fontSize: '0.78rem',
                        fontWeight: 750,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{isEs ? 'Ver cómo es la App' : 'See the App'}</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => selectModule('b2b')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        minHeight: '36px',
                        padding: '0 14px',
                        borderRadius: '999px',
                        border: '1px solid rgba(255,255,255,0.42)',
                        backgroundColor: 'rgba(255,255,255,0.14)',
                        color: '#ffffff',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Building2 size={14} />
                      <span>{isEs ? 'Para Clínicas (B2B)' : 'For Clinics (B2B)'}</span>
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VIEW: OVERVIEW (B2B-first audience split + Simple equation + Before/After + 3 Steps + 2-click helper + Seals) */}
          {activeView === 'overview' && (
            <>
              {/* Dual-Audience Quick Entry: Clinics (Primary B2B) vs Individual */}
              <section
                aria-label={isEs ? 'Selecciona tu perfil' : 'Choose your profile'}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => activateAudience('b2b', true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #0284c7',
                    backgroundColor: '#f0f9ff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#003666', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Building2 size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#003666', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span>{isEs ? 'Soy Clínica / Profesional (B2B)' : 'Clinics & Professionals (B2B)'}</span>
                        <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #7dd3fc', borderRadius: '999px', padding: '1px 5px' }}>
                          BETA
                        </span>
                      </span>
                      <span style={{ fontSize: '0.74rem', color: '#334155' }}>
                        {isEs ? 'Ver recorrido real de 7 pasos · Gratis hasta 31 ene 2027' : 'View live 7-step workflow · Free until 31 Jan 2027'}
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                </button>
                <button
                  type="button"
                  onClick={() => activateAudience('b2c', true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #dadce0',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#003666', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Smartphone size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a' }}>
                        {isEs ? 'Bienestar Individual (18+)' : 'Individual Wellness (18+)'}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: '#475569' }}>
                        {isEs ? 'Explora la app, wearables y kits en casa' : 'Explore the app, wearables & home kits'}
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={16} color="#64748b" style={{ flexShrink: 0 }} />
                </button>
              </section>

              {/* 1-line "In 10 Seconds" Visual Equation */}
              <section
                style={{
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 750,
                  color: '#003666',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Smartphone size={15} color="#0284c7" />
                  {isEs ? 'Tu reloj o anillo' : 'Your watch'}
                </span>
                <span style={{ color: '#0284c7', fontWeight: 900 }}>+</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <FlaskConical size={15} color="#0d9488" />
                  {isEs ? '1–3 tests simples' : '1–3 simple tests'}
                </span>
                <span style={{ color: '#0284c7', fontWeight: 900 }}>=</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0f766e' }}>
                  <Sparkles size={15} color="#0f766e" />
                  {isEs ? '1 app clara' : '1 clear app'}
                </span>
              </section>

              <EternaEcosystemInfographics lang={lang} section="beforeAfter" />
              <EternaEcosystemInfographics lang={lang} section="flow" />

              {/* 2-Click Beginner Recommendation Helper */}
              <section
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {isEs ? '¿Por dónde empiezo? (2 clics)' : 'Where Should I Start? (2 Clicks)'}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                      {isEs ? '1. ¿Ya usas reloj o anillo?' : '1. Do you wear a watch or ring?'}
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {[
                        { val: true, label: isEs ? 'Sí, ya tengo' : 'Yes, I do' },
                        { val: false, label: isEs ? 'No todavía' : 'Not yet' },
                      ].map((opt) => {
                        const active = quizHasWatch === opt.val;
                        return (
                          <button
                            key={String(opt.val)}
                            type="button"
                            onClick={() => setQuizHasWatch(opt.val)}
                            style={{
                              minHeight: '34px',
                              padding: '0 12px',
                              borderRadius: '999px',
                              border: active ? '1px solid #0284c7' : '1px solid #cbd5e1',
                              backgroundColor: active ? '#e0f2fe' : '#f8fafc',
                              color: active ? '#0369a1' : '#334155',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                      {isEs ? '2. ¿Qué te interesa más?' : '2. What matters most today?'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {[
                        { val: 'sleep', label: isEs ? 'Sueño / energía' : 'Sleep / energy' },
                        { val: 'labs', label: isEs ? 'Analítica hoy' : 'Blood labs' },
                        { val: 'dna', label: isEs ? 'Mi ADN' : 'My DNA' },
                        { val: 'all', label: isEs ? 'Todo (1 año)' : 'Full year' },
                      ].map((opt) => {
                        const active = quizGoal === opt.val;
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setQuizGoal(opt.val)}
                            style={{
                              minHeight: '34px',
                              padding: '0 11px',
                              borderRadius: '999px',
                              border: active ? '1px solid #0d9488' : '1px solid #cbd5e1',
                              backgroundColor: active ? '#f0fdfa' : '#f8fafc',
                              color: active ? '#0f766e' : '#334155',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {quizHasWatch !== null && quizGoal && (() => {
                  const rec = quizGoal === 'all'
                    ? { mod: '360', varId: null, name: 'ETERNAi 360 (1 Year)', why: isEs ? 'Incluye ADN, sangre, microbiota, anillo y 4 revisiones.' : 'Includes DNA, blood, gut, ring & 4 guided reviews.' }
                    : quizGoal === 'labs'
                      ? { mod: 'agescan', varId: '48', name: 'AgeScan 48', why: isEs ? 'Foto completa actual de 48 biomarcadores en sangre.' : 'Complete 48-biomarker blood snapshot today.' }
                      : quizGoal === 'dna'
                        ? { mod: 'dna', varId: 'gen-age', name: 'GEN age (DNA)', why: isEs ? 'Test único de saliva en casa (~700k variantes).' : 'One-time at-home saliva test (~700k variants).' }
                        : quizHasWatch
                          ? { mod: 'wearables', varId: null, isView: true, name: isEs ? 'Conecta tu reloj actual' : 'Sync your current watch', why: isEs ? 'Compatible con Garmin, Oura, Apple Health, Fitbit y más.' : 'Works with Garmin, Oura, Apple Health, Fitbit & more.' }
                          : { mod: 'rings', varId: 'health', name: 'ETERNA Health Ring', why: isEs ? 'Anillo ligero 7 mm sin micrófono (en stock).' : 'Slim 7 mm ring, no mic (in stock).' };
                  return (
                    <div style={{ backgroundColor: '#f0fdfa', border: '1.5px solid #5eead4', borderRadius: '9px', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase' }}>
                          {isEs ? 'Tu mejor primer paso' : 'Recommended first step'}
                        </div>
                        <div style={{ fontSize: '0.90rem', fontWeight: 800, color: '#003666' }}>{rec.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#115e59' }}>{rec.why}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (rec.isView ? switchView(rec.mod) : selectModule(rec.mod, rec.varId))}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          minHeight: '34px',
                          padding: '0 13px',
                          borderRadius: '999px',
                          border: 'none',
                          backgroundColor: '#003666',
                          color: '#ffffff',
                          fontSize: '0.76rem',
                          fontWeight: 750,
                          cursor: 'pointer',
                        }}
                      >
                        <span>{isEs ? 'Ver detalle' : 'Open details'}</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  );
                })()}
              </section>

              {/* Compact B2B / Clinics Highlight Strip */}
              <button
                type="button"
                onClick={() => selectModule('b2b')}
                style={{
                  width: '100%',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '11px 15px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', fontSize: '0.82rem', color: '#003666', fontWeight: 700 }}>
                  <Building2 size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                  <span>
                    {isEs
                      ? '¿Eres clínica, médico o coach? Plataforma B2B Marca Blanca · Beta gratis hasta 31 ene 2027'
                      : 'Clinic, physician, or coach? White-label B2B Platform · Free Beta until 31 Jan 2027'}
                  </span>
                </span>
                <ArrowRight size={15} color="#0284c7" style={{ flexShrink: 0 }} />
              </button>

              {/* 3 Simple Starting Paths (reduce B2C choice fatigue across 6 kits) */}
              <section
                aria-label={isEs ? '3 rutas simples para empezar' : '3 simple ways to start'}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <strong style={{ fontSize: '0.92rem', color: '#003666' }}>
                    {isEs ? '3 formas simples de empezar (elige tu nivel)' : '3 simple ways to start (pick your level)'}
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: '#5f6368' }}>
                    {isEs ? 'Todas funcionan con tu reloj o anillo actual. Pulsa cualquiera para ver el detalle.' : 'Every option works with your current watch or ring. Tap one to inspect details.'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  {[
                    {
                      tag: isEs ? 'PASO 1 RECOMENDADO · €199' : 'RECOMMENDED FIRST STEP · €199',
                      title: 'GEN age (DNA)',
                      desc: isEs ? 'Test de saliva una sola vez en la vida (~700k variantes).' : 'Once-in-a-lifetime saliva baseline (~700k variants).',
                      mod: 'dna',
                      varId: 'gen-age',
                      accent: '#0284c7',
                      highlight: true,
                    },
                    {
                      tag: isEs ? 'AÑADE SANGRE · DESDE €54' : 'ADD BLOOD SNAPSHOT · FROM €54',
                      title: 'AgeScan (35 / 48)',
                      desc: isEs ? 'Analítica completa para medir cómo evolucionan tus hábitos.' : 'Blood panel to track how your habits perform over time.',
                      mod: 'agescan',
                      varId: '48',
                      accent: '#64748b',
                      highlight: false,
                    },
                    {
                      tag: isEs ? 'AÑO COMPLETO' : 'ALL-IN-ONE YEAR',
                      title: 'ETERNAi 360',
                      desc: isEs ? 'ADN, analíticas, microbiota, anillo y seguimiento todo el año.' : 'DNA, blood labs, gut, ring & year-round guidance.',
                      mod: '360',
                      varId: null,
                      accent: '#003666',
                      highlight: false,
                    },
                  ].map((plan) => (
                    <button
                      key={plan.title}
                      type="button"
                      onClick={() => selectModule(plan.mod, plan.varId)}
                      style={{
                        textAlign: 'left',
                        backgroundColor: plan.highlight ? '#f0f9ff' : '#f8fafc',
                        border: plan.highlight ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <span style={{ fontSize: '0.62rem', fontWeight: 800, color: plan.accent, letterSpacing: '0.04em' }}>{plan.tag}</span>
                        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{plan.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '3px', lineHeight: 1.4 }}>{plan.desc}</div>
                      </div>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 700, color: '#003666' }}>
                        {isEs ? 'Ver opción' : 'View option'} <ArrowRight size={13} />
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <button
                type="button"
                onClick={() => switchView('pricing')}
                style={{
                  width: '100%',
                  backgroundColor: '#f0fdfa',
                  border: '1px solid #99f6e4',
                  borderRadius: '10px',
                  padding: '11px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Tag size={15} color="#0f766e" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#115e59' }}>
                    {isEs ? 'Configurar mi plan paso a paso (desde €199 · GEN age + suscripción)' : 'Configure my plan step by step (from €199 · GEN age + subscription)'}
                  </span>
                </span>
                <ArrowRight size={15} color="#0f766e" style={{ flexShrink: 0 }} />
              </button>

              <EternaFriendlySections
                lang={lang}
                section="trust"
                onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
              />
              {renderNextStep(isEs ? 'Siguiente: Ver cómo es la App' : 'Next: See the App', () => switchView('app'))}
            </>
          )}

          {/* VIEW: APP & DASHBOARD (light-mode GCP header + 3 cards + real bilingual EN/ES screenshots) */}
          {activeView === 'app' && (
            <>
              <section
                aria-label={isEs ? 'Resumen de la App ETERNA' : 'ETERNA App overview'}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0369a1', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {isEs ? 'APP MÓVIL Y PANEL WEB · 18+' : 'MOBILE APP & WEB DASHBOARD · 18+'}
                  </span>
                  <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#003666' }}>
                    {isEs ? 'Toda tu salud preventiva, en una pantalla clara' : 'All your preventive wellness, in one clear screen'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.45 }}>
                    {isEs
                      ? 'ADN, analíticas, microbiota y tu reloj diario reunidos en tendencias simples — sin interpretar PDFs técnicos.'
                      : 'DNA, blood labs, gut microbiota and your daily watch unified into simple trends — no scattered lab PDFs.'}
                  </p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {[
                    { title: isEs ? 'Tu puntuación' : 'Your Wellness Score', desc: isEs ? 'Evolución clara mes a mes.' : 'Clear trend tracking over time.' },
                    { title: isEs ? 'Hábitos diarios' : 'Daily Habits', desc: isEs ? 'Pautas simples de sueño y nutrición.' : 'Simple sleep & nutrition plans.' },
                    { title: isEs ? 'Privacidad UE' : 'EU GDPR Privacy', desc: isEs ? 'Código anónimo, sin nombres.' : 'Pseudonymized code, no names.' },
                  ].map((c) => (
                    <div key={c.title} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                      <strong style={{ fontSize: '0.82rem', color: '#003666', display: 'block' }}>{c.title}</strong>
                      <span style={{ fontSize: '0.74rem', color: '#475569' }}>{c.desc}</span>
                    </div>
                  ))}
                </div>
              </section>
              <EternaFriendlySections
                lang={lang}
                section="app"
                onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
              />
              {renderNextStep(isEs ? 'Siguiente: Wearables (8)' : 'Next: Compatible Wearables', () => switchView('wearables'))}
            </>
          )}

          {/* VIEW: WEARABLES (Mini hero + 2 native rings + 8 official logos + live clinic screens) */}
          {activeView === 'wearables' && (
            <>
              {/* Mini Editorial Hero */}
              <section
                style={{
                  position: 'relative',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  minHeight: '190px',
                  backgroundColor: '#003666',
                  display: 'flex',
                  alignItems: 'flex-end',
                  border: '1px solid #0b2d4d',
                }}
              >
                <img
                  src={HERO_IMAGES.wearables}
                  alt={isEs ? 'Anillos y wearables compatibles ETERNA' : 'ETERNA compatible smart rings and wearables'}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center',
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(90deg, rgba(0,32,63,0.92) 0%, rgba(0,42,80,0.72) 55%, rgba(0,42,80,0.28) 100%)',
                  }}
                />
                <div style={{ position: 'relative', zIndex: 2, padding: '1.25rem 1.4rem', maxWidth: '580px', color: '#ffffff' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(13,148,136,0.9)', borderRadius: '999px', padding: '3px 10px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '8px' }}>
                    {isEs ? 'SIN ATADURAS · AUTO-SYNC DIARIO' : 'ZERO LOCK-IN · DAILY AUTO-SYNC'}
                  </div>
                  <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.22rem, 2.2vw, 1.55rem)', fontWeight: 800, lineHeight: 1.18 }}>
                    {isEs ? 'Conserva tu reloj. O añade un anillo ETERNA.' : 'Keep your watch. Or pair an ETERNA ring.'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.45 }}>
                    {isEs
                      ? 'Cero fricción para tus pacientes: sincronizan en 1 minuto el dispositivo que ya llevan y todo llega a tu panel clínico.'
                      : 'Zero onboarding friction: patients sync the wearable they already wear in 1 minute and telemetry flows into your clinic dashboard.'}
                  </p>
                </div>
              </section>

              <EternaFriendlySections
                lang={lang}
                section="wearables"
                onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
              />

              {/* Visual Bridge: How Wearable Data Lands in the Clinic Dashboard */}
              <section
                aria-label={isEs ? 'Cómo llegan los datos del wearable a la clínica' : 'How wearable data appears in the clinic'}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <strong style={{ fontSize: '0.94rem', color: '#003666' }}>
                      {isEs ? 'Cómo llegan estos datos al panel de la clínica' : 'How wearable data appears in the clinic'}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#5f6368' }}>
                      {isEs
                        ? 'Capturas reales del panel B2B (datos ficticios de ejemplo) alimentadas por wearables.'
                        : 'Real B2B dashboard views (fictitious sample data) powered directly by synced wearables.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectModule('b2b')}
                    className="gcp-btn-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #dadce0',
                      backgroundColor: '#f8fafc',
                      color: '#003666',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Building2 size={13} />
                    <span>{isEs ? 'Ver flujo B2B (7 pasos)' : 'View full B2B workflow'}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                  {[
                    {
                      stepId: 'sleep',
                      title: isEs ? 'Sueño y Recuperación' : 'Sleep & Recovery',
                      srcLabel: 'Oura · Apple · Garmin · Ring',
                    },
                    {
                      stepId: 'activity',
                      title: isEs ? 'Actividad y Carga' : 'Activity & Load',
                      srcLabel: 'Garmin · Polar · Fitbit · Apple',
                    },
                    {
                      stepId: 'glucose',
                      title: isEs ? 'Glucosa Continua (CGM)' : 'Glucose (CGM)',
                      srcLabel: isEs ? 'Dexcom CGM · Beta abierta' : 'Dexcom CGM · Open Beta',
                    },
                  ].map((item) => (
                    <div
                      key={item.stepId}
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <EternaB2bMockup stepId={item.stepId} lang={lang} compact />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                        <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{item.title}</strong>
                        <span style={{ fontSize: '0.70rem', color: '#64748b' }}>{item.srcLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {renderNextStep(isEs ? 'Siguiente: Comparar y Mapa' : 'Next: Compare & Map', () => switchView('compare'))}
            </>
          )}

          {/* VIEW: COMPARE & MAP (4 KPIs + 4-Layer Map + Home vs Lab + Unified Matrix + ETA + Privacy) */}
          {activeView === 'compare' && (
            <>
              <EternaEcosystemInfographics lang={lang} section="stats" />
              <EternaEcosystemInfographics
                lang={lang}
                section="map"
                activeModuleId={activeModule.id}
                onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
              />
              <section
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '10px',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={isEs ? '/images/products/eterna/eterna-home-vs-lab_es.jpg' : '/images/products/eterna/eterna-home-vs-lab_en.jpg'}
                  alt={isEs ? '100% en casa vs Laboratorio UE 10 min' : '100% At Home vs EU Lab 10 min'}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </section>
              <EternaEcosystemInfographics
                lang={lang}
                section="compare"
                activeModuleId={activeModule.id}
                onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
              />
              {/* Privacy in 3 Icons */}
              <section
                style={{
                  backgroundColor: '#f0fdfa',
                  border: '1px solid #99f6e4',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: '10px',
                }}
              >
                {[
                  { icon: Lock, title: isEs ? 'Código anónimo' : 'Anonymous Code', sub: isEs ? 'El lab no ve tu nombre' : 'Lab never sees your name' },
                  { icon: ShieldCheck, title: 'EU · GDPR', sub: isEs ? 'Estándar europeo UE' : 'European data protection' },
                  { icon: Download, title: isEs ? 'Tus datos son tuyos' : 'You Own Your Data', sub: isEs ? 'Descarga .TXT crudo' : 'Export raw .TXT anytime' },
                ].map((p) => (
                  <div key={p.title} style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <p.icon size={16} color="#0f766e" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f766e', lineHeight: 1.2 }}>{p.title}</div>
                      <div style={{ fontSize: '0.69rem', color: '#115e59' }}>{p.sub}</div>
                    </div>
                  </div>
                ))}
              </section>
              {/* "When Do I Get Results?" Expectations Bar */}
              <section
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '10px',
                  padding: '12px 16px',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                  {isEs ? '¿Cuándo veo resultados?' : 'When Do I See Results?'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                  {[
                    { eta: isEs ? 'Día 1' : 'Day 1', label: isEs ? 'Wearables en vivo' : 'Live wearables', color: '#0d9488' },
                    { eta: isEs ? 'Tras lab' : 'Lab release', label: 'AgeScan · ProAge™', color: '#0284c7' },
                    { eta: isEs ? '6–8 sem.' : '6–8 wks', label: isEs ? 'Microbiota' : 'Gut Microbiota', color: '#0369a1' },
                    { eta: isEs ? '≤ 3 meses' : '≤ 3 mo', label: 'GEN age (DNA)', color: '#7c3aed' },
                  ].map((r) => (
                    <div key={r.eta} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: `3px solid ${r.color}`, borderRadius: '7px', padding: '8px 10px' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 850, color: r.color }}>{r.eta}</div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{r.label}</div>
                    </div>
                  ))}
                </div>
              </section>
              {renderNextStep(isEs ? 'Siguiente: Preguntas Frecuentes' : 'Next: Wellness FAQ (18+)', () => switchView('faq'))}
            </>
          )}

          {/* VIEW: ACTIVE MODALITY DEEP-DIVE */}
          {activeView === 'module' && (
            <>
              <section
                id="section-active-module"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '1.2rem 1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                }}
              >
                {/* Top utility row: Copyable ID + Contextual CTA + Variant Toggle (no duplicate category badge) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {(() => {
                      const wb = WHERE_BADGE[activeModule.id] || WHERE_BADGE.dna;
                      const isHome = wb.type === 'home';
                      return (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.70rem',
                            fontWeight: 800,
                            color: isHome ? '#0f766e' : '#0369a1',
                            backgroundColor: isHome ? '#f0fdfa' : '#f0f9ff',
                            border: `1px solid ${isHome ? '#99f6e4' : '#bae6fd'}`,
                            borderRadius: '999px',
                            padding: '3px 9px',
                          }}
                        >
                          {isHome ? <Home size={12} /> : <Building2 size={12} />}
                          <span>{isEs ? wb.es : wb.en}</span>
                        </span>
                      );
                    })()}
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      <CopyableId value={view.slug} />
                    </span>
                  </div>

                  {activeModule.variants.length > 0 && (
                    <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '3px', gap: '3px' }}>
                      {activeModule.variants.map((v) => {
                        const selected = v.id === activeVariantId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => selectModule(activeModule.id, v.id, false)}
                            style={{
                              minHeight: '32px',
                              padding: '0 10px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: selected ? '#ffffff' : 'transparent',
                              color: selected ? '#003666' : '#475569',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                              cursor: 'pointer',
                              boxShadow: selected ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                            }}
                          >
                            {isEs ? v.labelEs : v.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Compact "Best if..." 1-line guidance */}
                <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderLeft: '3px solid #0284c7', borderRadius: '7px', padding: '8px 12px', fontSize: '0.80rem', color: '#0c4a6e', fontWeight: 600 }}>
                  {isEs ? bestForCopy.es : bestForCopy.en}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  {[
                    { icon: FlaskConical, label: isEs ? 'Muestra / Formato' : 'Sample / Format', value: view.sampleType },
                    { icon: Clock, label: isEs ? 'Plazo / Frecuencia' : 'Turnaround / Cadence', value: view.turnaround },
                    { icon: Activity, label: isEs ? 'Cobertura / Alcance' : 'Markers / Scope', value: view.markerCount },
                    { icon: ShieldCheck, label: isEs ? 'Laboratorio / Partner' : 'Lab / Platform Partner', value: view.labPartner },
                  ].map((spec) => (
                    <div key={spec.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                        <spec.icon size={13} color="#0284c7" />
                        <span>{spec.label}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', marginTop: '4px', lineHeight: 1.35 }}>
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>

                {activeModule.id !== 'b2b' && (
                  <div>
                    <h2 style={{ margin: '4px 0 10px', fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                      {isEs ? 'Qué mide / incluye' : 'What It Measures / Includes'}
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                      {view.featuredMarkers.map((m) => {
                        const plainKey = Object.keys(SIMPLE_GLOSSARY).find((k) => m.name.includes(k));
                        const plainNote = plainKey ? (isEs ? SIMPLE_GLOSSARY[plainKey].es : SIMPLE_GLOSSARY[plainKey].en) : null;
                        return (
                          <div key={m.name} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>{m.domain}</div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', marginTop: '2px' }}>{m.name}</div>
                            <div style={{ fontSize: '0.76rem', color: plainNote ? '#0f766e' : '#475569', fontWeight: plainNote ? 650 : 400, marginTop: '2px' }}>
                              {plainNote || m.note}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isAgeScan && (() => {
                  const visibleGroups = ETERNA_AGESCAN_BIOMARKERS.map((g) => {
                    const cleanTitle = g.group.replace(/\s*\([^)]*\)\s*/g, '').trim();
                    const coreList = g.markers || [];
                    const advList = isAgeScanAdvanced ? (g.advancedMarkers || []) : [];
                    return {
                      key: g.group,
                      title: cleanTitle,
                      coreList,
                      advList,
                      total: coreList.length + advList.length,
                    };
                  }).filter((g) => g.total > 0);
                  const grandTotal = visibleGroups.reduce((acc, g) => acc + g.total, 0);
                  const filteredGroups = ageScanFilter === 'all'
                    ? visibleGroups
                    : visibleGroups.filter((g) => g.key === ageScanFilter);

                  return (
                    <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#003666' }}>
                          {isAgeScanAdvanced
                            ? (isEs ? `Panel completo: ${grandTotal} biomarcadores` : `Full Panel: ${grandTotal} Blood Biomarkers`)
                            : (isEs ? `Panel base: ${grandTotal} biomarcadores en sangre` : `Core Panel: ${grandTotal} Blood Biomarkers`)}
                        </div>
                        {isAgeScanAdvanced && (
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 8px' }}>
                            {isEs ? '★ = Incluido en Advanced' : '★ = Advanced upgrade'}
                          </span>
                        )}
                      </div>

                      {/* Clean Google Cloud UX Filter Chips (no duplicate counts, no 0-count groups) */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                        {[
                          { key: 'all', title: isEs ? 'Todos' : 'All', count: grandTotal },
                          ...visibleGroups.map((g) => ({ key: g.key, title: g.title, count: g.total })),
                        ].map((chip) => {
                          const active = ageScanFilter === chip.key;
                          return (
                            <button
                              key={chip.key}
                              type="button"
                              onClick={() => setAgeScanFilter(chip.key)}
                              style={{
                                minHeight: '30px',
                                padding: '0 10px',
                                borderRadius: '999px',
                                border: active ? '1px solid #0284c7' : '1px solid #dadce0',
                                backgroundColor: active ? '#e8f0fe' : '#ffffff',
                                color: active ? '#1967d2' : '#3c4043',
                                fontSize: '0.73rem',
                                fontWeight: active ? 700 : 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                            >
                              <span>{chip.title}</span>
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '999px',
                                  backgroundColor: active ? '#1967d2' : '#f1f5f9',
                                  color: active ? '#ffffff' : '#475569',
                                }}
                              >
                                {chip.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Clean GCP Biomarker Cards with Individual Pills */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
                        {filteredGroups.map((grp) => (
                          <div
                            key={grp.key}
                            style={{
                              backgroundColor: '#ffffff',
                              border: '1px solid #dadce0',
                              borderRadius: '10px',
                              padding: '10px 12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                              <span style={{ fontSize: '0.76rem', fontWeight: 750, color: '#003666' }}>{grp.title}</span>
                              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#475569', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '1px 7px' }}>
                                {grp.total}
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                              {grp.coreList.map((m) => (
                                <span
                                  key={m}
                                  style={{
                                    fontSize: '0.70rem',
                                    color: '#334155',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '6px',
                                    padding: '2px 7px',
                                    fontWeight: 500,
                                  }}
                                >
                                  {m}
                                </span>
                              ))}
                              {grp.advList.map((m) => (
                                <span
                                  key={m}
                                  style={{
                                    fontSize: '0.70rem',
                                    color: '#0369a1',
                                    backgroundColor: '#e0f2fe',
                                    border: '1px solid #bae6fd',
                                    borderRadius: '6px',
                                    padding: '2px 7px',
                                    fontWeight: 650,
                                  }}
                                >
                                  {`${m} ★`}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {activeModule.id !== 'b2b' && (
                  <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                    <h2 style={{ margin: '0 0 10px', fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                      {isEs ? 'Cómo funciona (3 pasos)' : 'How It Works (3 Steps)'}
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                      {view.steps.map((step, i) => (
                        <div key={i} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <span style={{ fontWeight: 850, fontSize: '0.76rem', color: '#ffffff', backgroundColor: '#003666', borderRadius: '999px', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {i + 1}
                          </span>
                          <span style={{ fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.45 }}>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {activeModule.id === 'rings' && (
                <>
                  <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ padding: '10px 14px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', fontSize: '0.88rem', fontWeight: 800, color: '#003666' }}>
                      {isEs ? 'Comparativa rápida: ETERNAi vs. Health Ring' : 'ETERNAi vs. Health Ring at a Glance'}
                    </div>
                    <DataTable
                      keyField="feature"
                      data={[
                        { feature: isEs ? 'Micrófono / Notas de voz' : 'Mic / Voice notes', eternai: isEs ? 'Sí (con botón)' : 'Yes (with button)', health: isEs ? 'No' : 'No' },
                        { feature: isEs ? 'Perfil / Grosor' : 'Profile / Width', eternai: isEs ? 'Diseño con botón' : 'Button design', health: isEs ? 'Ultra-ligero 7 mm' : 'Slim 7 mm' },
                        { feature: isEs ? 'Disponibilidad' : 'Availability', eternai: isEs ? 'Bajo pedido' : 'On request', health: isEs ? 'En stock' : 'In stock' },
                      ]}
                      columns={[
                        { key: 'feature', header: isEs ? 'Característica' : 'Feature', label: isEs ? 'Característica' : 'Feature', width: '40%', render: (v) => <strong style={{ fontSize: '0.80rem', color: '#0f172a' }}>{v}</strong> },
                        { key: 'eternai', header: 'ETERNAi Ring', label: 'ETERNAi Ring', width: '30%', render: (v) => <span style={{ fontSize: '0.78rem', color: '#334155' }}>{v}</span> },
                        { key: 'health', header: 'Health Ring', label: 'Health Ring', width: '30%', render: (v) => <span style={{ fontSize: '0.78rem', color: '#0f766e', fontWeight: 700 }}>{v}</span> },
                      ]}
                    />
                  </section>
                  <button
                    type="button"
                    onClick={() => switchView('wearables')}
                    style={{
                      width: '100%',
                      backgroundColor: '#f0fdfa',
                      border: '1px solid #99f6e4',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      cursor: 'pointer',
                      color: '#0f766e',
                      fontSize: '0.84rem',
                      fontWeight: 750,
                      textAlign: 'left',
                    }}
                  >
                    <span>
                      {isEs
                        ? '¿Ya usas Apple Health, Garmin, Oura o Fitbit? Ver los 8 wearables compatibles'
                        : 'Already use Apple Health, Garmin, Oura or Fitbit? View all 8 compatible wearables'}
                    </span>
                    <ArrowRight size={16} style={{ flexShrink: 0 }} />
                  </button>
                </>
              )}
              {activeModule.id === '360' && (
                <EternaEcosystemInfographics
                  lang={lang}
                  section="timeline"
                  activeModuleId={activeModule.id}
                  onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
                />
              )}
              {activeModule.id === 'b2b' && (
                <>
                  {/* 4 GCP-style B2B Clinic KPIs */}
                  <section
                    aria-label={isEs ? 'Métricas clave para clínicas' : 'Clinic platform key metrics'}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {[
                      { label: isEs ? 'Vistas de paciente' : 'Patient views', value: '7', sub: isEs ? 'Triaje a pautas' : 'Triage to plans' },
                      { label: isEs ? 'Wearables' : 'Wearables synced', value: '8', sub: 'Garmin, Oura, Apple…' },
                      { label: isEs ? 'Beta Clínica' : 'Clinic Beta', value: isEs ? 'Gratis' : 'Free', sub: isEs ? 'Hasta 31 ene 2027' : 'Until 31 Jan 2027' },
                      { label: isEs ? 'Cumplimiento' : 'Compliance', value: isEs ? 'RGPD UE' : 'EU GDPR', sub: isEs ? 'Marca blanca 18+' : 'White-label 18+' },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #dadce0',
                          borderRadius: '10px',
                          padding: '12px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}
                      >
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {kpi.label}
                        </span>
                        <span style={{ fontSize: '1.22rem', fontWeight: 800, color: '#003666', lineHeight: 1.2 }}>
                          {kpi.value}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#475569' }}>{kpi.sub}</span>
                      </div>
                    ))}
                  </section>

                  {(() => {
                    const currentStep = B2B_WORKFLOW_STEPS[b2bStep] || B2B_WORKFLOW_STEPS[0];
                    const stepCopy = isEs ? currentStep.es : currentStep.en;
                    const isFirst = b2bStep === 0;
                    const isLast = b2bStep === B2B_WORKFLOW_STEPS.length - 1;
                    return (
                      <section
                        aria-label={isEs ? 'Flujo de trabajo B2B para clínicas' : 'B2B clinic workflow gallery'}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #dadce0',
                          borderRadius: '12px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <strong style={{ fontSize: '0.94rem', color: '#003666' }}>
                              {isEs ? 'Recorrido Real del Panel B2B (7 pasos)' : 'Live B2B Clinic Workflow (7 steps)'}
                            </strong>
                            <span style={{ fontSize: '0.78rem', color: '#5f6368' }}>
                              {isEs
                                ? 'Desde el triaje matinal hasta la ficha completa y el envío de pautas a la app.'
                                : 'From morning client triage to full patient review and action plans sent to the app.'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#003666', backgroundColor: '#e8f0fe', border: '1px solid #c2d7f8', borderRadius: '999px', padding: '2px 8px' }}>
                              {isEs ? `Paso ${b2bStep + 1} de ${B2B_WORKFLOW_STEPS.length}` : `Step ${b2bStep + 1} of ${B2B_WORKFLOW_STEPS.length}`}
                            </span>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 8px' }}>
                              {isEs ? 'Datos ficticios de ejemplo' : 'Fictitious sample data'}
                            </span>
                          </div>
                        </div>

                        <div
                          role="tablist"
                          aria-label={isEs ? 'Pasos del flujo B2B' : 'B2B workflow steps'}
                          style={{
                            display: 'flex',
                            gap: '6px',
                            overflowX: 'auto',
                            paddingBottom: '4px',
                            WebkitOverflowScrolling: 'touch',
                          }}
                        >
                          {B2B_WORKFLOW_STEPS.map((step, idx) => {
                            const active = idx === b2bStep;
                            const label = isEs ? step.es.label : step.en.label;
                            return (
                              <button
                                key={step.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setB2bStep(idx)}
                                style={{
                                  flexShrink: 0,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '6px 11px',
                                  borderRadius: '999px',
                                  fontSize: '0.75rem',
                                  fontWeight: active ? 700 : 500,
                                  cursor: 'pointer',
                                  border: active ? '1px solid #003666' : '1px solid #dadce0',
                                  backgroundColor: active ? '#e8f0fe' : '#f8f9fa',
                                  color: active ? '#003666' : '#3c4043',
                                  transition: 'background-color 0.15s ease, border-color 0.15s ease',
                                }}
                              >
                                <span
                                  style={{
                                    width: '17px',
                                    height: '17px',
                                    borderRadius: '50%',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    backgroundColor: active ? '#003666' : '#e2e8f0',
                                    color: active ? '#ffffff' : '#475569',
                                  }}
                                >
                                  {idx + 1}
                                </span>
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div
                          style={{
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                            padding: '14px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div style={{ width: '100%', maxWidth: '720px', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => setIsB2bZoomOpen(true)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '4px 10px',
                                borderRadius: '999px',
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#003666',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              <Maximize2 size={12} />
                              {isEs ? 'Ampliar demo' : 'Expand demo'}
                            </button>
                          </div>
                          <div style={{ width: '100%', maxWidth: '720px' }}>
                            <EternaB2bMockup
                              stepId={currentStep.id}
                              lang={lang}
                              onSelectStep={(id) => {
                                const idx = B2B_WORKFLOW_STEPS.findIndex((s) => s.id === id);
                                if (idx >= 0) setB2bStep(idx);
                              }}
                            />
                          </div>
                          <div style={{ width: '100%', maxWidth: '620px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: '1 1 240px' }}>
                              <strong style={{ fontSize: '0.86rem', color: '#0f172a' }}>{stepCopy.title}</strong>
                              <span style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}>{stepCopy.desc}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => setB2bStep((s) => Math.max(0, s - 1))}
                                className="gcp-btn-secondary"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '6px 12px',
                                  fontSize: '0.78rem',
                                  borderRadius: '8px',
                                  border: '1px solid #dadce0',
                                  backgroundColor: isFirst ? '#f1f5f9' : '#ffffff',
                                  color: isFirst ? '#94a3b8' : '#1e293b',
                                  cursor: isFirst ? 'not-allowed' : 'pointer',
                                  minHeight: '36px',
                                }}
                              >
                                <ChevronLeft size={14} />
                                {isEs ? 'Anterior' : 'Prev'}
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => setB2bStep((s) => Math.min(B2B_WORKFLOW_STEPS.length - 1, s + 1))}
                                className="gcp-btn-primary"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '6px 12px',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  borderRadius: '8px',
                                  border: 'none',
                                  backgroundColor: isLast ? '#94a3b8' : '#003666',
                                  color: '#ffffff',
                                  cursor: isLast ? 'not-allowed' : 'pointer',
                                  minHeight: '36px',
                                }}
                              >
                                {isEs ? 'Siguiente' : 'Next'}
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </section>
                    );
                  })()}
                  <section
                    aria-label={isEs ? 'Beneficios para tu clínica' : 'Benefits for your clinic'}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {[
                      {
                        icon: Clock,
                        title: isEs ? 'Triaje matinal en segundos' : 'Morning triage in seconds',
                        desc: isEs
                          ? 'Detecta alertas prioritarias de toda tu cartera sin revisar PDFs sueltos ni hojas de cálculo.'
                          : 'Spot priority alerts across your entire roster without opening scattered PDFs or spreadsheets.',
                      },
                      {
                        icon: CheckCircle2,
                        title: isEs ? 'Mayor retención y adherencia' : 'Higher patient retention',
                        desc: isEs
                          ? 'Envía pautas de nutrición, sueño y ejercicio directamente a la app del paciente y mide evolución.'
                          : 'Push structured nutrition, sleep & exercise plans straight to the patient app and track adherence.',
                      },
                      {
                        icon: ShieldCheck,
                        title: isEs ? 'Marca blanca UE sin ataduras' : 'EU white-label, zero lock-in',
                        desc: isEs
                          ? 'Conecta los wearables que tus clientes ya usan junto con kits ETERNA bajo tu propia clínica.'
                          : 'Connect wearables your clients already own alongside ETERNA kits under your clinic brand.',
                      },
                    ].map((card) => (
                      <div
                        key={card.title}
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '10px',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#003666' }}>
                          <card.icon size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                          <strong style={{ fontSize: '0.84rem' }}>{card.title}</strong>
                        </div>
                        <span style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45 }}>{card.desc}</span>
                      </div>
                    ))}
                  </section>

                  {/* 3-Step Horizontal Clinic Flow */}
                  <section
                    aria-label={isEs ? 'Cómo opera tu clínica en 3 pasos' : 'How your clinic operates in 3 steps'}
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <strong style={{ fontSize: '0.9rem', color: '#003666' }}>
                      {isEs ? 'Cómo opera tu clínica en 3 pasos' : 'How your clinic operates in 3 steps'}
                    </strong>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                      {[
                        { n: '1', title: isEs ? 'Conectar reloj o kit (1 min)' : 'Connect watch or kit (1 min)', desc: isEs ? 'El paciente vincula su wearable o recibe un kit ETERNA con código pseudonimizado.' : 'Client links their own wearable or receives an ETERNA kit with a pseudonymized code.' },
                        { n: '2', title: isEs ? 'Lab UE + IA cruzan capas (auto)' : 'EU Lab + AI cross-layers (auto)', desc: isEs ? 'ADN, analíticas, microbiota y telemetría se unifican sin hojas de cálculo.' : 'DNA, blood labs, gut & daily telemetry unify automatically without spreadsheets.' },
                        { n: '3', title: isEs ? 'Revisar alerta y enviar pauta (1 clic)' : 'Review alert & push plan (1 click)', desc: isEs ? 'Recibes el Resumen Ejecutivo y envías hábitos directo a la app del paciente.' : 'Open the 1-page Executive Summary and push habits straight to the client app.' },
                      ].map((s) => (
                        <div key={s.n} style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <span style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#003666', color: '#ffffff', fontSize: '0.75rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {s.n}
                          </span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{s.title}</strong>
                            <span style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>{s.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 2-Column Visual Comparison: Today vs. With ETERNA */}
                  <section
                    aria-label={isEs ? 'Hoy vs. Con ETERNA' : 'Today vs. With ETERNA'}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dadce0',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <strong style={{ fontSize: '0.9rem', color: '#003666' }}>
                      {isEs ? 'Hoy vs. Con ETERNA® Clínica' : 'Today vs. With ETERNA® Clinic'}
                    </strong>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {[
                        { before: isEs ? 'PDFs sueltos en emails y carpetas' : 'Scattered PDFs across emails & folders', after: isEs ? '1 ficha viva con 7 vistas unificadas' : '1 live profile with 7 unified views' },
                        { before: isEs ? 'Revisar paciente por paciente a mano' : 'Manual 1-by-1 patient review', after: isEs ? 'Triaje matinal con alertas automáticas' : 'Morning triage with automatic alerts' },
                        { before: isEs ? 'Obligar al cliente a comprar otro reloj' : 'Forcing clients onto proprietary hardware', after: isEs ? 'Compatible con 8 wearables ya existentes' : 'Works with 8 wearables clients already own' },
                        { before: isEs ? 'Recomendaciones perdidas en un correo' : 'Plans buried in static emails', after: isEs ? 'Pautas enviadas directo a la app en 1 clic' : 'Plans synced straight to the app in 1 click' },
                      ].map((row) => (
                        <div key={row.before} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 11px', fontSize: '0.76rem', color: '#64748b' }}>
                            {row.before}
                          </div>
                          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '8px 11px', fontSize: '0.76rem', color: '#15803d', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <CheckCircle2 size={13} style={{ flexShrink: 0 }} />
                            <span>{row.after}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <button
                    type="button"
                    onClick={() => switchView('pricing')}
                    style={{
                      width: '100%',
                      backgroundColor: '#f0fdfa',
                      border: '1px solid #99f6e4',
                      borderRadius: '10px',
                      padding: '11px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <Tag size={15} color="#0f766e" style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#115e59' }}>
                        {isEs ? 'Ver planes y precios B2B en EUR / AED (Beta gratis hasta 31 ene 2027)' : 'View B2B plans & pricing in EUR / AED (Free Beta until 31 Jan 2027)'}
                      </span>
                    </span>
                    <ArrowRight size={15} color="#0f766e" style={{ flexShrink: 0 }} />
                  </button>

                  {/* Compact B2B2C Pitch Kit (Clinic Value + Patient WhatsApp Script) */}
                  {(() => {
                    const patientMsg = isEs
                      ? `Hola [Nombre],\n\nPara tu próximo seguimiento hemos activado un espacio sencillo donde reunimos tu reloj/anillo actual y tus pruebas en una sola app (sueño, energía, hábitos y evolución — sin PDFs sueltos).\n\nEs un programa de bienestar preventivo (18+, código anónimo UE). Aquí puedes ver en 1 minuto cómo funciona:\nhttps://www.atlashealth-services.com/eterna?audience=b2c\n\nSi quieres activarlo en tu próxima visita, dímelo por aquí.`
                      : `Hi [Name],\n\nFor your next check-in, we’ve set up one simple app that brings together the watch/ring you already wear and your wellness tests (sleep, energy, habits & trends — no scattered PDFs).\n\nIt is preventive wellness only (18+, EU GDPR pseudonymized). You can see how it works in 1 minute here:\nhttps://www.atlashealth-services.com/eterna?audience=b2c\n\nLet me know if you’d like us to activate it for your next visit.`;
                    return (
                      <section
                        aria-label={isEs ? 'Kit comercial B2B y mensaje para pacientes' : 'Clinic pitch kit and patient message'}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #dadce0',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <strong style={{ fontSize: '0.9rem', color: '#003666' }}>
                            {isEs ? 'Por qué convence a la clínica — y cómo explicarlo a tus pacientes' : 'Why clinics adopt it — and how to pitch it to patients'}
                          </strong>
                          <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #e2e8f0' }}>
                            {[
                              { id: 'clinic', en: 'For Clinics (B2B)', es: 'Para la Clínica' },
                              { id: 'patient', en: 'Patient Pitch Kit', es: 'Mensaje a Pacientes' },
                            ].map((t) => {
                              const act = pitchTab === t.id;
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setPitchTab(t.id)}
                                  style={{
                                    border: 'none',
                                    borderRadius: '999px',
                                    padding: '4px 10px',
                                    fontSize: '0.72rem',
                                    fontWeight: act ? 750 : 600,
                                    backgroundColor: act ? '#003666' : 'transparent',
                                    color: act ? '#ffffff' : '#475569',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {isEs ? t.es : t.en}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {pitchTab === 'clinic' ? (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
                            {[
                              {
                                q: isEs ? 'Ahorra 15–20 min por revisión' : 'Save 15–20 min per review',
                                a: isEs ? 'ADN, analíticas, microbiota y wearables en una ficha clara en lugar de 5 PDFs sueltos.' : 'DNA, blood labs, gut & wearables in one clear view instead of 5 scattered PDFs.',
                              },
                              {
                                q: isEs ? 'Cierra el hueco de 90 días' : 'Close the 90-day visit gap',
                                a: isEs ? 'Las pautas llegan directas a la app y ves alertas antes de que el paciente se enfríe.' : 'Plans sync directly to the client app and morning alerts catch drop-off early.',
                              },
                              {
                                q: isEs ? 'Sin migrar software ni comprar relojes' : 'No EHR migration, no hardware cost',
                                a: isEs ? 'Activa tu código de clínica gratis hasta el 31 ene 2027 y prueba con 3–5 clientes reales.' : 'Start with your clinic code free until 31 Jan 2027 and pilot with 3–5 real clients.',
                              },
                            ].map((item) => (
                              <div key={item.q} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                                <strong style={{ fontSize: '0.8rem', color: '#003666', display: 'block', marginBottom: '3px' }}>{item.q}</strong>
                                <span style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.4 }}>{item.a}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <pre
                              style={{
                                margin: 0,
                                whiteSpace: 'pre-wrap',
                                fontFamily: 'inherit',
                                fontSize: '0.78rem',
                                lineHeight: 1.5,
                                color: '#1e293b',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                padding: '10px 12px',
                              }}
                            >
                              {patientMsg}
                            </pre>
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(patientMsg);
                                    toast.success(isEs ? 'Mensaje para pacientes copiado' : 'Patient message copied');
                                  } catch {
                                    toast.error(isEs ? 'No se pudo copiar' : 'Could not copy message');
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '6px 12px',
                                  borderRadius: '8px',
                                  border: '1px solid #cbd5e1',
                                  backgroundColor: '#ffffff',
                                  color: '#003666',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <MessageCircle size={13} />
                                {isEs ? 'Copiar mensaje WhatsApp' : 'Copy WhatsApp message'}
                              </button>
                            </div>
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  <section
                    style={{
                      backgroundColor: '#f0f9ff',
                      border: '1px solid #bae6fd',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: '1 1 240px' }}>
                      <strong style={{ fontSize: '0.92rem', color: '#003666' }}>
                        {isEs ? '¿Listo para probar la Beta Clínica gratuita?' : 'Ready to try the free Clinic Beta?'}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: '#334155' }}>
                        {isEs
                          ? 'Acceso gratuito para clínicas y profesionales hasta el 31 de enero de 2027.'
                          : 'Free access for clinics and longevity professionals until 31 January 2027.'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          trackEvent('eterna_demo_request', { source: 'b2b_cta', lang });
                          setIsInquiryOpen(true);
                        }}
                        className="gcp-btn-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          minHeight: '38px',
                          padding: '0 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#003666',
                          color: '#ffffff',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Building2 size={14} />
                        <span>{isEs ? 'Solicitar Demo / Acceso Beta' : 'Request Demo / Beta Access'}</span>
                      </button>
                      <a
                        href={`/api/pdf/eterna-summary?lang=${isEs ? 'es' : 'en'}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gcp-btn-secondary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          minHeight: '38px',
                          padding: '0 12px',
                          borderRadius: '8px',
                          border: '1px solid #dadce0',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        <FileDown size={14} />
                        <span>{isEs ? 'PDF Ejecutivo (1 pág.)' : '1-Page Executive PDF'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = 'https://www.atlashealth-services.com/eterna?module=b2b&utm_source=whatsapp&utm_medium=share&utm_campaign=eterna_b2b&v=8';
                          try {
                            await navigator.clipboard.writeText(url);
                            trackEvent('eterna_whatsapp_share', { view: 'module', module_id: 'b2b', lang });
                            toast.success(isEs ? 'Enlace B2B copiado' : 'B2B clinic link copied');
                          } catch {
                            toast.error(isEs ? 'No se pudo copiar' : 'Could not copy link');
                          }
                        }}
                        className="gcp-btn-secondary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          minHeight: '38px',
                          padding: '0 12px',
                          borderRadius: '8px',
                          border: '1px solid #dadce0',
                          backgroundColor: '#ffffff',
                          color: '#003666',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Share2 size={14} />
                        <span>{isEs ? 'Copiar enlace B2B' : 'Copy B2B link'}</span>
                      </button>
                    </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '8px', borderTop: '1px solid #bae6fd' }}>
                      {[
                        isEs ? 'RGPD UE · Pseudonimizado' : 'EU GDPR · Pseudonymized',
                        isEs ? 'Marca blanca clínica' : 'Clinic white-label',
                        isEs ? 'Beta gratis hasta 31 ene 2027' : 'Free Beta until 31 Jan 2027',
                        isEs ? 'Bienestar 18+ (no diagnóstico)' : '18+ Wellness only (non-diagnostic)',
                      ].map((badge) => (
                        <span key={badge} style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 9px' }}>
                          {badge}
                        </span>
                      ))}
                    </div>
                  </section>

                  {isB2bZoomOpen && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label={isEs ? 'Vista ampliada del Portal Clínico ETERNA' : 'Expanded ETERNA Clinic Portal view'}
                      onClick={() => setIsB2bZoomOpen(false)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setIsB2bZoomOpen(false);
                      }}
                      tabIndex={-1}
                      style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1200,
                        backgroundColor: 'rgba(15, 23, 42, 0.72)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                      }}
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          width: '100%',
                          maxWidth: '960px',
                          maxHeight: '92vh',
                          overflowY: 'auto',
                          backgroundColor: '#f8fafc',
                          borderRadius: '14px',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <strong style={{ fontSize: '0.92rem', color: '#003666' }}>{stepCopy.title}</strong>
                          <button
                            type="button"
                            aria-label={isEs ? 'Cerrar vista ampliada' : 'Close expanded view'}
                            onClick={() => setIsB2bZoomOpen(false)}
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: '#ffffff',
                              color: '#0f172a',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <X size={18} />
                          </button>
                        </div>
                        <EternaB2bMockup
                          stepId={currentStep.id}
                          lang={lang}
                          onSelectStep={(id) => {
                            const idx = B2B_WORKFLOW_STEPS.findIndex((s) => s.id === id);
                            if (idx >= 0) setB2bStep(idx);
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <EternaFriendlySections
                    lang={lang}
                    section="usecases"
                    onSelectModule={(modId, varId = null) => selectModule(modId, varId)}
                  />
                </>
              )}
              {renderNextStep(isEs ? 'Comparar todas las opciones' : 'Compare all options', () => switchView('compare'))}
            </>
          )}

          {/* VIEW: DEDICATED PRICING (B2B & B2C) */}
          {activeView === 'pricing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {audience !== 'b2c' && (
                <EternaPricingSection
                  mode="b2b"
                  lang={lang}
                  onRequestBeta={() => {
                    trackEvent('eterna_demo_request', { source: 'pricing_view_b2b', lang });
                    setIsInquiryOpen(true);
                  }}
                />
              )}
              {audience !== 'b2b' && (
                <EternaPricingSection
                  mode="b2c"
                  lang={lang}
                  onRequestBeta={() => {
                    trackEvent('eterna_demo_request', { source: 'pricing_configurator_b2c', lang });
                    setIsInquiryOpen(true);
                  }}
                />
              )}
            </div>
          )}

          {/* VIEW: INSIGHTS & RELATED LINKEDIN POSTS */}
          {activeView === 'insights' && (() => {
            const classifyPost = (p) => {
              const hay = `${p.id} ${p.title} ${p.category}`.toLowerCase();
              if (hay.includes('b2b') || hay.includes('clinic') || hay.includes('triage')) return 'b2b';
              if (hay.includes('wearable') || hay.includes('ring')) return 'wearables';
              return 'labs';
            };
            const filteredPosts = insightsFilter === 'all'
              ? relatedPosts
              : relatedPosts.filter((p) => classifyPost(p) === insightsFilter);
            const filters = [
              { id: 'all', en: `All (${relatedPosts.length})`, es: `Todos (${relatedPosts.length})` },
              { id: 'b2b', en: 'For Clinics (B2B)', es: 'Para Clínicas (B2B)' },
              { id: 'wearables', en: 'Wearables', es: 'Wearables' },
              { id: 'labs', en: 'DNA & Labs', es: 'ADN y Analíticas' },
            ];
            return (
              <section
                aria-label={isEs ? 'Artículos y publicaciones relacionadas de ETERNA' : 'Related ETERNA articles and LinkedIn posts'}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '1.25rem 1.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <BookOpen size={17} color="#003666" />
                      <h1 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#003666' }}>
                        {isEs ? 'Artículos y Posts de LinkedIn' : 'Insights & LinkedIn Posts'}
                      </h1>
                    </div>
                    <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#5f6368' }}>
                      {isEs
                        ? 'Publicaciones oficiales de Atlas sobre el ecosistema ETERNA®, clínicas B2B y wearables.'
                        : 'Official Atlas publications covering ETERNA®, B2B longevity clinics and open wearables.'}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px', WebkitOverflowScrolling: 'touch' }}>
                  {filters.map((f) => {
                    const active = insightsFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setInsightsFilter(f.id)}
                        style={{
                          flexShrink: 0,
                          padding: '5px 11px',
                          borderRadius: '999px',
                          fontSize: '0.74rem',
                          fontWeight: active ? 700 : 500,
                          border: active ? '1px solid #003666' : '1px solid #dadce0',
                          backgroundColor: active ? '#e8f0fe' : '#f8f9fa',
                          color: active ? '#003666' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        {isEs ? f.es : f.en}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  {filteredPosts.map((post) => {
                    const catKey = classifyPost(post);
                    const catLabel = catKey === 'b2b'
                      ? (isEs ? 'Clínicas B2B' : 'B2B Clinics')
                      : catKey === 'wearables'
                        ? 'Wearables'
                        : (isEs ? 'ADN y Biomarcadores' : 'DNA & Biomarkers');
                    const liUrl = post.linkedInPostId
                      ? `https://www.linkedin.com/feed/update/${encodeURIComponent(post.linkedInPostId)}/`
                      : null;
                    return (
                      <article
                        key={post.id}
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        {post.coverImage && (
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block', backgroundColor: '#e2e8f0' }}
                          />
                        )}
                        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#e0f2fe', borderRadius: '999px', padding: '2px 8px' }}>
                              {catLabel}
                            </span>
                            {post.linkedInShared && (
                              <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#15803d', backgroundColor: '#dcfce7', borderRadius: '999px', padding: '2px 8px' }}>
                                LinkedIn
                              </span>
                            )}
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#475569', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '1px 6px' }}>
                              {isEs && post.titleEs ? 'ES' : 'EN'}
                            </span>
                          </div>
                          <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
                            {isEs && post.titleEs ? post.titleEs : post.title}
                          </h2>
                          {(isEs && post.summaryEs ? post.summaryEs : post.summary) && (
                            <p style={{ margin: 0, fontSize: '0.76rem', color: '#475569', lineHeight: 1.45, flex: 1 }}>
                              {isEs && post.summaryEs ? post.summaryEs : post.summary}
                            </p>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid #e2e8f0' }}>
                            <a
                              href={`/blog/${encodeURIComponent(post.slug)}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, color: '#003666', textDecoration: 'none' }}
                            >
                              <span>{isEs ? 'Leer artículo' : 'Read article'}</span>
                              <ArrowRight size={13} />
                            </a>
                            {liUrl && (
                              <a
                                href={liUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 600, color: '#0284c7', textDecoration: 'none' }}
                              >
                                <span>{isEs ? 'Ver en LinkedIn' : 'View on LinkedIn'}</span>
                                <ExternalLink size={12} />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* VIEW: WELLNESS FAQ & GDPR DISCLAIMER */}
          {activeView === 'faq' && (
            <>
              <section
                id="section-faq"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '12px',
                  padding: '1.25rem 1.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <HelpCircle size={16} color="#003666" />
                  <h1 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#003666' }}>
                    {isEs ? 'Preguntas Frecuentes (Bienestar)' : 'Frequently Asked Questions (Wellness)'}
                  </h1>
                </div>
                {wellnessFaqs.map((item) => (
                  <details key={item.q} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', backgroundColor: '#f8fafc' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.86rem', color: '#0f172a', listStyle: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span>{item.q}</span>
                      <ChevronDown size={15} color="#64748b" style={{ flexShrink: 0 }} />
                    </summary>
                    <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>{item.a}</p>
                  </details>
                ))}
              </section>

              <section style={{ backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px 14px', display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.78rem', color: '#334155', lineHeight: 1.45 }}>
                <CheckCircle2 size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>{ETERNA_LEGAL_ENTITY.legalName} ({ETERNA_LEGAL_ENTITY.taxId} · {ETERNA_LEGAL_ENTITY.city}):</strong>{' '}
                  {isEs ? ETERNA_LEGAL_ENTITY.disclaimerEs : ETERNA_LEGAL_ENTITY.disclaimerEn}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <footer style={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', padding: '1rem', fontSize: '0.76rem', color: '#64748b' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span>{ETERNA_LEGAL_ENTITY.brand} · {ETERNA_LEGAL_ENTITY.legalName} ({ETERNA_LEGAL_ENTITY.taxId}) · {ETERNA_LEGAL_ENTITY.city}</span>
          <span>{isEs ? 'GDPR / LOPDGDD · Solo bienestar informativo (18+)' : 'GDPR / LOPDGDD · Informational Wellness Only (18+)'}</span>
        </div>
      </footer>

      <PublicInstitutionalInquiryDrawer
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        initialProduct={{ name: view.canonicalName, slug: view.slug }}
      />

      <EternaAtlasAiDrawer
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        lang={lang}
        activeModule={activeView === 'module' ? activeModule.id : activeView}
        onNavigate={(kind, target) => {
          setIsAiOpen(false);
          if (kind === 'view') switchView(target);
          else if (kind === 'module') selectModule(target, target === 'agescan' ? '48' : null);
        }}
      />
    </div>
  );
}
