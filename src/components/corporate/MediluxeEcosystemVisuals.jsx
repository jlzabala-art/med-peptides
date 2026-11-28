'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  FlaskConical,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from '@/lib/icons';

const FLAGSHIP_PRODUCTS = [
  {
    id: 'peptides',
    badge: 'FLAGSHIP INNOVATION',
    badgeColor: '#0f766e',
    badgeBg: '#f0fdfa',
    badgeBorder: '#99f6e4',
    title: 'Clinical Peptides (Vials & Pens)',
    subtitle: 'Lyophilized sterile vials (RP-HPLC ≥99%) & 3 mL pre-filled dosing pens across 100+ longevity & recovery protocols.',
    image: '/images/clinical/kit_10_vials.jpg',
    metric: '100+ Protocols',
    sharePct: 34,
    barColor: '#0d9488',
    href: '/pricing/peptides',
    cta: 'Peptides Schedule',
  },
  {
    id: 'pellets',
    badge: 'FLAGSHIP INNOVATION',
    badgeColor: '#003666',
    badgeBg: '#eff6ff',
    badgeBorder: '#bfdbfe',
    title: 'Subcutaneous Hormone Pellets (BHRT)',
    subtitle: 'EU GMP bioidentical hormone pellets (Estradiol, Testosterone, Progesterone) & sterile surgical trocar kits.',
    image: '/images/hormone_balance.png',
    metric: 'EU GMP · Trocars',
    sharePct: 24,
    barColor: '#1a73e8',
    href: '/pricing/pellets',
    cta: 'Pellets Schedule',
  },
  {
    id: 'compounding',
    badge: 'STERILE COMPOUNDING',
    badgeColor: '#15803d',
    badgeBg: '#f0fdf4',
    badgeBorder: '#bbf7d0',
    title: 'EU GMP Sterile & Custom Compounding',
    subtitle: 'Tailored sterile injectables, liposomal transdermals & precision formulations with full batch CoA traceability.',
    image: '/images/about_lab_realistic.png',
    metric: 'USP <797> / GMP',
    sharePct: 18,
    barColor: '#1e8e3e',
    href: '/compounding',
    cta: 'Compounding Lab',
  },
  {
    id: 'dna-profiling',
    badge: 'PREVENTATIVE WELLNESS',
    badgeColor: '#6d28d9',
    badgeBg: '#f5f3ff',
    badgeBorder: '#ddd6fe',
    title: 'Preventative Genomic Profiling (Non-Diagnostic)',
    subtitle: 'Non-invasive DNA & epigenetic longevity insights (biological age, nutrition, metabolism & trichology predisposition).',
    image: '/images/epigenetics_dna.png',
    metric: 'Non-Diagnostic',
    sharePct: 14,
    barColor: '#7c3aed',
    href: '/pricing/24genetics',
    cta: 'Genomic Panels',
  },
  {
    id: 'logistics-trade',
    badge: 'IMPORT / EXPORT & COLD-CHAIN',
    badgeColor: '#b45309',
    badgeBg: '#fffbeb',
    badgeBorder: '#fde68a',
    title: 'EU ↔ GCC Import/Export & 2–8 °C Logistics',
    subtitle: 'Importer of Record, customs clearance, multi-supplier consolidation & validated temperature-controlled air freight.',
    image: '/images/about_logistics_hub.png',
    metric: '2–5 Days Express',
    sharePct: 10,
    barColor: '#d97706',
    href: '/regulatory',
    cta: 'Trade & Compliance',
  },
];

const CORRIDOR_METRICS = [
  { label: 'Clinical Peptides & Pre-Filled Pens', value: '34%', pct: 34, color: '#0d9488' },
  { label: 'Subcutaneous Hormone Pellets (BHRT)', value: '24%', pct: 24, color: '#1a73e8' },
  { label: 'EU GMP Sterile & Custom Compounding', value: '18%', pct: 18, color: '#1e8e3e' },
  { label: 'Preventative DNA & Epigenetic Profiling', value: '14%', pct: 14, color: '#7c3aed' },
  { label: 'Aesthetic Injectables & Lab Equipment', value: '10%', pct: 10, color: '#d97706' },
];

