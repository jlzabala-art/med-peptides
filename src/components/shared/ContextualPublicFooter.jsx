'use client';

import React from 'react';
import Link from 'next/link';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function ContextualPublicFooter({ initialLang = '', variant = 'home' }) {
  const [lang] = useSyncedLanguage(initialLang);
  const isEs = lang === 'es';
  const isDiscover = variant === 'discover';

  return (
    <footer
      style={{
        background: '#ffffff',
        borderTop: '1px solid #dadce0',
        padding: '32px 16px',
        marginTop: '16px',
      }}
    >
      <div
        style={{
          maxWidth: '1160px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '24px',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#202124', marginBottom: '6px' }}>
            {isDiscover ? 'Atlas Health Services · Discover' : 'Atlas Health Services'}
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5, color: '#5f6368' }}>
            {isEs
              ? 'Ecosistema de medicina de precisión: conecta a usuarios B2C con Clínicas Certificadas Atlas y Suppliers verificados bajo estándares ISO 15189 y GMP.'
              : 'Precision medicine ecosystem connecting B2C individuals with Atlas Certified Clinics and verified suppliers under ISO 15189 and GMP standards.'}
          </p>
        </div>

        <div>
          <div style={colHeader}>
            {isEs ? 'Para Usuarios (B2C)' : 'For Consumers (B2C)'}
          </div>
          <div style={colLinks}>
            <Link href="/discover" style={footerLink}>
              {isEs ? 'Triaje Guiado 60s' : '60s Guided Triage'}
            </Link>
            <Link href="/skin-hair-report" style={footerLink}>DermaHair DNA™</Link>
            <Link href="/pricing/24genetics" style={footerLink}>24Genetics Panels</Link>
            <Link href="/pricing/bloodo" style={footerLink}>Bloodo DBS Labs</Link>
          </div>
        </div>

        <div>
          <div style={colHeader}>
            {isEs ? 'Para Clínicas y Suppliers (B2B)' : 'For Clinics & Suppliers (B2B)'}
          </div>
          <div style={colLinks}>
            <Link href="/partners/doctors" style={footerLink}>
              {isEs ? 'Portal Clínicas y Médicos' : 'Clinics & Physicians Portal'}
            </Link>
            <Link href="/contact?type=supplier" style={footerLink}>
              {isEs ? 'Aplicar como Supplier' : 'Apply as Supplier'}
            </Link>
            <Link href="/auth?tab=register&type=professional" style={footerLink}>
              {isEs ? 'Registro Profesional' : 'Professional Sign-Up'}
            </Link>
          </div>
        </div>

        <div>
          <div style={colHeader}>
            {isEs ? 'Ciencia y Cumplimiento' : 'Science & Compliance'}
          </div>
          <div style={colLinks}>
            <Link href="/blog" style={footerLink}>
              {isEs ? 'Academia Científica' : 'Scientific Academy'}
            </Link>
            <Link href="/regulatory" style={footerLink}>
              {isEs ? 'Calidad ISO 15189 / GMP' : 'ISO 15189 & GMP Quality'}
            </Link>
            <Link href="/faq" style={footerLink}>FAQ</Link>
            <Link href="/terms" style={footerLink}>
              {isEs ? 'Aviso Legal y Privacidad' : 'Legal & Privacy'}
            </Link>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: '1160px',
          margin: '24px auto 0',
          paddingTop: '16px',
          borderTop: '1px solid #e8eaed',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '0.78rem',
          color: '#5f6368',
        }}
      >
        <span>© {new Date().getFullYear()} Atlas Health Services.</span>
        <span>
          {isEs
            ? 'Uso informativo y de triaje clínico. Las fórmulas Rx requieren valoración y firma médica.'
            : 'Informational & clinical triage use. Rx formulations require licensed physician evaluation.'}
        </span>
      </div>
    </footer>
  );
}

const colHeader = {
  fontWeight: 700,
  fontSize: '0.78rem',
  color: '#202124',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  marginBottom: '8px',
};

const colLinks = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '0.84rem',
};

const footerLink = {
  color: '#1a73e8',
  textDecoration: 'none',
  fontWeight: 500,
};
