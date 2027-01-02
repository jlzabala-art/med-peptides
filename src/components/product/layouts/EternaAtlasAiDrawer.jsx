'use client';

import React, { useEffect, useRef, useState } from 'react';
import { eternaRepository } from '@/repositories/eternaRepository';
import { RotateCcw, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import AtlasAiResponseCard, { AtlasAiShimmer } from '@/components/shared/ai/AtlasAiResponseCard';

const CONTEXT_PROMPTS = {
  b2bPricing: {
    labelEn: 'B2B Pricing',
    labelEs: 'Tarifas B2B',
    introEn: 'Ask about B2B clinic tiers, Free Beta terms, white-label branding, or GDPR:',
    introEs: 'Pregunta sobre planes B2B para clínicas, Beta gratuita, marca blanca o RGPD:',
    en: [
      'What is included in Free Beta until 31 Jan 2027?',
      'Compare Free (€0), Starter (€39) and Growth (€199).',
      'How does white-label branding work for clinics?',
      'Is EU-GDPR pseudonymization ready for UAE/EU clinics?',
    ],
    es: [
      '¿Qué incluye la Free Beta hasta el 31 ene 2027?',
      'Compara Free (€0), Starter (€39) y Growth (€199).',
      '¿Cómo funciona la marca blanca para clínicas?',
      '¿La seudonimización RGPD sirve para clínicas UE y EAU?',
    ],
  },
  b2b: {
    labelEn: 'B2B Clinic Demo',
    labelEs: 'Demo Clínica B2B',
    introEn: 'Ask about the 7-step clinic portal, triage alerts, or onboarding:',
    introEs: 'Pregunta sobre el portal clínico de 7 pasos, alertas o alta de clínica:',
    en: [
      'What can clinicians see in the 7-step B2B demo?',
      'How do morning alerts and AI briefings save time?',
      'How long does it take to onboard a clinic?',
      'What is included in Free Beta until 31 Jan 2027?',
    ],
    es: [
      '¿Qué ven los médicos en la demo B2B de 7 pasos?',
      '¿Cómo ahorran tiempo las alertas matinales y la IA?',
      '¿Cuánto tarda en ponerse en marcha una clínica?',
      '¿Qué incluye la Free Beta hasta el 31 ene 2027?',
    ],
  },
  proage: {
    labelEn: 'ProAge™',
    labelEs: 'ProAge™',
    introEn: 'Ask about ProAge™ proteomics biological age and the 5 organ systems:',
    introEs: 'Pregunta sobre la edad biológica proteómica ProAge™ y los 5 sistemas:',
    en: [
      'How does the GrimAge proteomic clock work?',
      'Which 5 organ systems are scored in ProAge™?',
      'How often should ProAge™ be retested?',
      'How is ProAge™ different from a DNA test?',
    ],
    es: [
      '¿Cómo funciona el reloj proteómico GrimAge?',
      '¿Qué 5 sistemas se evalúan en ProAge™?',
      '¿Cada cuánto se recomienda repetir ProAge™?',
      '¿En qué se diferencia ProAge™ de un test de ADN?',
    ],
  },
  dna: {
    labelEn: 'DNA (GEN age)',
    labelEs: 'ADN (GEN age)',
    introEn: 'Ask about ~700K SNPs, raw file imports, or pharmacogenetics:',
    introEs: 'Pregunta sobre los ~700K SNPs, importación de archivos o farmacogenética:',
    en: [
      'Can I import my raw .TXT/.CSV from 23andMe or Ancestry?',
      'What is included in the 34-page GEN age report?',
      'How many drugs are covered in pharmacogenetics?',
      'How is my DNA privacy protected under EU GDPR?',
    ],
    es: [
      '¿Puedo importar mi .TXT/.CSV de 23andMe o Ancestry?',
      '¿Qué incluye el informe GEN age de 34 páginas?',
      '¿Cuántos fármacos cubre la farmacogenética?',
      '¿Cómo se protege mi ADN bajo RGPD europeo?',
    ],
  },
  wearables: {
    labelEn: 'Wearables',
    labelEs: 'Wearables',
    introEn: 'Ask about supported smartwatches, rings, and syncing:',
    introEs: 'Pregunta sobre relojes, anillos compatibles y sincronización:',
    en: [
      'Does it work with Garmin, Oura or Apple Health?',
      'How does Dexcom CGM sync work?',
      'Do I need to buy an ETERNA smart ring?',
      'How much wearable history is stored?',
    ],
    es: [
      '¿Funciona con Garmin, Oura o Apple Health?',
      '¿Cómo funciona la sincronización con Dexcom CGM?',
      '¿Necesito comprar un anillo inteligente ETERNA?',
      '¿Cuánto historial de wearables se guarda?',
    ],
  },
  agescan: {
    labelEn: 'AgeScan Blood Panel',
    labelEs: 'Analítica AgeScan',
    introEn: 'Ask about the 35 base vs. 48 advanced blood biomarkers:',
    introEs: 'Pregunta sobre los 35 biomarcadores base o 48 avanzados:',
    en: [
      'What is included in AgeScan 48 vs. AgeScan 35?',
      'Where is the blood draw done (home vs. EU lab)?',
      'How long do lab results take?',
      'How is my sample anonymized under EU GDPR?',
    ],
    es: [
      '¿Qué incluye AgeScan 48 frente a AgeScan 35?',
      '¿Dónde se hace la extracción (casa vs. lab UE)?',
      '¿Cuánto tardan los resultados del laboratorio?',
      '¿Cómo se anonimiza mi muestra bajo RGPD?',
    ],
  },
  microbiota: {
    labelEn: 'Gut Microbiota',
    labelEs: 'Microbiota Intestinal',
    introEn: 'Ask about gut diversity, collection kit, and insights:',
    introEs: 'Pregunta sobre diversidad intestinal, kit de recogida e informes:',
    en: [
      'How does the at-home gut microbiota kit work?',
      'How long do microbiota results take?',
      'Can it be combined with GEN age and AgeScan?',
      'How is my privacy protected under EU GDPR?',
    ],
    es: [
      '¿Cómo funciona el kit de microbiota en casa?',
      '¿Cuánto tardan los resultados de microbiota?',
      '¿Se puede combinar con GEN age y AgeScan?',
      '¿Cómo se protege mi privacidad bajo RGPD?',
    ],
  },
  default: {
    labelEn: 'Ecosystem',
    labelEs: 'Ecosistema',
    introEn: 'Ask anything about DNA, AgeScan, ProAge™, gut microbiota, wearables, or EU GDPR privacy:',
    introEs: 'Pregunta cualquier duda sobre ADN, AgeScan, ProAge™, microbiota, wearables o privacidad RGPD:',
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
  },
};

function resolvePromptGroup(activeModule, activeView, audience) {
  const mod = String(activeModule || '').toLowerCase();
  const view = String(activeView || '').toLowerCase();
  const aud = String(audience || '').toLowerCase();
  if ((view === 'pricing' || mod === 'pricing') && aud === 'b2b') return CONTEXT_PROMPTS.b2bPricing;
  if (mod === 'b2b' || (aud === 'b2b' && !mod)) return CONTEXT_PROMPTS.b2b;
  if (mod === 'proage') return CONTEXT_PROMPTS.proage;
  if (mod === 'agescan') return CONTEXT_PROMPTS.agescan;
  if (mod === 'microbiota') return CONTEXT_PROMPTS.microbiota;
  if (mod === 'dna' || mod === 'progen') return CONTEXT_PROMPTS.dna;
  if (view === 'wearables' || mod === 'wearables' || mod === 'smartrings') return CONTEXT_PROMPTS.wearables;
  return CONTEXT_PROMPTS.default;
}

function getFollowUps(isEs, text, ask, onNavigate, audience) {
  const lower = String(text || '').toLowerCase();
  const chips = [];
  if ((audience === 'b2b' || /(beta|starter|growth|white-label|marca blanca|clinic|clínica)/i.test(lower)) && onNavigate) {
    chips.push({
      label: isEs ? 'Solicitar Free Beta →' : 'Request Free Beta →',
      onClick: () => onNavigate('inquiry', 'eterna_b2b_beta'),
    });
    chips.push({
      label: isEs ? 'Ver demo B2B (7 pasos) →' : 'Open B2B Demo (7 steps) →',
      onClick: () => onNavigate('module', 'b2b'),
    });
  }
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
  if (chips.length < 2) {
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
  }
  return chips.slice(0, 2);
}

export default function EternaAtlasAiDrawer({
  isOpen,
  onClose,
  lang = 'en',
  activeModule = null,
  activeView = null,
  audience = null,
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
      const { data } = await eternaRepository.askEternaAi({
        question: q,
        lang: isEs ? 'es' : 'en',
        activeModule,
        activeView,
        audience,
      });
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

  const promptGroup = resolvePromptGroup(activeModule, activeView, audience);
  const suggestions = isEs ? promptGroup.es : promptGroup.en;
  const contextLabel = isEs ? promptGroup.labelEs : promptGroup.labelEn;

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
        className="eterna-ai-drawer-panel"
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

        {/* Wellness Guardrail Strip + Active Context Badge */}
        <div
          style={{
            padding: '8px 14px',
            backgroundColor: '#f0fdfa',
            borderBottom: '1px solid #99f6e4',
            fontSize: '0.70rem',
            color: '#115e59',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={13} style={{ flexShrink: 0 }} />
            <span>
              {isEs
                ? 'Solo información de bienestar ETERNA® (18+). No diagnóstico.'
                : 'ETERNA® wellness info only (18+). Not a medical diagnosis.'}
            </span>
          </span>
          <span
            style={{
              fontSize: '0.64rem',
              fontWeight: 750,
              color: '#003666',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '999px',
              padding: '2px 8px',
              whiteSpace: 'nowrap',
            }}
          >
            {isEs ? `Contexto: ${contextLabel}` : `Context: ${contextLabel}`}
          </span>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {messages.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>
                {isEs ? promptGroup.introEs : promptGroup.introEn}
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
                      ? getFollowUps(isEs, msg.text, ask, onNavigate, audience)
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
            padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))',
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
              minHeight: '42px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              outlineColor: '#003666',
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
