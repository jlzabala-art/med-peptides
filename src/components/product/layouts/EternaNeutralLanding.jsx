'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Dna,
  ExternalLink,
  HelpCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Watch,
} from 'lucide-react';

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
}) {
  const isEs = lang === 'es';
  const [hasDna, setHasDna] = useState(null); // 'yes' | 'no'
  const [goal, setGoal] = useState(null); // 'baseline' | 'progress' | 'full'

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

  const beforeAfterImg = isEs
    ? '/images/products/eterna/eterna-before-after_es.jpg'
    : '/images/products/eterna/eterna-before-after_en.jpg';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
      {/* Centered Neutral Editorial Hero */}
      <section
        style={{
          position: 'relative',
          borderRadius: '16px',
          overflow: 'hidden',
          minHeight: '260px',
          backgroundColor: '#00274c',
          border: '1px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          boxShadow: '0 6px 24px rgba(0, 54, 102, 0.10)',
        }}
      >
        <img
          src="/images/products/eterna/hero_bg_epigenetic.webp"
          alt="ETERNA Precision Health Ecosystem"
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
            background: 'linear-gradient(180deg, rgba(0,39,76,0.52) 0%, rgba(0,39,76,0.88) 100%)',
          }}
        />
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            padding: '2.1rem 1.4rem',
            color: '#ffffff',
            maxWidth: '760px',
            width: '100%',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(13,148,136,0.95)',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              padding: '4px 12px',
              borderRadius: '999px',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            <Sparkles size={12} />
            {isEs ? 'ECOSISTEMA MULTIÓMICO · BIENESTAR 18+' : 'MULTIOMIC ECOSYSTEM · 18+ WELLNESS'}
          </span>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(1.6rem, 3.4vw, 2.4rem)',
              fontWeight: 850,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
            }}
          >
            {isEs
              ? 'Tu ADN es tu mapa. Tu reloj, tu brújula.'
              : 'Your DNA is your map. Your watch, your compass.'}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 'clamp(0.9rem, 1.4vw, 1rem)',
              color: 'rgba(255,255,255,0.93)',
              lineHeight: 1.48,
              maxWidth: '610px',
            }}
          >
            {isEs
              ? 'Una sola plataforma que conecta genética, analíticas, proteómica y wearables. Elige tu perfil para explorar sin información duplicada.'
              : 'One unified platform bridging DNA, blood labs, proteomics & wearables. Pick your path below to explore without duplicate information.'}
          </p>
        </div>
      </section>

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
        <div
          style={{
            backgroundColor: '#f0f9ff',
            border: '1.5px solid #0284c7',
            borderRadius: '14px',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 850, color: '#003666' }}>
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
              style={{
                flex: '1 1 180px',
                minHeight: '44px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: '#003666',
                color: '#ffffff',
                fontSize: '0.84rem',
                fontWeight: 750,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>{isEs ? 'Entrar al espacio B2B' : 'Enter Clinic Platform (B2B)'}</span>
              <ArrowRight size={15} />
            </button>
            <a
              href="https://app.eternadx.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '9px',
                border: '1px solid #0284c7',
                backgroundColor: '#ffffff',
                color: '#003666',
                fontSize: '0.78rem',
                fontWeight: 750,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{isEs ? 'Portal Live' : 'Live Portal'}</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>

        {/* B2C Individual Door */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1.5px solid #cbd5e1',
            borderRadius: '14px',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 850, color: '#0f172a' }}>
                <Smartphone size={19} color="#0d9488" />
                {isEs ? 'Bienestar Individual (18+)' : 'Individual Wellness (18+)'}
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 8px', whiteSpace: 'nowrap' }}>
                {isEs ? 'DESDE €54' : 'FROM €54'}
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
              style={{
                flex: '1 1 180px',
                minHeight: '44px',
                borderRadius: '9px',
                border: '1px solid #003666',
                backgroundColor: '#ffffff',
                color: '#003666',
                fontSize: '0.84rem',
                fontWeight: 750,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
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

      {/* Visual Product Overview (Before vs After Infographic) */}
      <section
        aria-label={isEs ? 'Antes y después con ETERNA' : 'Before and after with ETERNA'}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '14px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '14px 18px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <div>
            <strong style={{ fontSize: '0.96rem', color: '#003666', display: 'block' }}>
              {isEs
                ? 'Antes: PDFs sueltos · Después: un solo ecosistema conectado'
                : 'Before: scattered PDFs · After: one connected ecosystem'}
            </strong>
            <span style={{ fontSize: '0.76rem', color: '#475569' }}>
              {isEs
                ? 'Misma cuenta sincronizada entre la clínica, la web y el móvil.'
                : 'Same account synced across the clinic dashboard, web browser & mobile app.'}
            </span>
          </div>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0f766e', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={14} />
            {isEs ? '18+ · No diagnóstico' : '18+ · Non-diagnostic'}
          </span>
        </div>
        <img
          src={beforeAfterImg}
          alt={
            isEs
              ? 'Comparativa visual antes y después de usar el ecosistema ETERNA'
              : 'Visual comparison before and after using the ETERNA ecosystem'
          }
          loading="lazy"
          style={{ width: '100%', height: 'auto', display: 'block', backgroundColor: '#f8fafc' }}
        />
      </section>

      {/* Scientific Credibility Strip */}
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
          {layers.map((layer) => {
            const Icon = layer.icon;
            return (
              <button
                key={layer.step}
                type="button"
                onClick={layer.onClick}
                style={{
                  textAlign: 'left',
                  backgroundColor: layer.bg,
                  border: `1px solid ${layer.border}`,
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 800, color: layer.color, letterSpacing: '0.04em' }}>
                      <Icon size={13} />
                      {layer.step}. {layer.tag}
                    </span>
                    <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#475569', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '2px 7px', whiteSpace: 'nowrap' }}>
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
      </section>

      {/* 3 Universal Quick FAQs */}
      {/* 15-Second Kit Selector */}
      <section
        aria-label={isEs ? 'Selector rápido en 15 segundos' : '15-second kit selector'}
        style={{
          backgroundColor: '#f0f9ff',
          border: '1px solid #bae6fd',
          borderRadius: '14px',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.96rem', color: '#003666' }}>
            {isEs ? '¿Qué kit elijo? (15 segundos)' : 'Which kit fits me? (15 seconds)'}
          </strong>
          {(hasDna || goal) && (
            <button
              type="button"
              onClick={() => { setHasDna(null); setGoal(null); }}
              style={{ border: 'none', background: 'transparent', color: '#0369a1', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {isEs ? 'Reiniciar' : 'Reset'}
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>
              {isEs ? '1. ¿Ya tienes un test de ADN (.TXT/.CSV)?' : '1. Do you already have raw DNA (.TXT/.CSV)?'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 'no', label: isEs ? 'No, empezar de cero' : 'No, starting fresh' },
                { id: 'yes', label: isEs ? 'Sí, ya lo tengo' : 'Yes, I have it' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHasDna(opt.id)}
                  style={{
                    minHeight: '38px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: hasDna === opt.id ? '1.5px solid #003666' : '1px solid #cbd5e1',
                    backgroundColor: hasDna === opt.id ? '#003666' : '#ffffff',
                    color: hasDna === opt.id ? '#ffffff' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>
              {isEs ? '2. ¿Qué buscas ahora?' : '2. What is your main goal right now?'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 'baseline', label: isEs ? 'Punto de partida' : 'Baseline map' },
                { id: 'progress', label: isEs ? 'Medir edad biológica' : 'Track aging pace' },
                { id: 'full', label: isEs ? 'Año completo' : 'Full guided year' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGoal(opt.id)}
                  style={{
                    minHeight: '38px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: goal === opt.id ? '1.5px solid #0d9488' : '1px solid #cbd5e1',
                    backgroundColor: goal === opt.id ? '#0d9488' : '#ffffff',
                    color: goal === opt.id ? '#ffffff' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {recommendation && (
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1.5px solid #0284c7',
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
                minHeight: '40px',
                padding: '0 14px',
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
          </div>
        )}
      </section>

      <section
        aria-label={isEs ? 'Preguntas frecuentes rápidas' : 'Quick universal FAQs'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '10px',
        }}
      >
        {universalFaqs.map((faq) => {
          const Icon = faq.icon;
          return (
            <div
              key={faq.q}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '13px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 800, color: '#003666' }}>
                <Icon size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                {faq.q}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.42 }}>{faq.a}</span>
            </div>
          );
        })}
      </section>

      {/* Neutral Indicative Pricing Footer Strip */}
      <section
        aria-label={isEs ? 'Resumen orientativo de precios' : 'Indicative pricing summary'}
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <HelpCircle size={15} color="#003666" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>
            {isEs ? 'Precios orientativos (EUR · USD · AED):' : 'Indicative pricing (EUR · USD · AED):'}
          </span>
          <span style={{ fontSize: '0.76rem', color: '#475569' }}>
            {isEs ? 'B2B Beta €0 · B2C desde €54 (GEN age €199)' : 'B2B Beta €0 · B2C from €54 (GEN age €199)'}
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={() => handleOpenView('b2b', 'pricing')}
            style={{
              minHeight: '36px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid #0284c7',
              backgroundColor: '#ffffff',
              color: '#003666',
              fontSize: '0.75rem',
              fontWeight: 750,
              cursor: 'pointer',
            }}
          >
            {isEs ? 'Planes B2B →' : 'B2B Pricing →'}
          </button>
          <button
            type="button"
            onClick={() => handleOpenView('b2c', 'pricing')}
            style={{
              minHeight: '36px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              fontSize: '0.75rem',
              fontWeight: 750,
              cursor: 'pointer',
            }}
          >
            {isEs ? 'Planes B2C →' : 'B2C Pricing →'}
          </button>
        </div>
      </section>
    </div>
  );
}
