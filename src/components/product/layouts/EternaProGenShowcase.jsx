'use client';

import React, { useState } from 'react';
import {
  Activity,
  Apple,
  Dna,
  Download,
  ExternalLink,
  FileText,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

export const PROGEN_SAMPLE_PDF_URL =
  'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/public-docs/eterna/eterna-progen-sample-report.pdf';

const SCORE_BANDS = [
  { key: 'excellent', range: '≥ 70', en: 'Excellent', es: 'Excelente', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },
  { key: 'adequate', range: '55–69', en: 'Adequate', es: 'Adecuado', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { key: 'review', range: '40–54', en: 'Under review', es: 'En revisión', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  { key: 'priority', range: '< 40', en: 'Priority', es: 'Prioritario', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
];

const KEY_GENES = [
  { gene: 'ACE', en: 'Blood pressure & endurance', es: 'Presión y resistencia' },
  { gene: 'ACTN3', en: 'Power vs. endurance fibers', es: 'Fuerza vs. resistencia' },
  { gene: 'AMY1C', en: 'Carb / starch digestion', es: 'Digestión de carbohidratos' },
  { gene: 'APOE', en: 'Lipids & brain aging', es: 'Lípidos y cerebro' },
  { gene: 'BCO1', en: 'Beta-carotene → Vit A', es: 'Conversión Vitamina A' },
  { gene: 'BRCA1/2', en: 'DNA repair pathways', es: 'Reparación del ADN' },
  { gene: 'CETP', en: 'HDL / LDL balance', es: 'Equilibrio HDL / LDL' },
  { gene: 'COL1A1/5A1', en: 'Tendon & joint elasticity', es: 'Elasticidad tendinosa' },
  { gene: 'CYP1A2', en: 'Caffeine metabolism', es: 'Metabolismo cafeína' },
  { gene: 'FADS2', en: 'Omega-3 conversion', es: 'Conversión Omega-3' },
  { gene: 'MTHFR', en: 'Folate & methylation', es: 'Folato y metilación' },
  { gene: 'FOXO3', en: 'Cellular longevity', es: 'Longevidad celular' },
  { gene: 'FTO', en: 'Appetite & weight regulation', es: 'Apetito y peso' },
];

const DOMAINS = [
  {
    id: 'prevention',
    icon: ShieldCheck,
    color: '#0284c7',
    score: 55,
    statusEn: 'Adequate',
    statusEs: 'Adecuado',
    shortEn: 'Prevention',
    shortEs: 'Prevención',
    en: 'Prevention',
    es: 'Prevención',
    countEn: '11 body systems + 8 drug classes',
    countEs: '11 sistemas + 8 clases de fármacos',
    descEn: 'Pharmacogenetics (how your body responds to common medications) plus preventive genetic predispositions across every major body system.',
    descEs: 'Farmacogenética (cómo responde tu cuerpo a medicamentos habituales) y predisposiciones preventivas en los principales sistemas del organismo.',
    groupsEn: [
      { title: 'Pharmacogenetics (8 classes)', items: 'NSAIDs, Aspirin, Antihistamines, Salbutamol, Amoxicillin, Atorvastatin, Antivirals, Antifungals' },
      { title: '11 Body Systems', items: 'Musculoskeletal, Excretory, Skin/Hair (Integumentary), Nervous, Immune, Endocrine, Respiratory, Digestive, Reproductive, Circulatory' },
    ],
    groupsEs: [
      { title: 'Farmacogenética (8 clases)', items: 'AINEs, Aspirina, Antihistamínicos, Salbutamol, Amoxicilina, Atorvastatina, Antivirales y Antifúngicos' },
      { title: '11 Sistemas del cuerpo', items: 'Musculoesquelético, Excretor, Piel y Cabello, Nervioso, Inmune, Endocrino, Respiratorio, Digestivo, Reproductivo y Circulatorio' },
    ],
    sampleBars: [
      { labelEn: 'Hip osteoarthritis', labelEs: 'Artrosis de cadera', pct: -30.6 },
      { labelEn: 'Knee osteoarthritis', labelEs: 'Artrosis de rodilla', pct: 1.1 },
      { labelEn: 'Morphine toxicity', labelEs: 'Toxicidad morfina', pct: -25.7 },
    ],
  },
  {
    id: 'nutrition',
    icon: Apple,
    color: '#7c3aed',
    score: 47,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Nutrition',
    shortEs: 'Nutrición',
    en: 'Nutrition',
    es: 'Nutrición',
    countEn: 'Intolerances, vitamins & weight',
    countEs: 'Intolerancias, vitaminas y peso',
    descEn: 'Understand how your DNA handles gluten/celiac, egg, histamine, vitamin conversion (A, D, E, K, folate), minerals, and fat storage.',
    descEs: 'Entiende cómo procesa tu ADN el gluten/celiaquía, huevo, histamina, vitaminas (A, D, E, K, folato), minerales y metabolismo del peso.',
    groupsEn: [
      { title: 'Intolerances & Allergies', items: 'Celiac disease, Egg intolerance, Histamine intolerance, Lactose sensitivity' },
      { title: 'Vitamins, Minerals & Lipids', items: 'Iron, Magnesium, Potassium, Selenium, Sodium, Zinc, Vitamins A, C, D, E, K, Folate' },
      { title: 'Weight & Metabolism', items: 'Basal metabolic rate (BMR), BMI, Visceral fat, Insulin responsiveness, Leptin, Obesity' },
    ],
    groupsEs: [
      { title: 'Intolerancias y Alergias', items: 'Celiaquía, intolerancia al huevo, histamina y sensibilidad a la lactosa' },
      { title: 'Vitaminas, Minerales y Lípidos', items: 'Hierro, Magnesio, Potasio, Selenio, Sodio, Zinc, Vitaminas A, C, D, E, K y Folato' },
      { title: 'Peso y Metabolismo', items: 'Metabolismo basal (BMR), IMC, grasa visceral, sensibilidad a insulina, leptina y obesidad' },
    ],
    sampleBars: [
      { labelEn: 'Celiac disease', labelEs: 'Celiaquía', pct: -83.5 },
      { labelEn: 'Magnesium balance', labelEs: 'Equilibrio de magnesio', pct: -36.6 },
      { labelEn: 'Insulin responsiveness', labelEs: 'Respuesta a la insulina', pct: -21.2 },
    ],
  },
  {
    id: 'sports',
    icon: Activity,
    color: '#0f766e',
    score: 54,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Sports',
    shortEs: 'Deporte',
    en: 'Sports',
    es: 'Deporte',
    countEn: 'Cardio, force, injuries & recovery',
    countEs: 'Cardio, fuerza, lesiones y recuperación',
    descEn: 'Tailor training intensity, warm-ups, strength vs endurance focus, and recovery windows around your tendon and cardiovascular genetics.',
    descEs: 'Ajusta intensidad, calentamiento, fuerza frente a resistencia y tiempos de recuperación según tu genética cardiovascular y tendinosa.',
    groupsEn: [
      { title: 'Cardio & Force', items: 'VO2 max, Lung capacity, Post-exercise HR, Foot/Grip/Lower body strength' },
      { title: 'Injuries & Recovery', items: 'Achilles tendon, Ankle trauma, ACL injury, Bone fracture, Tendinitis, Creatine kinase, LDH, Sleep duration' },
    ],
    groupsEs: [
      { title: 'Cardio y Fuerza', items: 'VO2 máx, capacidad pulmonar, FC post-ejercicio y fuerza de pie/agarre/tren inferior' },
      { title: 'Lesiones y Recuperación', items: 'Tendón de Aquiles, esguince tobillo, LCA, fractura ósea, tendinitis, CK, LDH y duración del sueño' },
    ],
    sampleBars: [
      { labelEn: 'VO2 max potential', labelEs: 'Potencial VO2 máx', pct: -26.8 },
      { labelEn: 'Achilles tendon injury', labelEs: 'Lesión tendón Aquiles', pct: -100.0 },
      { labelEn: 'Heart rate during exercise', labelEs: 'FC durante ejercicio', pct: 15.0 },
    ],
  },
  {
    id: 'longevity',
    icon: Sparkles,
    color: '#ea580c',
    score: 46,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Longevity',
    shortEs: 'Longevidad',
    en: 'Longevity',
    es: 'Longevidad',
    countEn: 'Aesthetics + 13 key genes',
    countEs: 'Estética + 13 genes clave',
    descEn: 'Cellular aging markers, skin elasticity/pigmentation, telomere length, and 13 deeply profiled longevity & performance polymorphisms.',
    descEs: 'Marcadores de envejecimiento celular, elasticidad/pigmentación de la piel, longitud telomérica y 13 polimorfismos clave explicados.',
    groupsEn: [
      { title: 'Aesthetics & Skin', items: 'Dermis hydration, Facial hyperpigmentation, Complexion, Photosensitivity, Telomere length' },
      { title: '13 Key Polymorphisms', items: 'ACE, ACTN3, AMY1C, APOE, BCO1, BRCA1/2, CETP, COL1A1/COL5A1, CYP1A2, FADS2, MTHFR, FOXO3, FTO' },
    ],
    groupsEs: [
      { title: 'Estética y Piel', items: 'Hidratación dérmica, hiperpigmentación facial, luminosidad, fotosensibilidad y telómeros' },
      { title: '13 Polimorfismos clave', items: 'ACE, ACTN3, AMY1C, APOE, BCO1, BRCA1/2, CETP, COL1A1/COL5A1, CYP1A2, FADS2, MTHFR, FOXO3 y FTO' },
    ],
    sampleBars: [
      { labelEn: 'Telomere length', labelEs: 'Longitud telomérica', pct: -14.1 },
      { labelEn: 'Facial hyperpigmentation', labelEs: 'Hiperpigmentación facial', pct: -65.7 },
      { labelEn: 'Photosensitivity', labelEs: 'Fotosensibilidad', pct: 68.0 },
    ],
  },
  {
    id: 'social',
    icon: Users,
    color: '#334155',
    score: 45,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Social',
    shortEs: 'Social',
    en: 'Social',
    es: 'Social',
    countEn: 'Behavior, stress & habits',
    countEs: 'Conducta, estrés y hábitos',
    descEn: 'Behavioral tendencies linked to dopamine and serotonin pathways: stress resilience, empathy, sleep/stimulant sensitivity, and habit triggers.',
    descEs: 'Tendencias conductuales ligadas a dopamina y serotonina: resiliencia al estrés, empatía, sensibilidad a estimulantes y hábitos.',
    groupsEn: [
      { title: 'Personality & Resilience', items: 'Empathy, Extroversion, Neuroticism, Risk propensity, Aggressiveness' },
      { title: 'Habit Sensitivity', items: 'Alcohol consumption, Coffee consumption, Smoking cessation, Gambling inclination' },
    ],
    groupsEs: [
      { title: 'Personalidad y Resiliencia', items: 'Empatía, extraversión, neuroticismo, propensión al riesgo y agresividad' },
      { title: 'Sensibilidad a hábitos', items: 'Consumo de alcohol, café, abandono del tabaco e inclinación al juego' },
    ],
    sampleBars: [
      { labelEn: 'Neuroticism', labelEs: 'Neuroticismo', pct: -55.8 },
      { labelEn: 'Coffee consumption', labelEs: 'Consumo de café', pct: 37.3 },
      { labelEn: 'Risk propensity', labelEs: 'Propensión al riesgo', pct: -0.2 },
    ],
  },
];

function SampleRadarSvg({ isEs, activeId, onSelect }) {
  const cx = 210;
  const cy = 180;
  const maxR = 116;
  const order = ['sports', 'longevity', 'nutrition', 'prevention', 'social'];
  const scores = order.map((id) => DOMAINS.find((d) => d.id === id)).filter(Boolean);

  const point = (idx, pct) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 5;
    const r = (pct / 100) * maxR;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };
  const poly = (pct) => scores.map((_, i) => point(i, pct).join(',')).join(' ');
  const dataPoly = scores.map((s, i) => point(i, s.score).join(',')).join(' ');

  const zoneRings = [
    { value: 100, fill: 'rgba(13, 148, 136, 0.06)', stroke: '#cbd5e1', strokeWidth: 1 },
    { value: 70, fill: 'rgba(2, 132, 199, 0.05)', stroke: '#0284c7', strokeWidth: 1.25, dash: '4 3' },
    { value: 55, fill: 'rgba(245, 158, 11, 0.05)', stroke: '#e2e8f0', strokeWidth: 1 },
    { value: 40, fill: 'rgba(194, 65, 12, 0.06)', stroke: '#e2e8f0', strokeWidth: 1 },
  ];

  const labelOffsets = [
    { anchor: 'middle', dy: -8, radius: 130 },
    { anchor: 'start', dy: 0, radius: 120 },
    { anchor: 'start', dy: 6, radius: 124 },
    { anchor: 'end', dy: 6, radius: 124 },
    { anchor: 'end', dy: 0, radius: 120 },
  ];

  return (
    <svg
      viewBox="0 0 420 356"
      style={{ width: '100%', maxWidth: '460px', height: 'auto', display: 'block', margin: '0 auto' }}
      role="img"
      aria-label={isEs ? 'Gráfico radar interactivo ProGen' : 'ProGen interactive 5-domain radar chart'}
    >
      {zoneRings.map((z) => (
        <polygon
          key={z.value}
          points={poly(z.value)}
          fill={z.fill}
          stroke={z.stroke}
          strokeWidth={z.strokeWidth}
          strokeDasharray={z.dash || undefined}
        />
      ))}
      <polygon points={poly(20)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />
      <polygon points={poly(85)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />
      {scores.map((_, i) => {
        const [x, y] = point(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#cbd5e1" strokeWidth="1" />;
      })}
      {[40, 70, 100].map((v) => {
        const [tx, ty] = point(0, v);
        return (
          <text
            key={v}
            x={tx + 6}
            y={ty + 3}
            fontSize="8.5"
            fontWeight={v === 70 ? '700' : '600'}
            fill={v === 70 ? '#0369a1' : '#64748b'}
          >
            {v}
          </text>
        );
      })}
      <polygon points={dataPoly} fill="rgba(14, 165, 233, 0.22)" stroke="#0284c7" strokeWidth="2.4" strokeLinejoin="round" />
      {scores.map((s, i) => {
        if (s.id !== activeId) return null;
        const [dx, dy] = point(i, s.score);
        return (
          <line
            key={`spoke-${s.id}`}
            x1={cx}
            y1={cy}
            x2={dx}
            y2={dy}
            stroke={s.color}
            strokeWidth="2.2"
            strokeOpacity="0.55"
          />
        );
      })}
      {scores.map((s, i) => {
        const [dx, dy] = point(i, s.score);
        const cfg = labelOffsets[i];
        const [lx, ly] = point(i, cfg.radius);
        const isActive = s.id === activeId;
        return (
          <g
            key={s.id}
            style={{ cursor: 'pointer', outline: 'none' }}
            role="button"
            tabIndex={0}
            aria-label={`${isEs ? s.es : s.en}: ${s.score}/100`}
            onClick={() => onSelect(s.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(s.id);
              }
            }}
          >
            {isActive && (
              <circle cx={dx} cy={dy} r="12" fill={s.color} fillOpacity="0.18" />
            )}
            <circle cx={dx} cy={dy} r={isActive ? '6.5' : '4.5'} fill={isActive ? s.color : '#003666'} stroke="#ffffff" strokeWidth="2" />
            <text x={lx} y={ly + cfg.dy - 5} textAnchor={cfg.anchor} fontSize="12" fontWeight={isActive ? '800' : '700'} fill={isActive ? s.color : '#0f172a'}>
              {isEs ? s.shortEs : s.shortEn}
            </text>
            <text x={lx} y={ly + cfg.dy + 10} textAnchor={cfg.anchor} fontSize="11" fontWeight="800" fill={isActive ? s.color : '#0284c7'}>
              {s.score}/100
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function RiskProtectionBar({ label, pct, isEs }) {
  const clamped = Math.max(-100, Math.min(100, pct));
  const leftPercent = ((100 - clamped) / 200) * 100;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.73rem' }}>
        <span style={{ fontWeight: 650, color: '#1e293b' }}>{label}</span>
        <span style={{ fontWeight: 800, color: pct <= -15 ? '#0f766e' : pct >= 15 ? '#c2410c' : '#475569' }}>
          {pct > 0 ? `+${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`}
        </span>
      </div>
      <div style={{ position: 'relative', height: '11px', borderRadius: '999px', background: 'linear-gradient(90deg, #ea580c 0%, #f59e0b 32%, #cbd5e1 50%, #34d399 72%, #0d9488 100%)' }}>
        <span aria-hidden="true" style={{ position: 'absolute', top: '-2px', bottom: '-2px', left: '50%', width: '1.5px', backgroundColor: '#334155', opacity: 0.55 }} />
        <span
          title={`${label}: ${pct}%`}
          style={{
            position: 'absolute',
            top: '-3px',
            left: `calc(${leftPercent}% - 2px)`,
            width: '4px',
            height: '17px',
            borderRadius: '2px',
            backgroundColor: '#0f172a',
            boxShadow: '0 0 0 1.5px #ffffff',
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: '#64748b' }}>
        <span>{isEs ? '+100% Predisposición' : '+100% Predisposition'}</span>
        <span>0%</span>
        <span>{isEs ? '-100% Protección' : '-100% Protection'}</span>
      </div>
    </div>
  );
}

/**
 * EternaProGenShowcase
 * ─────────────────────────────────────────────────────────────────────────────
 * Visual, buyer-friendly overview of ETERNA® GEN age / ProGen based strictly
 * on the official 34-page `Genetic Risk Analysis (ProGen)` sample report PDF
 * hosted in Firebase Storage + `eternadx.com`.
 */
export default function EternaProGenShowcase({ lang = 'en' }) {
  const isEs = lang === 'es';
  const [activeId, setActiveId] = useState('prevention');
  const active = DOMAINS.find((d) => d.id === activeId) || DOMAINS[0];

  return (
    <section
      aria-label={isEs ? 'Vista visual del informe GEN age / ProGen' : 'GEN age / ProGen visual report overview'}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <style>{`
        .progen-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }
        .progen-main-split {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
          gap: 14px;
          align-items: stretch;
        }
        .progen-domain-strip {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 7px;
        }
        .progen-pdf-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 38px;
          padding: 0 14px;
          border-radius: 8px;
          background-color: #003666;
          color: #ffffff;
          font-size: 0.78rem;
          font-weight: 700;
          text-decoration: none;
          white-space: nowrap;
        }
        @media (max-width: 960px) {
          .progen-main-split {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 768px) {
          .progen-domain-strip {
            grid-template-columns: repeat(5, minmax(122px, 1fr));
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 4px;
          }
          .progen-pdf-btn {
            width: 100%;
          }
        }
        @media (max-width: 640px) {
          .progen-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>

      {/* Header + direct 34-page PDF CTA */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '580px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', fontWeight: 800, color: '#0369a1', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            <Dna size={13} />
            {isEs ? 'QUÉ INCLUYE TU INFORME REAL · PROGEN / GEN AGE' : 'INSIDE YOUR REAL REPORT · PROGEN / GEN AGE'}
          </span>
          <h2 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? 'Más de 200 rasgos biológicos explicados con gráficos claros' : '200+ biological traits translated into clear visual scores'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.45 }}>
            {isEs
              ? 'Una sola muestra de saliva analiza ~700.000 variantes (SNPs). En lugar de listas técnicas difíciles, recibes 5 áreas puntuadas de 0 a 100, barras visuales de riesgo/protección y recomendaciones prácticas.'
              : 'One simple saliva sample reads ~700,000 genetic variants (SNPs). Instead of dense gene tables, you receive 5 domains scored 0–100, visual risk-to-protection bars, and actionable lifestyle guidance.'}
          </p>
        </div>

        <a href={PROGEN_SAMPLE_PDF_URL} target="_blank" rel="noopener noreferrer" className="progen-pdf-btn">
          <FileText size={14} />
          <span>{isEs ? 'Ver informe real (PDF · 34 págs)' : 'View Sample Report (PDF · 34p)'}</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {/* 4 Buyer-Friendly KPIs (2x2 on mobile) */}
      <div className="progen-kpi-grid">
        {[
          { val: '~700,000', label: isEs ? 'Variantes ADN' : 'DNA variants (SNPs)', sub: isEs ? '1 sola vez en la vida' : 'Once in a lifetime' },
          { val: '200+', label: isEs ? 'Rasgos biológicos' : 'Biological traits', sub: isEs ? 'En 5 grandes áreas' : 'Across 5 core domains' },
          { val: '11 + 8', label: isEs ? 'Sistemas y fármacos' : 'Systems & drug classes', sub: isEs ? 'Incluye farmacogenética' : 'Includes pharmacogenetics' },
          { val: '.TXT + PDF', label: isEs ? 'Tus datos son tuyos' : 'Full data ownership', sub: isEs ? 'Informe 34 págs + crudo' : '34p report + raw file' },
        ].map((k) => (
          <div key={k.val} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '10px 12px' }}>
            <strong style={{ display: 'block', fontSize: '1.05rem', fontWeight: 850, color: '#003666' }}>{k.val}</strong>
            <span style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#1e293b' }}>{k.label}</span>
            <span style={{ fontSize: '0.67rem', color: '#64748b' }}>{k.sub}</span>
          </div>
        ))}
      </div>

      {/* Single Unified 5-Domain Selector Strip */}
      <div
        role="tablist"
        aria-label={isEs ? 'Dominios del informe ProGen' : 'ProGen report domains'}
        className="progen-domain-strip"
      >
        {DOMAINS.map((d) => {
          const Icon = d.icon;
          const isSel = d.id === active.id;
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={isSel}
              onClick={() => setActiveId(d.id)}
              style={{
                textAlign: 'left',
                padding: '9px 11px',
                borderRadius: '10px',
                border: isSel ? `1.5px solid ${d.color}` : '1px solid #e2e8f0',
                backgroundColor: isSel ? '#f0f9ff' : '#f8fafc',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                minHeight: '48px',
                transition: 'border-color 140ms ease, background-color 140ms ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: isSel ? 800 : 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                  <Icon size={13} color={d.color} />
                  {isEs ? d.shortEs : d.shortEn}
                </span>
                <strong style={{ fontSize: '0.76rem', color: d.color }}>{d.score}</strong>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                <div style={{ width: `${d.score}%`, height: '100%', backgroundColor: d.color, borderRadius: '999px' }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Split: Large Hero Radar + Live Domain Detail */}
      <div className="progen-main-split">
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.88rem', color: '#003666' }}>
                {isEs ? 'Radar interactivo (toca un área)' : 'Interactive radar (tap any area)'}
              </strong>
              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                {isEs ? 'Línea discontinua = objetivo Excelente (≥ 70)' : 'Dashed ring = Excellent target (≥ 70)'}
              </span>
            </div>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 9px' }}>
              PDF p.4
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 0' }}>
            <SampleRadarSvg isEs={isEs} activeId={active.id} onSelect={setActiveId} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: '6px' }}>
            {SCORE_BANDS.map((b) => (
              <div key={b.key} style={{ backgroundColor: b.bg, border: `1px solid ${b.border}`, borderRadius: '6px', padding: '5px 7px', fontSize: '0.66rem', color: b.color, fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>
                <span>{isEs ? b.es : b.en}</span> <span style={{ opacity: 0.85 }}>({b.range})</span>
              </div>
            ))}
          </div>
        </div>

        <div
          role="tabpanel"
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: active.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Área seleccionada' : 'Selected domain'}
              </span>
              <strong style={{ display: 'block', fontSize: '1.08rem', color: '#003666', marginTop: '1px' }}>{isEs ? active.es : active.en}</strong>
              <span style={{ display: 'block', fontSize: '0.72rem', color: '#64748b' }}>{isEs ? active.countEs : active.countEn}</span>
            </div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: active.score >= 55 ? '#0369a1' : '#b45309', backgroundColor: active.score >= 55 ? '#e0f2fe' : '#fef3c7', borderRadius: '999px', padding: '4px 10px' }}>
              {active.score}/100 · {isEs ? active.statusEs : active.statusEn}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.77rem', color: '#334155', lineHeight: 1.46 }}>
            {isEs ? active.descEs : active.descEn}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {(isEs ? active.groupsEs : active.groupsEn).map((g) => (
              <div key={g.title} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <strong style={{ display: 'block', fontSize: '0.73rem', color: '#003666', marginBottom: '2px' }}>{g.title}</strong>
                <span style={{ fontSize: '0.71rem', color: '#475569', lineHeight: 1.38 }}>{g.items}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 'auto', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isEs ? 'Cómo se leen tus barras (PDF pág. 2)' : 'How your bars read (sample from PDF p.2)'}
            </span>
            {active.sampleBars.map((bar) => (
              <RiskProtectionBar key={bar.labelEn} label={isEs ? bar.labelEs : bar.labelEn} pct={bar.pct} isEs={isEs} />
            ))}
          </div>
        </div>
      </div>

      {/* 13 Key Polymorphisms Compact Grid */}
      <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.8rem', color: '#003666' }}>
            {isEs ? '13 genes clave analizados en profundidad (págs. 25–30 del PDF)' : '13 key polymorphisms profiled in depth (PDF pp. 25–30)'}
          </strong>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '6px' }}>
          {KEY_GENES.map((g) => (
            <div key={g.gene} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '7px', padding: '6px 8px' }}>
              <strong style={{ display: 'block', fontSize: '0.73rem', color: '#0284c7' }}>{g.gene}</strong>
              <span style={{ fontSize: '0.67rem', color: '#475569', lineHeight: 1.3 }}>{isEs ? g.es : g.en}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Scientific Methodology & 6 Hallmarks of Aging (from Informe Genómico Integral) */}
      <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <strong style={{ fontSize: '0.8rem', color: '#003666' }}>
          {isEs ? 'Metodología científica y 6 Hallmarks del envejecimiento' : 'Scientific methodology & 6 Hallmarks of Aging'}
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '7px' }}>
          {[
            { k: 'Illumina GSA', v: isEs ? '~700.000 SNPs' : '~700,000 SNPs' },
            { k: 'GWAS Catalog (EBI)', v: isEs ? '891.135+ asociaciones' : '891,135+ associations' },
            { k: 'PharmGKB + CPIC', v: isEs ? '>400 fármacos' : '>400 medications' },
            { k: 'ISO 9001 / 13485', v: isEs ? '>99.5% precisión' : '>99.5% precision' },
          ].map((m) => (
            <div key={m.k} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '7px', padding: '7px 9px' }}>
              <strong style={{ display: 'block', fontSize: '0.73rem', color: '#003666' }}>{m.k}</strong>
              <span style={{ fontSize: '0.67rem', color: '#475569' }}>{m.v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(isEs
            ? ['Inestabilidad genómica', 'Telómeros', 'Epigenética', 'Inflammaging', 'Mitocondrias', 'Senescencia celular']
            : ['Genomic instability', 'Telomere shortening', 'Epigenetic drift', 'Inflammaging', 'Mitochondrial function', 'Cellular senescence']
          ).map((h) => (
            <span key={h} style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 9px' }}>
              {h}
            </span>
          ))}
        </div>
        <div style={{ fontSize: '0.70rem', color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#003666' }}>{isEs ? '8 enzimas farmacogenéticas: ' : '8 pharmacogenetic enzymes: '}</strong>
          CYP1A2 · CYP2D6 · CYP2C19 · CYP2C9 · CYP3A4/5 · VKORC1 · DPYD · SLCO1B1
          {' — '}
          {isEs ? 'pipeline en 3 capas: Ejecutiva → Clínica → Plan 12 semanas.' : '3-layer pipeline: Executive → Clinical → 12-week coaching plan.'}
        </div>
      </div>

      {/* Raw Data Import Callout */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 12px', borderRadius: '9px', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', fontSize: '0.74rem', color: '#115e59', lineHeight: 1.4 }}>
        <Sparkles size={15} color="#0d9488" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong style={{ color: '#003666' }}>
            {isEs ? '¿Ya te hiciste un test de ADN antes? Importa tu raw data (.TXT / .CSV)' : 'Already took a DNA test? Import your raw data (.TXT / .CSV)'}
          </strong>{' '}
          {isEs
            ? 'Si conservas el archivo crudo de un informe genético anterior (23andMe, AncestryDNA, MyHeritage, TellmeGen u otros compatibles), podemos importarlo para generar tu análisis ProGen sin repetir el kit de saliva.'
            : 'If you have the raw file from a previous genetic test (23andMe, AncestryDNA, MyHeritage, TellmeGen or compatible arrays), we can import it directly to generate your ProGen report — no new saliva kit required.'}
        </div>
      </div>

      {/* Bottom Trust / PDF Strip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '9px 12px', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', fontSize: '0.72rem', color: '#0c4a6e' }}>
        <span>
          <strong>{isEs ? 'Informacional (18+):' : 'Informational only (18+):'}</strong>{' '}
          {isEs
            ? 'Diseñado para priorizar hábitos y prevención. No constituye un diagnóstico médico.'
            : 'Designed to prioritize preventive actions & habits. Does not constitute a medical diagnosis.'}
        </span>
        <a
          href={PROGEN_SAMPLE_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 800, color: '#003666', textDecoration: 'underline' }}
        >
          <Download size={12} />
          <span>{isEs ? 'Descargar PDF de ejemplo (34 págs)' : 'Download sample PDF (34p)'}</span>
        </a>
      </div>
    </section>
  );
}
