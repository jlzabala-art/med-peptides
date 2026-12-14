'use client';

import React, { useState, useEffect } from 'react';
import { Award, Download } from 'lucide-react';
import { trackEvent } from '@/hooks/useAnalytics';

/**
 * PersonalizedScheduleBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a clean institutional personalization strip when `?to=<Client>`
 * is passed in the URL (e.g., `/pricing/compendium?lang=en&currency=USD&to=Nuria`).
 * Reads `window.location.search` post-mount when `recipientName` prop is omitted
 * to avoid SSR/hydration mismatches or `useSearchParams()` Suspense requirements.
 */
export default function PersonalizedScheduleBanner({
  recipientName = '',
  lang = 'en',
  pdfUrl = '',
}) {
  const [urlRecipient, setUrlRecipient] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const timer = setTimeout(() => {
      const sp = new URLSearchParams(window.location.search);
      const rawTo = sp.get('to');
      setUrlRecipient(rawTo ? String(rawTo).trim().slice(0, 80) : '');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const resolvedRecipient = String(recipientName || urlRecipient || '').trim().slice(0, 80);
  if (!resolvedRecipient) return null;

  const isEs = lang === 'es';

  return (
    <div
      className="no-print"
      style={{
        background: 'linear-gradient(90deg, #eff6ff 0%, #f0fdfa 100%)',
        borderBottom: '1px solid #bfdbfe',
        padding: '7px 16px',
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '22px',
              height: '22px',
              borderRadius: '6px',
              background: '#003666',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <Award size={13} />
          </span>
          <span style={{ fontSize: '0.78rem', color: '#0f172a', fontWeight: 500 }}>
            {isEs ? 'Preparado exclusivamente para ' : 'Prepared exclusively for '}
            <strong style={{ color: '#003666', fontWeight: 800 }}>{resolvedRecipient}</strong>
          </span>
          <span
            style={{
              fontSize: '0.67rem',
              fontWeight: 700,
              color: '#0f766e',
              background: '#ffffff',
              border: '1px solid #99f6e4',
              padding: '1px 7px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
            }}
          >
            {isEs ? 'Edición Personalizada' : 'Personalized Edition'}
          </span>
        </div>

        {pdfUrl && (
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackEvent('personalized_pdf_download', {
                recipient: resolvedRecipient,
                pdf_url: pdfUrl,
              });
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '6px',
              background: '#003666',
              color: '#ffffff',
              fontSize: '0.73rem',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={12} />
            <span>{isEs ? 'Descargar PDF Personalizado' : 'Download Personalized PDF'}</span>
          </a>
        )}
      </div>
    </div>
  );
}
