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
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        background: '#f8fafc',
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
        <div style={{ padding: '0 16px 14px 16px' }}>
          <ul
            style={{
              margin: 0,
              padding: '0 0 0 18px',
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

          {Array.isArray(post?.clinicalAIQuestions) && post.clinicalAIQuestions.length > 0 && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', marginRight: 2 }}>
                {isEs ? 'Preguntar a Atlas AI:' : 'Ask Atlas AI:'}
              </span>
              {post.clinicalAIQuestions.slice(0, 3).map((q, qIdx) => (
                <button
                  key={qIdx}
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new CustomEvent('open-clinical-ai', { detail: { query: q, autoSend: true } }));
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #d2e3fc',
                    background: '#ffffff',
                    color: '#1a73e8',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Sparkles size={11} />
                  <span>{q}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
