'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  Compass,
  Dna,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';

/**
 * EternaNeutralLanding
 * ─────────────────────────────────────────────────────────────────────────────
 * Independent, audience-neutral entry page for `/eterna` (when no B2B or B2C
 * audience is selected yet). Presents the full scientific narrative from the
 * official ETERNA® PDFs and offers two clean, symmetrical doors:
 *   1. Clinics & Professionals (B2B)
 *   2. Individual Wellness (18+)
 */
export default function EternaNeutralLanding({
  lang = 'en',
  onSelectAudience,
}) {
  const isEs = lang === 'es';

  const credibility = [
    { val: 'Illumina GSA', sub: isEs ? '~700.000 SNPs analizados' : '~700,000 SNPs analyzed' },
    { val: '891,135+', sub: isEs ? 'Asociaciones GWAS (EBI)' : 'GWAS associations (EBI)' },
    { val: '>400', sub: isEs ? 'Fármacos (PharmGKB/CPIC)' : 'Drugs (PharmGKB/CPIC)' },
    { val: '>1,000', sub: isEs ? 'Proteínas (reloj GrimAge)' : 'Proteins (GrimAge clock)' },
    { val: 'ISO 9001/13485', sub: isEs ? 'Precisión analítica >99.5%' : '>99.5% analytical precision' },
    { val: 'EU GDPR', sub: isEs ? 'Cifrado extremo a extremo' : 'End-to-end EU encryption' },
  ];

  const pillars = [
    {
      icon: Dna,
      color: '#0284c7',
      tag: isEs ? '1. MAPA FIJO' : '1. FIXED MAP',
      title: isEs ? 'GEN age / ProGen (ADN)' : 'GEN age / ProGen (DNA)',
      desc: isEs
        ? 'Tu base genética de por vida (1 sola vez o importando tu raw data .TXT/.CSV): 200+ rasgos, 14 dominios orgánicos y farmacogenética.'
        : 'Your lifetime genetic baseline (once in a lifetime or via raw data .TXT/.CSV): 200+ traits, 14 organ domains & pharmacogenetics.',
    },
    {
      icon: Activity,
      color: '#0d9488',
      tag: isEs ? '2. FOTO DINÁMICA' : '2. LIVE ENGINE',
      title: isEs ? 'ProAge™ y AgeScan' : 'ProAge™ & AgeScan',
      desc: isEs
        ? 'Mide tu edad biológica real (>1.000 proteínas) y 35/48 biomarcadores en sangre cada 6–12 meses para demostrar tu mejora.'
        : 'Measure your true biological age (>1,000 proteins) & 35/48 blood biomarkers every 6–12 months to prove measurable progress.',
    },
    {
      icon: Compass,
      color: '#003666',
      tag: isEs ? '3. BRÚJULA DIARIA' : '3. DAILY COMPASS',
      title: isEs ? 'App + 8 Wearables' : 'App + 8 Wearables',
      desc: isEs
        ? 'Conecta tu reloj o anillo actual y recibe recomendaciones personalizadas diarias con historial de 30 días y seguimiento semanal.'
        : 'Sync your existing watch or ring for personalized daily recommendations with a 30-day history & weekly completion tracking.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Neutral Editorial Hero */}
      <section
        style={{
          position: 'relative',
          borderRadius: '14px',
          overflow: 'hidden',
          minHeight: '250px',
          backgroundColor: '#00274c',
          border: '1px solid #cbd5e1',
          display: 'flex',
          alignItems: 'flex-end',
          boxShadow: '0 6px 22px rgba(0, 54, 102, 0.10)',
        }}
      >
        <img
          src="/images/products/eterna/hero_bg_epigenetic.webp"
          alt="ETERNA Precision Health Ecosystem"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,39,76,0.28) 0%, rgba(0,39,76,0.90) 100%)',
          }}
        />
        <div style={{ position: 'relative', zIndex: 1, padding: '1.6rem 1.5rem', color: '#ffffff', maxWidth: '760px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: 'fit-content', backgroundColor: 'rgba(13,148,136,0.92)', color: '#ffffff', fontSize: '0.68rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            <Sparkles size={12} />
            {isEs ? 'ECOSISTEMA MULTIÓMICO · BIENESTAR 18+' : 'MULTIOMIC ECOSYSTEM · 18+ WELLNESS'}
          </span>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.45rem, 3vw, 2.2rem)', fontWeight: 850, lineHeight: 1.12, letterSpacing: '-0.02em' }}>
            {isEs
              ? 'Tu ADN es tu mapa. Tu reloj, tu brújula.'
              : 'Your DNA is your map. Your watch, your compass.'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.94rem', color: 'rgba(255,255,255,0.92)', lineHeight: 1.45, maxWidth: '640px' }}>
            {isEs
              ? 'Tu edad no se mide en años, se mide en biología. Una sola plataforma que une genética, analíticas, proteómica y wearables — elige tu perfil para explorar.'
              : 'Your age is not measured in years — it is measured in biology. One unified platform bridging DNA, blood labs, proteomics & wearables — pick your path below.'}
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
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.96rem', fontWeight: 850, color: '#003666' }}>
                <Building2 size={18} color="#0284c7" />
                {isEs ? 'Clínicas y Profesionales (B2B)' : 'Clinics & Professionals (B2B)'}
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '999px', padding: '2px 8px' }}>
                {isEs ? 'BETA €0' : 'FREE BETA'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>
              {isEs
                ? 'Convierte cada consulta puntual en seguimiento anual con un panel marca blanca, alertas matinales, agentes IA y planes Free / Starter / Growth.'
                : 'Turn one-off visits into year-round retention with one white-label dashboard, morning alerts, AI briefings & Free / Starter / Growth tiers.'}
            </p>
            <div style={{ fontSize: '0.73rem', color: '#0369a1', fontWeight: 650 }}>
              {isEs
                ? '✓ Demo interactiva de 7 pasos · ✓ Feature Matrix B2B · ✓ Beta gratis hasta 31 ene 2027'
                : '✓ 7-step interactive demo · ✓ B2B Feature Matrix · ✓ Free Beta until 31 Jan 2027'}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => onSelectAudience('b2b')}
              style={{
                flex: '1 1 180px',
                minHeight: '42px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: '#003666',
                color: '#ffffff',
                fontSize: '0.82rem',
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
                minHeight: '42px',
                padding: '0 12px',
                borderRadius: '9px',
                border: '1px solid #0284c7',
                backgroundColor: '#ffffff',
                color: '#003666',
                fontSize: '0.76rem',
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
              <ExternalLink size={12} />
            </a>
          </div>
        </div>

        {/* B2C Individual Door */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            borderRadius: '14px',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.96rem', fontWeight: 850, color: '#0f172a' }}>
                <Smartphone size={18} color="#0d9488" />
                {isEs ? 'Bienestar Individual (18+)' : 'Individual Wellness (18+)'}
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 8px' }}>
                {isEs ? 'DESDE €54' : 'FROM €54'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>
              {isEs
                ? 'Deja de acumular PDFs sueltos. Explora tu App móvil y panel web, conecta tu reloj actual y configura tu plan en EUR, USD o AED.'
                : 'Stop collecting scattered PDFs. Preview the mobile app & web dashboard, sync your current watch & build your plan in EUR, USD or AED.'}
            </p>
            <div style={{ fontSize: '0.73rem', color: '#0f766e', fontWeight: 650 }}>
              {isEs
                ? '✓ ProGen (34p PDF) · ✓ ProAge™ (12p PDF) · ✓ Configurador EUR / USD / AED'
                : '✓ ProGen (34p PDF) · ✓ ProAge™ (12p PDF) · ✓ EUR / USD / AED Configurator'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectAudience('b2c')}
            style={{
              width: '100%',
              minHeight: '42px',
              borderRadius: '9px',
              border: '1px solid #003666',
              backgroundColor: '#ffffff',
              color: '#003666',
              fontSize: '0.82rem',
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
        </div>
      </section>

      {/* Scientific Credibility Strip (verified from ETERNA official PDFs) */}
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

      {/* How It All Fits Together (3-layer story) */}
      <section
        aria-label={isEs ? 'Cómo encajan las 3 capas' : 'How the 3 layers work together'}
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.96rem', color: '#003666' }}>
            {isEs ? 'Una plataforma. Un solo recorrido.' : 'One platform. One journey.'}
          </strong>
          <span style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={14} />
            {isEs ? 'Solo bienestar informativo (18+) · No diagnóstico' : 'Informational wellness only (18+) · Not diagnostic'}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.tag} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 800, color: p.color, letterSpacing: '0.04em' }}>
                  <Icon size={13} />
                  {p.tag}
                </span>
                <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{p.title}</strong>
                <span style={{ fontSize: '0.74rem', color: '#475569', lineHeight: 1.42 }}>{p.desc}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
