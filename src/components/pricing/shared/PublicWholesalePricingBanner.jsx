'use client';

import React from 'react';
import { Lock } from '@/lib/icons';

/**
 * PublicWholesalePricingBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified guest-only notice across all `/pricing/*` routes making it explicit
 * that visible public prices represent standard Wholeseller rates, and that
 * signing in reveals personalized company/contract pricing.
 */
export default function PublicWholesalePricingBanner({
  isGuest = true,
  loginRedirect = '/pricing',
  lang = 'en',
  secondaryAction = false,
  style = undefined,
}) {
  if (!isGuest) return null;

  const isEs = String(lang || 'en').toLowerCase() === 'es';
  const defaultHref = `/login?redirect=${encodeURIComponent(loginRedirect || '/pricing')}`;

  const handleSignInClick = (e) => {
    if (typeof window === 'undefined') return;
    const currentPath = `${window.location.pathname}${window.location.search}`;
    if (currentPath) {
      e.preventDefault();
      window.location.assign(`/login?redirect=${encodeURIComponent(currentPath)}`);
    }
  };

  return (
    <div
      className="no-print"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '10px',
        padding: '10px 14px',
        marginBottom: '12px',
        borderRadius: '8px',
        background: '#eff6ff',
        border: '1px solid #bfdbfe',
        fontSize: '0.78rem',
        lineHeight: 1.45,
        color: '#1e3a8a',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 280px', minWidth: 0 }}>
        <Lock size={15} style={{ flexShrink: 0, color: '#1d4ed8' }} />
        <span>
          <strong>
            {isEs ? 'Tarifa Pública Wholeseller' : 'Public Wholeseller Pricing'}
          </strong>{' '}
          —{' '}
          {isEs
            ? 'Los precios mostrados corresponden a nuestra tarifa estándar de mayorista (Wholeseller). Inicia sesión con la cuenta de tu empresa para ver los precios personalizados aplicables a tu perfil.'
            : 'Displayed rates correspond to our standard public Wholeseller schedule. Sign in with your company account to view personalized pricing and contract terms for your organization.'}
        </span>
      </div>
      <a
        href={defaultHref}
        onClick={handleSignInClick}
        style={
          secondaryAction
            ? {
                padding: '5px 12px',
                borderRadius: '6px',
                background: '#ffffff',
                border: '1px solid #93c5fd',
                color: '#003666',
                fontSize: '0.74rem',
                fontWeight: 650,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }
            : {
                padding: '5px 12px',
                borderRadius: '6px',
                background: '#003666',
                color: '#ffffff',
                fontSize: '0.74rem',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }
        }
      >
        {isEs ? 'Iniciar sesión para ver tus precios →' : 'Sign In for Your Company Pricing →'}
      </a>
    </div>
  );
}
