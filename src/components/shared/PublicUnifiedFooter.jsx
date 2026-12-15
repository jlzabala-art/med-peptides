"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  FlaskConical,
  Microscope,
  Briefcase,
  Compass,
  BookOpen,
} from '@/lib/icons';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '../common/BrandLogo';
import AtlasAiFooterBar from './AtlasAiFooterBar';
import './PublicUnifiedFooter.css';

const GUEST_FOOTER_SECTIONS = [
  {
    id: 'explore',
    title: 'Explore',
    titleMobile: 'Explore Atlas',
    titleEs: 'Explorar',
    icon: Compass,
    links: [
      { label: 'Atlas Blog', labelEs: 'Atlas Blog', href: '/blog' },
      { label: 'Discover', labelEs: 'Descubrir', href: '/discover' },
      { label: 'About Atlas', labelEs: 'Sobre Atlas', href: '/about' },
      { label: 'Contact', labelEs: 'Contacto', href: '/contact' },
    ],
  },
  {
    id: 'resources',
    title: 'Resources',
    titleMobile: 'Guides & Access',
    titleEs: 'Recursos',
    icon: BookOpen,
    links: [
      { label: 'Longevity & Wellness Guides', labelEs: 'Guías de Longevidad y Bienestar', href: '/blog?category=longevity' },
      { label: 'Metabolic & Recovery Science', labelEs: 'Ciencia Metabólica y Recuperación', href: '/blog?category=metabolic' },
      { label: 'Quality & Transparency', labelEs: 'Calidad y Transparencia', href: '/blog?category=quality-ops' },
      { label: 'Partner Sign In', labelEs: 'Acceso Partners', href: '/login' },
    ],
  },
];

const FOOTER_SECTIONS = [
  {
    id: 'therapeutics',
    title: 'Therapeutics',
    titleMobile: 'Therapeutics & Formulations',
    titleEs: 'Terapéutica',
    icon: FlaskConical,
    links: [
      { label: 'Clinical Peptide Monographs & Incretins', labelEs: 'Monografías Peptídicas Clínicas & Incretinas' },
      { label: 'EU GMP Hormone Pellets & Trocar Guide', labelEs: 'Pellets Hormonales EU GMP & Guía Trócar' },
      { label: 'Colway® Native Bio-Collagen', labelEs: 'Colway® Tropocolágeno Nativo' },
      { label: 'UltraPerson™ Clinical Nutraceuticals', labelEs: 'UltraPerson™ Nutracéutica Clínica' },
      { label: 'Pharmaceutical APIs & Compounding', labelEs: 'Materia Prima Farmacéutica & APIs' },
    ]
  },
  {
    id: 'diagnostics',
    title: 'Diagnostics & Pathways',
    titleMobile: 'Diagnostics & Clinical Pathways',
    titleEs: 'Diagnóstico & Vías',
    icon: Microscope,
    links: [
      { label: 'TeleTest® Laboratory Diagnostics', labelEs: 'TeleTest® Diagnóstico de Laboratorio' },
      { label: 'Bloodo™ Capillary Biomarkers (DBS)', labelEs: 'Diagnóstico Capilar DBS Bloodo™' },
      { label: 'ETERNA® Epigenetics & Multi-Omics', labelEs: 'ETERNA® Epigenética & Multi-Ómica' },
      { label: 'Clinical Protocols Directory', labelEs: 'Directorio de Protocolos Clínicos' },
    ]
  },
  {
    id: 'practitioner',
    title: 'Practitioner & Ops',
    titleMobile: 'Practitioner & Clinical Ops',
    titleEs: 'Portal Médico & B2B',
    icon: Briefcase,
    links: [
      { label: 'Physician & Clinic Portal (/dr)', labelEs: 'Portal Médico Facultativo (/dr)' },
      { label: 'Digital Compounding E-Rx', labelEs: 'Prescripción Electrónica (E-Rx)' },
      { label: 'B2B Wholesale Pricing', labelEs: 'Tarifario Mayorista B2B' },
      { label: 'Specimen & COA Verification', labelEs: 'Verificación de Lotes & COAs' },
    ]
  }
];

