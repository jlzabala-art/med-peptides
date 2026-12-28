'use client';

import React, { useState } from 'react';
import { Loader2, Send, ShieldCheck, Sparkles, X } from 'lucide-react';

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

export default function EternaAtlasAiDrawer({
  isOpen,
  onClose,
  lang = 'en',
  activeModule = null,
}) {
  const isEs = lang === 'es';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);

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
          width: '400px',
          maxWidth: '100vw',
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 32px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#00274c',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#7dd3fc" />
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, lineHeight: 1.1 }}>Atlas AI</div>
              <div style={{ fontSize: '0.68rem', color: '#bae6fd' }}>
                {isEs ? 'Asistente ETERNA® Bienestar (18+)' : 'ETERNA® Wellness Assistant (18+)'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEs ? 'Cerrar' : 'Close'}
            style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>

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

        <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
                    padding: '9px 11px',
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
            messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  lineHeight: 1.45,
                  whiteSpace: 'pre-wrap',
                  backgroundColor: msg.role === 'user' ? '#003666' : '#f1f5f9',
                  color: msg.role === 'user' ? '#ffffff' : '#0f172a',
                  border: msg.role === 'user' ? 'none' : '1px solid #e2e8f0',
                }}
              >
                {msg.text}
              </div>
            ))
          )}
          {loading && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#64748b' }}>
              <Loader2 size={14} className="animate-spin" />
              <span>{isEs ? 'Consultando datos ETERNA®...' : 'Checking ETERNA® specs...'}</span>
            </div>
          )}
        </div>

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
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isEs ? 'Escribe tu pregunta sobre ETERNA...' : 'Ask about ETERNA®...'}
            style={{
              flex: 1,
              minHeight: '38px',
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
              minHeight: '38px',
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
