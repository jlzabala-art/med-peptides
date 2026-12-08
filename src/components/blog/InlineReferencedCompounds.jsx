'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical } from '@/lib/icons';

function toPublicHref(url = '') {
  if (!url) return '/catalog';
  if (url.startsWith('/product/')) return url.replace('/product/', '/p/');
  if (url.startsWith('/protocol/')) return url.replace('/protocol/', '/proto/');
  return url;
}

/**
 * InlineReferencedCompounds — Compact live cards inside the article body
 * connecting clinical claims directly to Atlas monographs & protocols.
 */
export default function InlineReferencedCompounds({ links = [], isEs = false }) {
  if (!Array.isArray(links) || links.length === 0) return null;

  return (
    <div
      style={{
        margin: '1.75rem 0',
        padding: '14px 16px',
        borderRadius: '10px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#5f6368',
          marginBottom: 10,
        }}
      >
        <FlaskConical size={13} color="#1a73e8" />
        <span>{isEs ? 'Compuestos y Protocolos Referenciados' : 'Referenced Compounds & Protocols'}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
        {links.slice(0, 4).map((l, i) => {
          const isProto = l.url?.startsWith('/proto') || l.url?.startsWith('/protocol');
          return (
            <Link
              key={i}
              href={toPublicHref(l.url)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '9px 12px',
                borderRadius: '8px',
                background: '#ffffff',
                border: '1px solid #dadce0',
                textDecoration: 'none',
                color: '#202124',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, textTransform: 'uppercase', color: isProto ? '#0d9488' : '#1a73e8' }}>
                  {isProto ? (isEs ? 'Protocolo' : 'Protocol') : (isEs ? 'Monografía' : 'Monograph')}
                </div>
                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {l.label || l.name}
                </div>
              </div>
              <ArrowRight size={14} color="#5f6368" style={{ flexShrink: 0 }} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
