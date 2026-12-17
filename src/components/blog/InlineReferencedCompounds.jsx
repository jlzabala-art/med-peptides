'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical } from '@/lib/icons';
import { useAuth } from '@/context/AuthContext';

export const COMPOUND_MATCHERS = [
  { re: /\bglow\b/i, label: 'GLOW (BPC-157 / TB-500 / GHK-Cu)', url: '/p/glow', kind: 'Monograph' },
  { re: /\bghk[\s-]?cu\b|copper\s*tripeptide/i, label: 'GHK-Cu (Copper Tripeptide-1)', url: '/p/ghk-cu', kind: 'Monograph' },
  { re: /\bkpv\b/i, label: 'KPV (Tripeptide)', url: '/p/kpv', kind: 'Monograph' },
  { re: /\bll[\s-]?37\b|cathelicidin/i, label: 'LL-37 (Cathelicidin)', url: '/p/ll-37', kind: 'Monograph' },
  { re: /\bbpc[\s-]?157\b/i, label: 'BPC-157', url: '/p/bpc-157', kind: 'Monograph' },
  { re: /\btb[\s-]?500\b|thymosin\s*beta[\s-]?4/i, label: 'TB-500 (Thymosin Beta-4)', url: '/p/tb-500', kind: 'Monograph' },
  { re: /\bretatrutide\b/i, label: 'Retatrutide', url: '/p/retatrutide', kind: 'Monograph' },
  { re: /\btirzepatide\b/i, label: 'Tirzepatide', url: '/p/tirzepatide', kind: 'Monograph' },
  { re: /\bsemaglutide\b/i, label: 'Semaglutide', url: '/p/semaglutide', kind: 'Monograph' },
  { re: /\bepitalon\b|epithalon/i, label: 'Epitalon', url: '/p/epitalon', kind: 'Monograph' },
  { re: /\bss[\s-]?31\b|elamipretide/i, label: 'SS-31 (Elamipretide)', url: '/p/ss-31', kind: 'Monograph' },
  { re: /\bmots[\s-]?c\b/i, label: 'MOTS-c', url: '/p/mots-c', kind: 'Monograph' },
  { re: /\bnad\+?\b/i, label: 'NAD+ Cellular Support', url: '/p/nad', kind: 'Monograph' },
  { re: /\bsemax\b/i, label: 'Semax', url: '/p/semax', kind: 'Monograph' },
  { re: /\bselank\b/i, label: 'Selank', url: '/p/selank', kind: 'Monograph' },
  { re: /\bthymalin\b/i, label: 'Thymalin', url: '/p/thymalin', kind: 'Monograph' },
  { re: /\bthymosin\s*alpha[\s-]?1\b/i, label: 'Thymosin Alpha-1', url: '/p/thymosin-alpha-1', kind: 'Monograph' },
  { re: /\bsermorelin\b/i, label: 'Sermorelin', url: '/p/sermorelin', kind: 'Monograph' },
  { re: /\bipamorelin\b/i, label: 'Ipamorelin', url: '/p/ipamorelin', kind: 'Monograph' },
  { re: /\bcjc[\s-]?1295\b/i, label: 'CJC-1295', url: '/p/cjc-1295', kind: 'Monograph' },
  { re: /\blatanoprost\b/i, label: 'Latanoprost', url: '/p/latanoprost', kind: 'Monograph' },
  { re: /\b24gen(?:omics|etics)\b/i, label: '24Genomics Precision Nutrition', url: '/patient/dna-report', kind: 'Diagnostic' },
  { re: /\btrichotest\b/i, label: 'TrichoTest™ Pharmacogenetic Panel', url: '/skin-hair-report', kind: 'Diagnostic' },
  { re: /\btelotest\b/i, label: 'TeloTest™ Cellular Aging Panel', url: '/protocol-finder', kind: 'Diagnostic' },
];

function toPublicHref(url = '') {
  if (!url) return '/protocol-finder';
  if (url.startsWith('/product/')) return url.replace('/product/', '/p/');
  if (url.startsWith('/protocol/')) return url.replace('/protocol/', '/proto/');
  return url;
}

/**
 * InlineReferencedCompounds — Role-aware clinical monograph & diagnostic cards.
 * Never displays commercial pricing or B2B SKUs when viewed by customers/patients/public.
 */
export default function InlineReferencedCompounds({ post = null, links = [], isEs = false }) {
  const { user, userProfile } = useAuth() || {};
  const role = String(userProfile?.role || user?.role || '').toLowerCase();
  const isClinicalOrB2B = ['admin', 'doctor', 'clinic', 'wholeseller', 'wholesaler', 'account_manager', 'manager'].includes(role);

  const resolvedLinks = useMemo(() => {
    if (Array.isArray(links) && links.length > 0) return links;
    if (!post) return [];
    const haystack = [
      post.title || '',
      post.excerpt || '',
      Array.isArray(post.tags) ? post.tags.join(' ') : '',
      Array.isArray(post.body) ? post.body.map((b) => b.content || '').join(' ') : '',
    ].join(' ');
    const found = [];
    const seen = new Set();
    for (const m of COMPOUND_MATCHERS) {
      if (m.re.test(haystack) && !seen.has(m.url)) {
        seen.add(m.url);
        found.push({ label: m.label, url: m.url, kind: m.kind });
      }
      if (found.length >= 4) break;
    }
    return found;
  }, [links, post]);

  if (!resolvedLinks.length) return null;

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
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 10,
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
          }}
        >
          <FlaskConical size={13} color="#1a73e8" />
          <span>{isEs ? 'Activos y Tests Referenciados' : 'Referenced Compounds & Diagnostics'}</span>
        </div>
        {!isClinicalOrB2B && (
          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
            {isEs ? 'Fichas educativas · Consulta con tu especialista' : 'Educational reference · Ask your clinician'}
          </span>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
        {resolvedLinks.slice(0, 4).map((l, i) => {
          const isProto = l.url?.startsWith('/proto') || l.url?.startsWith('/protocol');
          const kindLabel = l.kind
            ? l.kind
            : isProto
              ? (isEs ? 'Protocolo' : 'Protocol')
              : (isEs ? 'Monografía' : 'Scientific Monograph');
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
                  {kindLabel}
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
