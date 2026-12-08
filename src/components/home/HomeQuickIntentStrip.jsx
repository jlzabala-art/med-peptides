'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Search, User, Stethoscope, Building2, ArrowRight, Sparkles } from '@/lib/icons';

const ROLE_PORTAL_MAP = {
  admin: { label: 'Admin Console', href: '/admin' },
  doctor: { label: 'Doctor Portal', href: '/doctor' },
  medical_director: { label: 'Doctor Portal', href: '/doctor' },
  fagron_doctor: { label: 'Doctor Portal', href: '/doctor' },
  clinic: { label: 'Clinic Portal', href: '/clinic' },
  patient: { label: 'Patient Portal', href: '/patient' },
  wholesaler: { label: 'Partner Portal', href: '/wholesaler' },
  wholeseller: { label: 'Partner Portal', href: '/wholesaler' },
  supplier: { label: 'Supplier Portal', href: '/supplier' },
  pharmacy: { label: 'Pharmacy Portal', href: '/pharmacy' },
  compounding_pharmacy: { label: 'Pharmacy Portal', href: '/pharmacy' },
};

const INTENT_CARDS = [
  {
    id: 'patient',
    title: 'Patients & Longevity',
    subtitle: 'Biomarker testing (NAD+, DNA), evidence guides & protocols.',
    cta: 'Explore Protocols & Blog',
    href: '/proto',
    secondaryLabel: 'Atlas Blog',
    secondaryHref: '/blog',
    icon: User,
    accent: '#7c3aed',
    bg: '#f5f3ff',
  },
  {
    id: 'clinic',
    title: 'Physicians & Clinics',
    subtitle: 'Clinical catalog, dosing calculator & prescription workflows.',
    cta: 'Browse Clinical Catalog',
    href: '/collection/peptides',
    secondaryLabel: 'Calculator',
    secondaryHref: '/calculator',
    icon: Stethoscope,
    accent: '#0d9488',
    bg: '#f0fdfa',
  },
  {
    id: 'b2b',
    title: 'Partners & B2B Supply',
    subtitle: 'EU pharma wholesale, compounding supply & equipment RFQs.',
    cta: 'Partner & Supply Hub',
    href: '/partners',
    secondaryLabel: 'Request Quote',
    secondaryHref: '/rfq',
    icon: Building2,
    accent: '#003666',
    bg: '#eff6ff',
  },
];

/**
 * HomeQuickIntentStrip — Google Cloud-inspired unified entry strip.
 * Reduces friction on `/` by combining one unified search trigger,
 * 3 clear role/intent cards, and a direct portal shortcut for signed-in users.
 */
export default function HomeQuickIntentStrip({ activeRole, onOpenSearch, onAudienceChange }) {
  const router = useRouter();
  const portalTarget = activeRole && activeRole !== 'guest' ? ROLE_PORTAL_MAP[activeRole] : null;

  return (
    <section
      aria-label="Quick navigation and search"
      style={{
        maxWidth: '1200px',
        width: '100%',
        margin: '0 auto',
        padding: '0 clamp(16px, 3vw, 24px)',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '14px',
          padding: 'clamp(16px, 2.5vw, 24px)',
          boxShadow: '0 1px 3px rgba(60, 64, 67, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Top row: unified search bar + signed-in portal shortcut */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '12px',
            justifyContent: 'space-between',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenSearch?.()}
            style={{
              flex: '1 1 320px',
              minHeight: '46px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '0 16px',
              background: '#f8f9fa',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              color: '#5f6368',
              fontSize: '0.9375rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
              <Search size={18} style={{ flexShrink: 0, color: '#003666' }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Search peptides, NAD+ / DNA tests, protocols, or articles…
              </span>
            </span>
            <kbd
              style={{
                fontSize: '0.75rem',
                padding: '2px 8px',
                borderRadius: '6px',
                background: '#ffffff',
                border: '1px solid #dadce0',
                color: '#5f6368',
                flexShrink: 0,
              }}
            >
              ⌘K
            </kbd>
          </button>

          {portalTarget && (
            <button
              type="button"
              onClick={() => router.push(portalTarget.href)}
              style={{
                minHeight: '46px',
                padding: '0 18px',
                borderRadius: '10px',
                background: '#003666',
                color: '#ffffff',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.875rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Sparkles size={16} />
              <span>Open {portalTarget.label}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>

        {/* Bottom row: 3 clear intent paths */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
          }}
        >
          {INTENT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                style={{
                  border: '1px solid #e8eaed',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  background: '#fcfcfd',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '9px',
                      background: card.bg,
                      color: card.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#202124' }}>
                      {card.title}
                    </div>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#5f6368', lineHeight: 1.4 }}>
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (card.id === 'patient') onAudienceChange?.('consumer');
                      if (card.id === 'clinic') onAudienceChange?.('clinic');
                      if (card.id === 'b2b') onAudienceChange?.('supplier');
                      router.push(card.href);
                    }}
                    style={{
                      minHeight: '36px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid #dadce0',
                      background: '#ffffff',
                      color: '#202124',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{card.cta}</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push(card.secondaryHref)}
                    style={{
                      minHeight: '36px',
                      padding: '6px 8px',
                      border: 'none',
                      background: 'transparent',
                      color: '#5f6368',
                      fontSize: '0.8125rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    {card.secondaryLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
