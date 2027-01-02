'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Compass,
  Dna,
  ShieldCheck,
  Smartphone,
  Watch,
} from 'lucide-react';
import EternaFeatureCarousel from './EternaFeatureCarousel';
import './EternaShowcases.css';

/**
 * EternaNeutralLanding
 * ─────────────────────────────────────────────────────────────────────────────
 * Independent, audience-neutral entry page for `/eterna` (when no B2B or B2C
 * audience is selected yet). Centered, mobile-first Google Cloud UX with zero
 * continuous animations or backdrop-filter compositing for smooth Safari rendering.
 */
export default function EternaNeutralLanding({
  lang = 'en',
  onSelectAudience,
  onNavigateView,
  onNavigateModule,
  minB2cPriceLabel = '€54',
  insightsCount = 0,
}) {
  const isEs = lang === 'es';
  const [hasDna, setHasDna] = useState('no'); // 'yes' | 'no'
  const [goal, setGoal] = useState('baseline'); // 'baseline' | 'progress' | 'full'

  const getRecommendation = () => {
    if (!hasDna || !goal) return null;
    if (goal === 'full') {
      return {
        title: 'ETERNAi 360 (1-Year Guided)',
        tag: isEs ? 'TODO EN 1 AÑO' : 'ALL-IN-ONE YEAR',
        desc: isEs
          ? 'ADN + 2 analíticas AgeScan Advanced + 2 Microbiota + anillo ETERNAi y 4 revisiones trimestrales.'
          : 'DNA + 2× AgeScan Advanced + 2× Microbiota + ETERNAi smart ring & 4 quarterly reviews.',
        cta: isEs ? 'Ver ETERNAi 360' : 'View ETERNAi 360',
        action: () => handleOpenModule('b2c', 'eternai360'),
      };
    }
    if (goal === 'progress') {
      return {
        title: 'ProAge™ (Organ Biological Age)',
        tag: isEs ? 'EDAD BIOLÓGICA' : 'BIOLOGICAL AGE',
        desc: isEs
          ? 'Mide >1.000 proteínas (GrimAge) en 5 sistemas para saber si envejeces más lento o más rápido — ideal para repetir cada 6–12 meses.'
          : 'Measures >1,000 proteins (GrimAge) across 5 organ systems — ideal to retest every 6–12 months and prove progress.',
        cta: isEs ? 'Ver ProAge™ (12p PDF)' : 'View ProAge™ (12p PDF)',
        action: () => handleOpenModule('b2c', 'proage'),
      };
    }
    if (hasDna === 'yes') {
      return {
        title: isEs ? 'Importa tu ADN + AgeScan (35/48)' : 'Import Raw DNA + AgeScan (35/48)',
        tag: isEs ? 'SIN REPETIR SALIVA' : 'NO RE-TEST NEEDED',
        desc: isEs
          ? 'Sube tu archivo .TXT/.CSV de 23andMe/AncestryDNA/MyHeritage/TellmeGen y añade una analítica AgeScan hoy.'
          : 'Upload your .TXT/.CSV from 23andMe/AncestryDNA/MyHeritage/TellmeGen & pair it with an AgeScan blood snapshot today.',
        cta: isEs ? 'Configurar plan' : 'Configure plan',
        action: () => handleOpenView('b2c', 'pricing'),
      };
    }
    return {
      title: 'GEN age / ProGen (DNA)',
      tag: isEs ? 'MEJOR PUNTO DE PARTIDA' : 'BEST STARTING POINT',
      desc: isEs
        ? 'Tu mapa genético de por vida (1 sola vez en saliva): nutrición, deporte, longevidad y farmacogenética (>400 fármacos).'
        : 'Your lifetime genetic map (once in a lifetime saliva kit): nutrition, sport, longevity & pharmacogenetics (>400 drugs).',
      cta: isEs ? 'Ver GEN age (34p PDF)' : 'View GEN age (34p PDF)',
      action: () => handleOpenModule('b2c', 'dna'),
    };
  };

  const recommendation = getRecommendation();

  const handleOpenModule = (targetAudience, modId) => {
    if (onNavigateModule) onNavigateModule(targetAudience, modId);
    else onSelectAudience(targetAudience);
  };

  const handleOpenView = (targetAudience, view) => {
    if (onNavigateView) onNavigateView(targetAudience, view);
    else onSelectAudience(targetAudience);
  };

  const credibility = [
    { val: 'Illumina GSA', sub: isEs ? '~700.000 SNPs analizados' : '~700,000 SNPs analyzed' },
    { val: '891,135+', sub: isEs ? 'Asociaciones GWAS (EBI)' : 'GWAS associations (EBI)' },
    { val: '>400', sub: isEs ? 'Fármacos (PharmGKB/CPIC)' : 'Drugs (PharmGKB/CPIC)' },
    { val: '>1,000', sub: isEs ? 'Proteínas (reloj GrimAge)' : 'Proteins (GrimAge clock)' },
    { val: 'ISO 9001/13485', sub: isEs ? 'Precisión analítica >99.5%' : '>99.5% analytical precision' },
    { val: 'EU GDPR', sub: isEs ? 'Cifrado extremo a extremo' : 'End-to-end EU encryption' },
  ];

  const layers = [
    {
      step: '1',
      icon: Dna,
      color: '#0284c7',
      bg: '#f0f9ff',
      border: '#bae6fd',
      tag: isEs ? 'MAPA FIJO' : 'FIXED MAP',
      cadence: isEs ? '1 vez en la vida' : 'Once in a lifetime',
      title: isEs ? 'GEN age / ProGen (ADN)' : 'GEN age / ProGen (DNA)',
      desc: isEs
        ? 'Tu base genética de por vida (saliva o importando tu archivo .TXT/.CSV): 200+ rasgos, 14 dominios y farmacogenética.'
        : 'Your lifetime genetic baseline (saliva kit or .TXT/.CSV raw import): 200+ traits, 14 domains & pharmacogenetics.',
      cta: isEs ? 'Ver ADN' : 'View DNA',
      onClick: () => handleOpenModule('b2c', 'dna'),
    },
    {
      step: '2',
      icon: Activity,
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
      tag: isEs ? 'FOTO DINÁMICA' : 'LIVE ENGINE',
      cadence: isEs ? 'Cada 6–12 meses' : 'Every 6–12 months',
      title: isEs ? 'ProAge™ y AgeScan' : 'ProAge™ & AgeScan',
      desc: isEs
        ? 'Edad biológica real (>1.000 proteínas) y 35/48 biomarcadores en sangre para medir tu evolución real.'
        : 'True biological age (>1,000 proteins) & 35/48 blood biomarkers to track measurable progress over time.',
      cta: isEs ? 'Ver ProAge™' : 'View ProAge™',
      onClick: () => handleOpenModule('b2c', 'proage'),
    },
    {
      step: '3',
      icon: Compass,
      color: '#003666',
      bg: '#f8fafc',
      border: '#cbd5e1',
      tag: isEs ? 'BRÚJULA DIARIA' : 'DAILY COMPASS',
      cadence: isEs ? 'Seguimiento 24/7' : '24/7 live sync',
      title: isEs ? 'App + 8 Wearables' : 'App + 8 Wearables',
      desc: isEs
        ? 'Sincroniza tu reloj o anillo actual y recibe recomendaciones personalizadas con historial de 30 días.'
        : 'Sync your existing watch or ring for personalized daily recommendations with a 30-day rolling history.',
      cta: isEs ? 'Ver App' : 'View App',
      onClick: () => handleOpenView('b2c', 'app'),
    },
  ];

  const universalFaqs = [
    {
      icon: ShieldCheck,
      q: isEs ? '¿Es un diagnóstico médico?' : 'Is this a medical diagnosis?',
      a: isEs
        ? 'No. ETERNA® es un ecosistema de bienestar preventivo e informativo (18+), seudonimizado bajo GDPR (UE).'
        : 'No. ETERNA® is an informational preventive wellness ecosystem (18+), pseudonymized under EU GDPR.',
    },
    {
      icon: Watch,
      q: isEs ? '¿Qué relojes o anillos funcionan?' : 'Which watches or rings work?',
      a: isEs
        ? 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings, Dexcom CGM y los anillos nativos ETERNA.'
        : 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings, Dexcom CGM & native ETERNA smart rings.',
    },
    {
      icon: Dna,
      q: isEs ? '¿Puedo importar mi ADN anterior?' : 'Can I import previous DNA data?',
      a: isEs
        ? 'Sí. Puedes subir tu archivo raw .TXT/.CSV de 23andMe, AncestryDNA, MyHeritage o TellmeGen sin repetir la toma.'
        : 'Yes. Upload raw .TXT/.CSV files from 23andMe, AncestryDNA, MyHeritage or TellmeGen without re-testing.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
      {/* Interactive 5-Slide Feature Carousel Hero (zero auto-play, zero blinking) */}
      <EternaFeatureCarousel
        lang={lang}
        onOpenModule={handleOpenModule}
        onOpenView={handleOpenView}
        onSelectAudience={onSelectAudience}
      />

      {/* Two Symmetrical Entry Doors: B2B Clinics vs B2C Individual */}
      <section
        aria-label={isEs ? 'Elige tu recorrido ETERNA' : 'Choose your ETERNA path'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '14px',
        }}
      >
        {/* B2B Clinics Door */}
        <div className="eterna-audience-card eterna-audience-card--b2b">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 850, color: '#0f172a' }}>
                <Building2 size={19} color="#0284c7" />
                {isEs ? 'Clínicas y Profesionales (B2B)' : 'Clinics & Professionals (B2B)'}
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '999px', padding: '2px 8px', whiteSpace: 'nowrap' }}>
                {isEs ? 'BETA €0' : 'FREE BETA'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: 1.46 }}>
              {isEs
                ? 'Convierte consultas puntuales en seguimiento anual con un panel marca blanca, alertas matinales y agentes IA.'
                : 'Turn one-off visits into year-round retention with one white-label dashboard, morning alerts & AI briefings.'}
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.78rem', color: '#0369a1', fontWeight: 600 }}>
              {[
                isEs ? 'Demo interactiva de 7 pasos (Triaje a Planes)' : '7-step interactive demo (Triage to Plans)',
                isEs ? 'Feature Matrix B2B oficial (Free / Starter / Growth)' : 'Official B2B Feature Matrix (Free / Starter / Growth)',
                isEs ? 'Acceso Beta gratuito hasta el 31 ene 2027' : 'Free Beta access until 31 Jan 2027',
              ].map((item) => (
                <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => onSelectAudience('b2b')}
              className="eterna-audience-cta eterna-audience-cta--b2b"
            >
              <span>{isEs ? 'Entrar al espacio B2B' : 'Enter Clinic Platform (B2B)'}</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => handleOpenView('b2b', 'pricing')}
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isEs ? 'Configurar plan →' : 'Configure plan →'}
            </button>
          </div>
        </div>

        {/* B2C Individual Door */}
        <div className="eterna-audience-card eterna-audience-card--b2c">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 850, color: '#0f172a' }}>
                <Smartphone size={19} color="#0d9488" />
                {isEs ? 'Bienestar Individual (18+)' : 'Individual Wellness (18+)'}
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 8px', whiteSpace: 'nowrap' }}>
                {isEs ? `DESDE ${minB2cPriceLabel}` : `FROM ${minB2cPriceLabel}`}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: 1.46 }}>
              {isEs
                ? 'Deja de acumular PDFs sueltos. Reúne tu ADN, analíticas, edad biológica y reloj actual en una sola app móvil y web.'
                : 'Stop collecting scattered PDFs. Bring your DNA, blood labs, biological age & current watch into one mobile & web app.'}
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.78rem', color: '#0f766e', fontWeight: 600 }}>
              {[
                isEs ? 'Informes reales: ProGen (34p PDF) y ProAge™ (12p PDF)' : 'Real sample reports: ProGen (34p) & ProAge™ (12p)',
                isEs ? 'Vista previa de App móvil (iOS/Android) y Web' : 'Mobile App (iOS/Android) & Laptop Web preview',
                isEs ? 'Configurador interactivo en EUR / USD / AED' : 'Interactive plan configurator in EUR / USD / AED',
              ].map((item) => (
                <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#0d9488" style={{ flexShrink: 0 }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => onSelectAudience('b2c')}
              className="eterna-audience-cta eterna-audience-cta--b2c"
            >
              <span>{isEs ? 'Explorar como Individual' : 'Explore Individual Wellness'}</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => handleOpenView('b2c', 'pricing')}
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isEs ? 'Configurar plan →' : 'Configure plan →'}
            </button>
          </div>
        </div>
      </section>

      {/* Scientific Credibility Strip (fits completely above the fold on laptop) */}
      <section
        aria-label={isEs ? 'Respaldo científico y estándares' : 'Scientific backing and standards'}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '12px',
          padding: '14px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '10px',
        }}
      >
        {credibility.map((item) => (
          <div key={item.val} style={{ display: 'flex', flexDirection: 'column', gap: '2px', borderLeft: '2px solid #0284c7', paddingLeft: '10px' }}>
            <strong style={{ fontSize: '0.88rem', fontWeight: 850, color: '#003666' }}>{item.val}</strong>
            <span style={{ fontSize: '0.69rem', color: '#475569' }}>{item.sub}</span>
          </div>
        ))}
      </section>

      {/* How the 3 Layers Connect (clickable flow) */}
      <section
        aria-label={isEs ? 'Cómo encajan las 3 capas' : 'How the 3 layers connect'}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '14px',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.98rem', color: '#003666' }}>
            {isEs ? 'Una plataforma. Tres capas conectadas.' : 'One platform. Three connected layers.'}
          </strong>
          <span style={{ fontSize: '0.73rem', color: '#475569' }}>
            {isEs ? 'Haz clic en cualquier capa para explorar el módulo' : 'Click any layer to jump straight into its module'}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
          <div style={{ flex: '0 1 190px', margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
            <img
              src="/images/products/eterna/eterna-3-layer-ecosystem.webp"
              alt={isEs ? 'Ecosistema ETERNA de 3 capas' : 'ETERNA 3-layer multiomic ecosystem'}
              loading="lazy"
              style={{ width: '100%', maxWidth: '185px', height: 'auto', mixBlendMode: 'multiply', display: 'block' }}
            />
          </div>
          <div className="eterna-layers-grid">
          {layers.map((layer) => {
            const Icon = layer.icon;
            return (
              <button
                key={layer.step}
                type="button"
                onClick={layer.onClick}
                className="eterna-layer-card"
                style={{
                  borderTop: `3px solid ${layer.color}`,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 800, color: layer.color, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                      <Icon size={13} />
                      {layer.step}. {layer.tag}
                    </span>
                    <span style={{ fontSize: '0.64rem', fontWeight: 600, color: '#5f6368', backgroundColor: '#f8fafc', border: '1px solid #dadce0', borderRadius: '999px', padding: '2px 7px', whiteSpace: 'nowrap' }}>
                      {layer.cadence}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{layer.title}</strong>
                  <span style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.44 }}>{layer.desc}</span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 750, color: layer.color }}>
                  {layer.cta}
                  <ArrowRight size={13} />
                </span>
              </button>
            );
          })}
          </div>
        </div>
      </section>

      {/* Add-Ons & Guided Programs (Nano Banana 3 WebP Icons — avoids duplicating Layer 1-3 titles) */}
      <section
        aria-label={isEs ? 'Complementos y programas guiados ETERNA' : 'ETERNA add-ons and guided programs'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.82rem', color: '#0f172a', letterSpacing: '0.01em' }}>
            {isEs ? 'Complementos y programas guiados' : 'Add-ons & guided programs'}
          </strong>
          {insightsCount > 0 && (
            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
              {isEs ? `${insightsCount} guías clínicas disponibles` : `${insightsCount} clinical guides available`}
            </span>
          )}
        </div>
        <div className="eterna-addons-grid">
        {[
          {
            id: 'agescan',
            img: '/images/products/eterna/eterna-icon-agescan.webp',
            title: isEs ? 'Analítica AgeScan' : 'AgeScan Blood Panel',
            sub: isEs ? '35 / 48 biomarcadores · €54' : '35 / 48 biomarkers · €54',
            color: '#0284c7',
          },
          {
            id: 'microbiota',
            img: '/images/products/eterna/eterna-icon-microbiota.webp',
            title: 'Microbiota',
            sub: isEs ? 'Ecosistema intestinal' : 'Gut balance & diversity',
            color: '#0d9488',
          },
          {
            id: 'smartrings',
            img: '/images/products/eterna/eterna-icon-smart-rings.webp',
            title: isEs ? 'Anillos Inteligentes' : 'Smart Rings',
            sub: isEs ? 'Hardware propio · sueño y HRV' : 'Native ring · sleep & HRV',
            color: '#003666',
          },
          {
            id: 'eternai360',
            img: '/images/products/eterna/eterna-icon-360.webp',
            title: 'ETERNAi 360',
            sub: isEs ? 'Plan guiado de 1 año' : 'All-in-one 1-year plan',
            color: '#0f766e',
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleOpenModule('b2c', item.id)}
            className="eterna-module-tile"
          >
            <img
              src={item.img}
              alt={item.title}
              width={52}
              height={52}
              loading="lazy"
              style={{ width: 52, height: 52, objectFit: 'contain', borderRadius: '8px', flexShrink: 0, backgroundColor: '#ffffff' }}
            />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '0.84rem', color: '#003666', lineHeight: 1.2 }}>{item.title}</strong>
              <span style={{ display: 'block', fontSize: '0.7rem', color: '#475569', marginTop: '2px' }}>{item.sub}</span>
            </div>
          </button>
        ))}
        </div>
      </section>

      {/* 15-Second Kit Selector */}
      <section
        id="eterna-kit-selector"
        className="eterna-kit-selector-card"
        aria-label={isEs ? 'Selector rápido en 15 segundos' : '15-second kit selector'}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderTop: '3px solid #003666',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.96rem', color: '#003666' }}>
            {isEs ? '¿Qué kit me conviene?' : 'Which kit fits me?'}
          </strong>
          {(hasDna !== 'no' || goal !== 'baseline') && (
            <button
              type="button"
              onClick={() => { setHasDna('no'); setGoal('baseline'); }}
              style={{ border: 'none', background: 'transparent', color: '#0369a1', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', minHeight: '32px' }}
            >
              {isEs ? 'Restablecer' : 'Reset'}
            </button>
          )}
        </div>
        <div className="eterna-grid-2" style={{ gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
              {isEs ? 'Paso 1 · ¿Ya te hiciste un test de ADN?' : 'Step 1 · Have you done a DNA test before?'}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
              {[
                { id: 'no', label: isEs ? 'No, empezar de cero' : 'No, starting fresh' },
                { id: 'yes', label: isEs ? 'Sí, ya tengo mi archivo' : 'Yes, I have my file' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHasDna(opt.id)}
                  className="eterna-selector-chip"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    textAlign: 'center',
                    border: hasDna === opt.id ? '1.5px solid #003666' : '1px solid #dadce0',
                    backgroundColor: hasDna === opt.id ? '#003666' : '#ffffff',
                    color: hasDna === opt.id ? '#ffffff' : '#3c4043',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
              {isEs ? 'Paso 2 · ¿Qué buscas ahora?' : 'Step 2 · What is your main goal?'}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
              {[
                { id: 'baseline', label: isEs ? 'Mapa inicial' : 'Baseline map', sub: isEs ? '1 vez · ADN' : '1× DNA' },
                { id: 'progress', label: isEs ? 'Edad biológica' : 'Aging pace', sub: isEs ? 'Cada 6–12 m' : '6–12 mo' },
                { id: 'full', label: isEs ? 'Año completo' : 'Full year', sub: isEs ? 'Todo incluido' : 'All-in-one' },
              ].map((opt) => {
                const active = goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoal(opt.id)}
                    className="eterna-goal-chip"
                    style={{
                      width: '100%',
                      alignItems: 'center',
                      textAlign: 'center',
                      border: active ? '1.5px solid #003666' : '1px solid #dadce0',
                      backgroundColor: active ? '#003666' : '#ffffff',
                      color: active ? '#ffffff' : '#3c4043',
                    }}
                  >
                    <span style={{ fontSize: '0.74rem', fontWeight: 750, lineHeight: 1.15 }}>{opt.label}</span>
                    <span style={{ fontSize: '0.64rem', fontWeight: 600, opacity: active ? 0.9 : 0.65, lineHeight: 1.1 }}>{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {recommendation && (
            <motion.div
              key={recommendation.title}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #dadce0',
                borderLeft: '3px solid #003666',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: '1 1 260px' }}>
                <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#0284c7', letterSpacing: '0.04em' }}>
                  {isEs ? 'RECOMENDADO · ' : 'RECOMMENDED · '}{recommendation.tag}
                </span>
                <strong style={{ fontSize: '0.92rem', color: '#003666' }}>{recommendation.title}</strong>
                <span style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.4 }}>{recommendation.desc}</span>
              </div>
              <button
                type="button"
                onClick={recommendation.action}
                style={{
                  minHeight: '44px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#003666',
                  color: '#ffffff',
                  fontSize: '0.8rem',
                  fontWeight: 750,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{recommendation.cta}</span>
                <ArrowRight size={14} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section
        aria-label={isEs ? 'Preguntas frecuentes rápidas' : 'Quick universal FAQs'}
        className="eterna-faq-list"
      >
        {universalFaqs.map((faq) => {
          const Icon = faq.icon;
          return (
            <details key={faq.q} className="eterna-faq-item">
              <summary className="eterna-faq-summary">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Icon size={15} color="#0284c7" style={{ flexShrink: 0 }} />
                  {faq.q}
                </span>
                <ChevronDown size={15} className="eterna-faq-chevron" />
              </summary>
              <div className="eterna-faq-body">{faq.a}</div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
