'use client';

import React from 'react';
import Link from 'next/link';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function DiscoverFooter({ initialLang = '' }) {
  const [lang] = useSyncedLanguage(initialLang);
  const isEs = lang === 'es';

  return (
    <footer
      style={{
        background: '#ffffff',
        borderTop: '1px solid #dadce0',
        padding: '32px 16px',
        marginTop: '24px',
      }}
    >
      <div
        style={{
          maxWidth: '1120px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '24px',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#202124', marginBottom: '6px' }}>
            Atlas Health Services · Discover
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5, color: '#5f6368' }}>
            {isEs
              ? 'Puerta de entrada B2C de precisión: descubre tu perfil biológico y actívalo directamente con Clínicas Certificadas Atlas.'
              : 'B2C precision discovery gateway: explore your biological profile and activate it directly with Atlas Certified Clinics.'}
          </p>
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#202124', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
            {isEs ? 'Experiencias B2C' : 'B2C Experiences'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.84rem' }}>
            <Link href="/skin-hair-report" style={footerLink}>DermaHair DNA™</Link>
            <Link href="/pricing/24genetics" style={footerLink}>24Genetics Panels</Link>
            <Link href="/pricing/bloodo" style={footerLink}>Bloodo DBS Labs</Link>
            <Link href="/blog" style={footerLink}>{isEs ? 'Academia Científica' : 'Scientific Academy'}</Link>
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#202124', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
            {isEs ? 'Red B2B Atlas' : 'Atlas B2B Network'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.84rem' }}>
            <Link href="/partners/doctors" style={footerLink}>
              {isEs ? 'Portal para Clínicas y Médicos' : 'Clinics & Physicians Portal'}
            </Link>
            <Link href="/contact?type=supplier" style={footerLink}>
              {isEs ? 'Aplicar como Supplier' : 'Apply as Supplier'}
            </Link>
            <Link href="/auth?tab=register&type=professional" style={footerLink}>
              {isEs ? 'Registro Profesional' : 'Professional Sign-Up'}
            </Link>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: '1120px',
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

const footerLink = {
  color: '#1a73e8',
  textDecoration: 'none',
  fontWeight: 500,
};
