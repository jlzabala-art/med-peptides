'use client';

import React, { useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';

/**
 * Safely renders inline markdown (`**bold**`, `` `code` ``) without
 * dangerouslySetInnerHTML, stripping any stray unclosed asterisks.
 */
function renderInlineTokens(rawText, keyPrefix = 't') {
  const cleaned = String(rawText || '').replace(/\*\*\s*$/g, '');
  const parts = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={`${keyPrefix}-${idx}`}
          style={{ color: '#00284d', fontWeight: 700 }}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-${idx}`}
          style={{
            backgroundColor: '#e2e8f0',
            color: '#0f172a',
            borderRadius: '4px',
            padding: '1px 5px',
            fontSize: '0.76rem',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    // Strip stray lone double asterisks from malformed model output
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part.replace(/\*\*/g, '')}</React.Fragment>;
  });
}

/**
 * Parses markdown text into clean React blocks (headings, bullets, numbered lists, paragraphs).
 */
export function renderFormattedAiBlocks(text) {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n');

  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line || /^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      i += 1;
      continue;
    }

    // Heading (## or ###)
    const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <div
          key={`h-${i}`}
          style={{
            fontSize: '0.84rem',
            fontWeight: 800,
            color: '#003666',
            marginTop: blocks.length > 0 ? '8px' : 0,
            marginBottom: '2px',
          }}
        >
          {renderInlineTokens(headingMatch[1], `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    // Bullet list group (*, -, •)
    if (/^([*\-•])\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^([*\-•])\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^([*\-•])\s+/, '');
        items.push(content);
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          style={{
            margin: '2px 0',
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          {items.map((item, j) => (
            <li
              key={`li-${i}-${j}`}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '7px',
                fontSize: '0.82rem',
                lineHeight: 1.48,
                color: '#1e293b',
              }}
            >
              <span
                style={{
                  width: '5px',
                  height: '5px',
                  borderRadius: '999px',
                  backgroundColor: '#0284c7',
                  marginTop: '7px',
                  flexShrink: 0,
                }}
              />
              <span style={{ flex: 1, minWidth: 0 }}>
                {renderInlineTokens(item, `li-${i}-${j}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list group (1. , 2. )
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const match = lines[i].trim().match(/^(\d+)\.\s+(.*)$/);
        if (match) items.push({ num: match[1], text: match[2] });
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          style={{
            margin: '2px 0',
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          {items.map((item, j) => (
            <li
              key={`oli-${i}-${j}`}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '7px',
                fontSize: '0.82rem',
                lineHeight: 1.48,
                color: '#1e293b',
              }}
            >
              <span
                style={{
                  minWidth: '18px',
                  height: '18px',
                  borderRadius: '999px',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#003666',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '1px',
                  flexShrink: 0,
                }}
              >
                {item.num}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                {renderInlineTokens(item.text, `oli-${i}-${j}`)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph
    blocks.push(
      <p
        key={`p-${i}`}
        style={{
          margin: 0,
          fontSize: '0.82rem',
          lineHeight: 1.5,
          color: '#1e293b',
        }}
      >
        {renderInlineTokens(line, `p-${i}`)}
      </p>
    );
    i += 1;
  }

  return blocks;
}

/**
 * AtlasAiShimmer — Google Cloud Console style loading skeleton for AI responses.
 */
export function AtlasAiShimmer({ label = 'Thinking...' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
      <style>{`
        @keyframes atlasAiPulse {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.95; }
        }
        .atlas-ai-shimmer-line {
          height: 10px;
          border-radius: 6px;
          background: #e2e8f0;
          animation: atlasAiPulse 1.3s ease-in-out infinite;
        }
      `}</style>
      <div
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '999px',
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Sparkles size={13} color="#0284c7" />
      </div>
      <div
        style={{
          flex: 1,
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
        }}
      >
        <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b' }}>{label}</div>
        <div className="atlas-ai-shimmer-line" style={{ width: '92%' }} />
        <div className="atlas-ai-shimmer-line" style={{ width: '76%' }} />
        <div className="atlas-ai-shimmer-line" style={{ width: '58%' }} />
      </div>
    </div>
  );
}

/**
 * AtlasAiResponseCard
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Google Cloud UX response card shared across Atlas AI surfaces:
 *   - Sparkles avatar badge
 *   - Safe rich markdown rendering (no raw `**`, no dangerouslySetInnerHTML)
 *   - Optional source attribution badge
 *   - Copy action with toast confirmation
 *   - Optional contextual follow-up chips
 */
export default function AtlasAiResponseCard({
  text,
  sourceLabel = null,
  lang = 'en',
  followUps = [],
  showActions = true,
}) {
  const isEs = lang === 'es';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(text || '').replace(/\*\*/g, ''));
      setCopied(true);
      toast.success(isEs ? 'Respuesta copiada ✓' : 'Answer copied ✓');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Could not copy');
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', maxWidth: '100%' }}>
      <div
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '999px',
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: '2px',
        }}
      >
        <Sparkles size={13} color="#0284c7" />
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '11px 13px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {sourceLabel && (
            <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0369a1', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              {sourceLabel}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {renderFormattedAiBlocks(text)}
          </div>

          {showActions && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingTop: '6px', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'none',
                  border: '1px solid transparent',
                  borderRadius: '6px',
                  padding: '3px 7px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  color: copied ? '#16a34a' : '#475569',
                  cursor: 'pointer',
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar' : 'Copy')}</span>
              </button>
            </div>
          )}
        </div>

        {Array.isArray(followUps) && followUps.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {followUps.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClick}
                style={{
                  border: '1px solid #bfdbfe',
                  backgroundColor: '#ffffff',
                  color: '#003666',
                  borderRadius: '999px',
                  padding: '4px 10px',
                  fontSize: '0.71rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