/**
 * PublicUnifiedFooter
 * ─────────────────────────────────────────────────────────────────────────────
 * Google Cloud Console compliant clinical and institutional footer.
 * Completely static & non-clickable as per strict specification.
 */
export default function PublicUnifiedFooter({ lang = 'en', minimal = false, hideAiBar = false }) {
  const workspace = usePublicWorkspace();
  const { user } = useAuth();
  const isGuest = !user;
  const activeSections = isGuest ? GUEST_FOOTER_SECTIONS : FOOTER_SECTIONS;
  const [currentLang, setCurrentLang] = useState(
    workspace?.lang === 'es' || workspace?.lang === 'en' ? workspace.lang : lang
  );

  // Sync URL ?lang= and localStorage after mount so SSR and initial client hydration match
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('lang');
    if (p === 'es' || p === 'en') {
      setCurrentLang(p);
      return;
    }
    try {
      const s = localStorage.getItem('atlas_portal_lang');
      if (s === 'es' || s === 'en') {
        setCurrentLang(s);
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  // Reactively sync footer language with workspace context, lang prop, and global language events
  useEffect(() => {
    const next = workspace?.lang || lang;
    if (next === 'es' || next === 'en') {
      setCurrentLang(next);
    }
  }, [workspace?.lang, lang]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onLangChanged = (e) => {
      const next = String(e?.detail?.lang || '').toLowerCase();
      if (next === 'es' || next === 'en') {
        setCurrentLang(next);
      }
    };
    window.addEventListener('atlas-language-changed', onLangChanged);
    return () => window.removeEventListener('atlas-language-changed', onLangChanged);
  }, []);

  const isEs = (workspace?.lang || currentLang || lang) === 'es';
  const [openMobileSections, setOpenMobileSections] = useState({});

  const toggleMobileSection = (id) => {
    setOpenMobileSections(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleLanguageChange = (nextLang) => {
    setCurrentLang(nextLang);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('atlas_portal_lang', nextLang);
        localStorage.setItem('atlas_catalog_lang', nextLang);
        window.dispatchEvent(new CustomEvent('atlas-language-changed', { detail: { lang: nextLang } }));
      } catch {
        /* ignore storage errors */
      }
      const url = new URL(window.location.href);
      url.searchParams.set('lang', nextLang);
      window.location.href = url.toString();
    }
  };

  const textStyle = {
    color: '#5f6368',
    textDecoration: 'none',
    cursor: 'default',
    pointerEvents: 'none'
  };

  if (minimal) {
    return (
      <footer
        id="public-unified-footer"
        className="public-unified-footer public-unified-footer-minimal"
      >
        <div className="public-footer-container public-footer-container-minimal">
          <div className="public-footer-copyright">
            © 2026 <strong style={{ color: '#202124' }}>Atlas Health Services</strong>. {isEs ? 'Todos los derechos reservados.' : 'All rights reserved.'}
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      id="public-unified-footer"
      className="public-unified-footer"
    >
      <div className="public-footer-container">
        
        {/* ── DESKTOP & TABLET VIEW (Clean 4-Column GCP Grid) ── */}
        <div className="public-footer-desktop-grid">
          
          {/* Column 1: Institutional Identity & Live Operational Status */}
          <div className="public-footer-brand-col">
            <div style={{ marginBottom: '0.65rem' }}>
              <BrandLogo variant="dark" showText={true} />
            </div>
            <p className="public-footer-desc">
              {isGuest
                ? (isEs
                    ? 'Investigación en longevidad, bienestar basado en evidencia y guías científicas claras para todos los perfiles.'
                    : 'Evidence-based longevity research, wellness insights, and accessible scientific guides for every reader.')
                : (isEs
                    ? 'Plataforma clínica de formulación magistral, diagnóstico multi-ómico cuantitativo y logística médica.'
                    : 'Clinical platform delivering pharmaceutical compounding, multi-omics telemetry, and cold-chain logistics.')}
            </p>
            
            <div className="gcp-status-pill">
              <span className="gcp-status-dot" />
              <span>{isEs ? 'Sistemas Operativos 100%' : 'All Systems Operational'}</span>
            </div>
          </div>

          {/* Columns: Simplified public links for guests; full institutional sections for signed-in users */}
          {activeSections.map((section) => {
            const SectionIcon = section.icon;
            return (
              <div key={section.id}>
                <div className="public-footer-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <SectionIcon size={14} style={{ color: '#5f6368', flexShrink: 0 }} />
                  <span>{isEs ? section.titleEs : section.title}</span>
                </div>
                <ul className="public-footer-links">
                  {section.links.map((link, idx) => (
                    <li key={idx}>
                      {link.href ? (
                        <Link href={link.href} style={{ color: '#5f6368', textDecoration: 'none' }}>
                          {isEs ? link.labelEs : link.label}
                        </Link>
                      ) : (
                        <span style={textStyle}>
                          {isEs ? link.labelEs : link.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

        </div>

        {/* ── MOBILE VIEW (Progressive Disclosure Accordions - GCP UX) ── */}
        <div className="public-footer-mobile-view">
          
          {/* Compact Mobile Brand & Status Header */}
          <div className="public-footer-mobile-header">
            <BrandLogo variant="dark" showText={true} />
            <div className="gcp-status-pill gcp-status-pill-mobile">
              <span className="gcp-status-dot" />
              <span>{isEs ? 'Sistemas OK' : 'Operational'}</span>
            </div>
          </div>

          {/* Mobile Capabilities / Sections List */}
          <div className="public-footer-mobile-accordions">
            {activeSections.map((section) => {
              const SectionIcon = section.icon;
              return (
                <div key={section.id} className="gcp-footer-accordion-item">
                  <div className="gcp-footer-accordion-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <SectionIcon size={14} style={{ color: '#5f6368', flexShrink: 0 }} />
                      <span className="gcp-footer-accordion-title">
                        {isEs ? section.titleEs : section.titleMobile}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* ── Universal Contextual Atlas AI Bar (Google Cloud UX) ── */}
        {!hideAiBar && (
          <div style={{ margin: '0 -16px 20px -16px' }}>
            <AtlasAiFooterBar lang={isEs ? 'es' : 'en'} />
          </div>
        )}

        {/* ── Bottom Utility Bar: Minimalist & Legal (Static GCP Style) ── */}
        <div className="public-footer-bottom">
          <div className="public-footer-copyright">
            © 2026 <strong style={{ color: '#202124' }}>Atlas Health Services</strong>. {isEs ? 'Todos los derechos reservados.' : 'All rights reserved.'}
          </div>

          <div className="public-footer-legal-links">
            <Link href="/privacy" className="public-footer-legal-link" style={{ color: '#5f6368', textDecoration: 'none' }}>
              {isEs ? 'Privacidad' : 'Privacy Policy'}
            </Link>
            <span className="public-footer-separator">•</span>
            <Link href="/terms" className="public-footer-legal-link" style={{ color: '#5f6368', textDecoration: 'none' }}>
              {isEs ? 'Términos' : 'Terms of Service'}
            </Link>
            {!isGuest && (
              <>
                <span className="public-footer-separator">•</span>
                <Link href="/regulatory" className="public-footer-legal-link" style={{ color: '#5f6368', textDecoration: 'none' }}>
                  {isEs ? 'Estándares Regulatorios (CPNP / CE-IVDR)' : 'Regulatory (CPNP / CE-IVDR)'}
                </Link>
                <span className="public-footer-separator">•</span>
                <Link href={`/brand?lang=${isEs ? 'es' : 'en'}`} className="public-footer-legal-link" style={{ color: '#003666', fontWeight: 600, textDecoration: 'none' }}>
                  {isEs ? 'Brandbook' : 'Brandbook'}
                </Link>
              </>
            )}
          </div>
        </div>

      </div>
    </footer>
  );
}
