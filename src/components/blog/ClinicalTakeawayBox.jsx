'use client';

import React, { useMemo, useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, ArrowRight } from '@/lib/icons';
import { extractClinicalTakeaways } from '@/utils/exportBlogBriefPdf';

/**
 * ClinicalTakeawayBox — Collapsible 30-second executive brief at the top of an article,
 * paired with GCP Gemini-style monochromatic prompt suggestion rows.
 */
export default function ClinicalTakeawayBox({ post, isEs = false }) {
  const [open, setOpen] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const takeaways = useMemo(() => extractClinicalTakeaways(post), [post]);

  if (!takeaways.length) return null;

  const openAtlasAi = (query) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('open-clinical-ai', {
        detail: query ? { query, autoSend: true } : { autoSend: false },
      })
    );
  };

  return (
    <div
      style={{
        marginBottom: '1.75rem',
        border: '1px solid #dadce0',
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
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 2,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: '#5f6368',
                  }}
                >
                  <Sparkles size={12} color="#5f6368" />
                  {isEs ? 'Ask Atlas AI · Preguntas sugeridas' : 'Ask Atlas AI · Suggested questions'}
                </span>
                <button
                  type="button"
                  onClick={() => openAtlasAi('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: '#5f6368',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <span>{isEs ? 'Abrir asistente' : 'Open Assistant'}</span>
                  <ArrowRight size={11} />
                </button>
              </div>

              {post.clinicalAIQuestions.slice(0, 3).map((q, qIdx) => {
                const isHover = hoveredIdx === qIdx;
                return (
                  <button
                    key={qIdx}
                    type="button"
                    onClick={() => openAtlasAi(q)}
                    onMouseEnter={() => setHoveredIdx(qIdx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: isHover ? '1px solid #1a73e8' : '1px solid #dadce0',
                      background: isHover ? '#f0f6ff' : '#ffffff',
                      color: '#202124',
                      fontSize: '0.82rem',
                      fontWeight: 500,
                      lineHeight: 1.35,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'border-color 0.15s ease, background-color 0.15s ease',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <Sparkles size={13} color={isHover ? '#1a73e8' : '#5f6368'} style={{ flexShrink: 0 }} />
                      <span>{q}</span>
                    </span>
                    <ArrowRight size={14} color={isHover ? '#1a73e8' : '#5f6368'} style={{ flexShrink: 0 }} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
