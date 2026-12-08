'use client';

import React, { useMemo, useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp } from '@/lib/icons';
import { extractClinicalTakeaways } from '@/utils/exportBlogBriefPdf';

/**
 * ClinicalTakeawayBox — Collapsible 30-second executive brief at the top of an article.
 */
export default function ClinicalTakeawayBox({ post, isEs = false }) {
  const [open, setOpen] = useState(true);
  const takeaways = useMemo(() => extractClinicalTakeaways(post), [post]);

  if (!takeaways.length) return null;

  return (
    <div
      style={{
        marginBottom: '1.75rem',
        border: '1px solid #bfdbfe',
        borderLeft: '4px solid #1a73e8',
        borderRadius: '10px',
        background: '#f8fbff',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '10px 14px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: '#003666',
          fontWeight: 700,
          fontSize: '0.84rem',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Sparkles size={15} color="#1a73e8" />
          {isEs ? 'Ideas Clave en 30s' : 'In 30 Seconds · Key Takeaways'}
        </span>
        {open ? <ChevronUp size={15} color="#5f6368" /> : <ChevronDown size={15} color="#5f6368" />}
      </button>

      {open && (
        <ul
          style={{
            margin: 0,
            padding: '0 16px 14px 32px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            fontSize: '0.9rem',
            lineHeight: 1.5,
            color: '#202124',
          }}
        >
          {takeaways.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