export function MediluxeEcosystemDiagram() {
  return (
    <div className="ml-eco-card">
      <div className="ml-eco-header">
        <div>
          <div className="ml-eco-kicker">INTEGRATED ARCHITECTURE · EU ↔ UAE / GCC</div>
          <h3 className="ml-eco-title">How Mediluxe Connects Science, Platforms &amp; Cross-Border Logistics</h3>
        </div>
        <span className="ml-eco-pill">2 Digital Platforms · 1 Supply Backbone</span>
      </div>

      {/* Responsive 3-column GCP Architecture Flow (stacks cleanly on mobile) */}
      <div className="ml-eco-grid">
        {/* Column 1: Supply & Compounding */}
        <div className="ml-eco-node ml-eco-node--supply">
          <div className="ml-eco-node-head">
            <FlaskConical size={15} style={{ color: '#003666' }} />
            <span>01 · EUROPEAN SUPPLY &amp; COMPOUNDING</span>
          </div>
          <div className="ml-eco-node-body">
            <div className="ml-eco-chip">EU GMP Manufacturers</div>
            <div className="ml-eco-chip">Sterile Compounding Labs</div>
            <div className="ml-eco-chip">Peptides &amp; Hormone Pellets</div>
            <div className="ml-eco-chip">Preventative DNA Labs</div>
          </div>
        </div>

        {/* Column 2: Dual Digital Platforms (Atlas + Eterna) */}
        <div className="ml-eco-center">
          <Link href="/partners/suppliers?from=mediluxe" className="ml-eco-platform ml-eco-platform--atlas">
            <div className="ml-eco-platform-top">
              <span className="ml-eco-platform-tag">ATLAS B2B PLATFORM</span>
              <ArrowRight size={14} />
            </div>
            <div className="ml-eco-platform-title">Suppliers ↔ Clinics &amp; Physicians</div>
            <div className="ml-eco-platform-sub">
              Multi-currency tariffs, consolidated POs, dosing calculators, protocols &amp; Atlas AI.
            </div>
          </Link>

          <Link href="/eterna" className="ml-eco-platform ml-eco-platform--eterna">
            <div className="ml-eco-platform-top">
              <span className="ml-eco-platform-tag ml-eco-platform-tag--eterna">ETERNA WELLNESS PLATFORM</span>
              <ArrowRight size={14} />
            </div>
            <div className="ml-eco-platform-title">Patients ↔ Physicians (Wellness)</div>
            <div className="ml-eco-platform-sub">
              Non-diagnostic DNA insights, biological age tracking &amp; guided longevity care journeys.
            </div>
          </Link>
        </div>

        {/* Column 3: Import/Export & Cold-Chain */}
        <div className="ml-eco-node ml-eco-node--logistics">
          <div className="ml-eco-node-head">
            <Globe size={15} style={{ color: '#0d9488' }} />
            <span>03 · IMPORT/EXPORT &amp; COLD-CHAIN</span>
          </div>
          <div className="ml-eco-node-body">
            <div className="ml-eco-chip">Importer of Record (EU ↔ GCC)</div>
            <div className="ml-eco-chip">MOHAP · DHA · MOPH · SFDA</div>
            <div className="ml-eco-chip">Validated 2–8 °C Air Freight</div>
            <div className="ml-eco-chip">Batch CoA Traceability</div>
          </div>
        </div>
      </div>

      {/* Compact SVG Horizontal Pipeline Bar (GCP Telemetry Style) */}
      <div className="ml-eco-chart-box">
        <div className="ml-eco-chart-head">
          <span className="ml-eco-chart-title">Portfolio &amp; Clinical Demand Mix (580+ Active SKUs)</span>
          <span className="ml-eco-chart-sub">Flagship focus on Peptides, Hormone Pellets &amp; EU GMP Compounding</span>
        </div>

        {/* Stacked proportional bar */}
        <div className="ml-eco-stacked-bar" role="img" aria-label="Mediluxe portfolio mix: 34% Peptides, 24% Hormone Pellets, 18% Compounding, 14% Preventative DNA, 10% Aesthetics and Lab Equipment">
          {CORRIDOR_METRICS.map((m) => (
            <div
              key={m.label}
              style={{ width: `${m.pct}%`, backgroundColor: m.color }}
              title={`${m.label}: ${m.value}`}
            />
          ))}
        </div>

        {/* Legend & exact horizontal bars */}
        <div className="ml-eco-legend-grid">
          {CORRIDOR_METRICS.map((m) => (
            <div key={m.label} className="ml-eco-legend-item">
              <div className="ml-eco-legend-top">
                <span className="ml-eco-legend-dot" style={{ backgroundColor: m.color }} />
                <span className="ml-eco-legend-label">{m.label}</span>
                <span className="ml-eco-legend-val">{m.value}</span>
              </div>
              <div className="ml-eco-mini-track">
                <div className="ml-eco-mini-fill" style={{ width: `${m.pct}%`, backgroundColor: m.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MediluxeVisualGallery() {
  return (
    <div className="ml-visual-gallery">
      {FLAGSHIP_PRODUCTS.map((item) => (
        <article key={item.id} className="ml-visual-card">
          <div className="ml-visual-media">
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              className="ml-visual-img"
            />
            <span
              className="ml-visual-metric-pill"
              style={{ color: item.badgeColor, backgroundColor: item.badgeBg, borderColor: item.badgeBorder }}
            >
              {item.metric}
            </span>
          </div>
          <div className="ml-visual-body">
            <div className="ml-visual-kicker" style={{ color: item.badgeColor }}>
              {item.badge}
            </div>
            <h3 className="ml-visual-title">{item.title}</h3>
            <p className="ml-visual-desc">{item.subtitle}</p>
            <div className="ml-visual-footer">
              <Link href={item.href} className="gcp-btn-secondary ml-gcp-btn-neutral ml-visual-cta">
                <span>{item.cta}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
