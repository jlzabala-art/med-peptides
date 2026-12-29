'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import AtlasAiResponseCard, { AtlasAiShimmer } from '@/components/shared/ai/AtlasAiResponseCard';

const QUICK_PROMPTS = {
  en: [
    'What is included in AgeScan 48?',
    'Does it work with Garmin, Oura or Apple Health?',
    'What is done at home vs. at an EU lab?',
    'How is my DNA privacy protected?',
  ],
  es: [
    '¿Qué incluye AgeScan 48?',
    '¿Funciona con Garmin, Oura o Apple Health?',
    '¿Qué se hace en casa vs. laboratorio UE?',
    '¿Cómo se protege la privacidad de mi ADN?',
  ],
};

function getFollowUps(isEs, text, ask, onNavigate) {
  const lower = String(text || '').toLowerCase();
  const chips = [];
  if (/(garmin|oura|apple|fitbit|wearable|dexcom)/i.test(lower) && onNavigate) {
    chips.push({
      label: isEs ? 'Ver los 8 wearables →' : 'View 8 wearables →',
      onClick: () => onNavigate('view', 'wearables'),
    });
  }
  if (/(agescan|biomarker|biomarcador)/i.test(lower) && onNavigate) {
    chips.push({
      label: isEs ? 'Abrir AgeScan 48 →' : 'Open AgeScan 48 →',
      onClick: () => onNavigate('module', 'agescan'),
    });
  }
  if (/(gdpr|privacy|privacidad|anónim|anonym)/i.test(lower)) {
    chips.push({
      label: isEs ? '¿Qué se hace en casa vs. lab?' : 'At home vs. EU lab?',
      onClick: () => ask(isEs ? '¿Qué se hace en casa vs. laboratorio UE?' : 'What is done at home vs. at an EU lab?'),
    });
  } else {
    chips.push({
      label: isEs ? '¿Cómo se protege mi ADN?' : 'How is my DNA protected?',
      onClick: () => ask(isEs ? '¿Cómo se protege la privacidad de mi ADN?' : 'How is my DNA privacy protected?'),
    });
  }
  return chips.slice(0, 2);
}

export default function EternaAtlasAiDrawer({
  isOpen,
  onClose,
  lang = 'en',
  activeModule = null,
  onNavigate = null,
}) {
  const isEs = lang === 'es';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const inputRef = useRef(null);
  const scrollEndRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(t);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const ask = async (questionText) => {
    const q = String(questionText || '').trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/eterna/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          lang: isEs ? 'es' : 'en',
          activeModule,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            data?.answer ||
            (isEs
              ? 'No pude responder ahora mismo. Inténtalo de nuevo en unos segundos.'
              : 'Could not answer right now. Please try again shortly.'),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: isEs
            ? 'Error de conexión. Inténtalo de nuevo.'
            : 'Connection error. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = isEs ? QUICK_PROMPTS.es : QUICK_PROMPTS.en;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Atlas AI — ETERNA Wellness"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '430px',
          maxWidth: '100vw',
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 32px rgba(15, 23, 42, 0.18)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '10px 12px 10px 16px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#00274c',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Sparkles size={16} color="#7dd3fc" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, lineHeight: 1.1 }}>Atlas AI</div>
              <div style={{ fontSize: '0.68rem', color: '#bae6fd' }}>
                {isEs ? 'Asistente ETERNA® Bienestar (18+)' : 'ETERNA® Wellness Assistant (18+)'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                title={isEs ? 'Nueva conversación' : 'New chat'}
                aria-label={isEs ? 'Nueva conversación' : 'New chat'}
                style={{
                  minWidth: '38px',
                  minHeight: '38px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'none',
                  border: 'none',
                  color: '#bae6fd',
                  cursor: 'pointer',
                  borderRadius: '8px',
                }}
              >
                <RotateCcw size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isEs ? 'Cerrar' : 'Close'}
              style={{
                minWidth: '44px',
                minHeight: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'none',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                borderRadius: '8px',
              }}
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* Wellness Guardrail Strip */}
        <div
          style={{
            padding: '8px 14px',
            backgroundColor: '#f0fdfa',
            borderBottom: '1px solid #99f6e4',
            fontSize: '0.70rem',
            color: '#115e59',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ShieldCheck size={13} style={{ flexShrink: 0 }} />
          <span>
            {isEs
              ? 'Solo información de bienestar ETERNA® (18+). No diagnóstico médico.'
              : 'ETERNA® wellness information only (18+). Not a medical diagnosis.'}
          </span>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {messages.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>
                {isEs
                  ? 'Pregunta cualquier duda sobre ADN, AgeScan, ProAge™, microbiota, wearables o privacidad GDPR:'
                  : 'Ask anything about DNA, AgeScan, ProAge™, gut microbiota, wearables, or EU GDPR privacy:'}
              </div>
              {suggestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  style={{
                    textAlign: 'left',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#003666',
                    fontSize: '0.80rem',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : (
            messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div
                  key={idx}
                  style={{
                    alignSelf: 'flex-end',
                    maxWidth: '86%',
                    padding: '9px 12px',
                    borderRadius: '12px 12px 4px 12px',
                    fontSize: '0.82rem',
                    lineHeight: 1.45,
                    backgroundColor: '#003666',
                    color: '#ffffff',
                  }}
                >
                  {msg.text}
                </div>
              ) : (
                <AtlasAiResponseCard
                  key={idx}
                  text={msg.text}
                  lang={isEs ? 'es' : 'en'}
                  sourceLabel={isEs ? 'Registro ETERNA® · Especificaciones verificadas' : 'ETERNA® Registry · Verified Specs'}
                  followUps={
                    idx === messages.length - 1 && !loading
                      ? getFollowUps(isEs, msg.text, ask, onNavigate)
                      : []
                  }
                />
              )
            )
          )}
          {loading && (
            <AtlasAiShimmer
              label={isEs ? 'Consultando datos ETERNA®...' : 'Checking ETERNA® specs...'}
            />
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          style={{
            padding: '12px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            gap: '8px',
            backgroundColor: '#ffffff',
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isEs ? 'Escribe tu pregunta sobre ETERNA...' : 'Ask about ETERNA®...'}
            style={{
              flex: 1,
              minHeight: '40px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              color: '#0f172a',
            }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={isEs ? 'Enviar' : 'Send'}
            style={{
              minWidth: '42px',
              minHeight: '40px',
              padding: '0 12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: loading || !input.trim() ? '#94a3b8' : '#0284c7',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
