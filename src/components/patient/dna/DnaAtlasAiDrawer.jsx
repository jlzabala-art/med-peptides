'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  Camera,
  Plus,
  ArrowRight,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';

function getContextualPrompts(language, activeChapter) {
  if (language === 'ar') {
    const byChapter = {
      foods: ['هل الحلوم والخبز الأسمر مناسبان لجيناتي؟', 'أعطني 5 عشاءات سريعة من الأطعمة الخضراء فقط'],
      mealplan: ['بدّل وجبة السلمون بالدجاج أو السمك الأبيض للشيف', 'إذا تدربت الساعة 7 مساءً، متى أتناول العشاء؟'],
      prescription: ['ما الفرق العملي بين 3 كبسولات ومكملات الصيدلية؟', 'هل أتناول القهوة مع المكملات الصباحية؟'],
      grocery: ['اقترح بدائل لبن البقر والسكر في السوبرماركت'],
    };
    return [
      ...(byChapter[activeChapter] || ['كيف أطلب من مطعم لبناني أو خليجي بما يناسب جيناتي؟', 'كيف أرتب جدولي في الصيام أو السفر؟']),
      'اقترح 3 سناكات صحية لا ترفع الإنسولين',
    ];
  }
  if (language === 'es') {
    const byChapter = {
      foods: ['¿Puedo cenar halloumi o pan de masa madre según mi ADN?', 'Dame 5 cenas rápidas solo con alimentos verdes'],
      mealplan: ['Adapta mi comida de hoy para pollo con verduras para el Chef', 'Si entreno a las 19:00, ¿cómo reordeno mis comidas?'],
      prescription: ['¿Diferencia real entre las 3 cápsulas magistrales y farmacia local?', '¿Puedo tomar café con la cápsula de la mañana?'],
      grocery: ['Alternativas sin lácteo A1 disponibles en supermercado'],
    };
    return [
      ...(byChapter[activeChapter] || ['Estoy en un restaurante libanés: ¿qué pido y en qué orden?', '¿Cómo adapto horarios en viaje o ayuno 16h?']),
      '3 snacks saciantes que eviten el efecto rebote',
    ];
  }
  const byChapter = {
    foods: ['Can I eat halloumi or sourdough bread based on my DNA?', 'Give me 5 quick dinners using only Green foods'],
    mealplan: ['Swap today’s salmon dish to chicken + veggies for my Chef', 'If I work out at 7 PM, how should I time dinner?'],
    prescription: ['Real difference between 3-Capsule Compounded vs OTC?', 'Can I take coffee near my morning capsule?'],
    grocery: ['Best dairy-free and seed-oil-free swaps at the supermarket'],
  };
  return [
    ...(byChapter[activeChapter] || ['I’m at a restaurant: what should I order and in what order?', 'How do I adapt timing during 16h fasting or travel?']),
    'Give me 3 craving-proof snacks to prevent rebound',
  ];
}

async function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * DNA Patient Atlas AI Pro Drawer
 * Server-grounded genomic copilot with multimodal food-label/menu photo scanner,
 * RTL native layout, grocery add actions, chapter deep jumps & WhatsApp chef sharing.
 */
export default function DnaAtlasAiDrawer({
  isOpen,
  onClose,
  sampleCode,
  patientName,
  language = 'en',
  audienceMode = 'patient',
  activeChapter = 'priorities',
  nutritionistToken = null,
  onSelectChapter,
  onAddGroceryItem,
  isGroceryItemChecked,
  initialPrompt = '',
}) {
  const storageKey = `atlas_dna_ai_chat_${sampleCode || 'default'}`;
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingImage, setPendingImage] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const fileInputRef = useRef(null);
  const scrollBottomRef = useRef(null);
  const msgSeqRef = useRef(1);

  const isAr = language === 'ar';
  const isEs = language === 'es';
  const isRtl = isRtlLanguage(language);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setMessages(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (scrollBottomRef.current) {
      scrollBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const persistMessages = (nextMsgs) => {
    setMessages(nextMsgs);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(nextMsgs.slice(-16)));
      } catch {
        // Ignore storage quota
      }
    }
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file);
      setPendingImage(compressed);
    } catch {
      setErrorMsg(isAr ? 'تعذر قراءة الصورة المختارة' : 'Could not load selected image');
    } finally {
      e.target.value = '';
    }
  };

  const sendMessage = async (overrideText = null) => {
    const query = String(overrideText ?? inputText).trim();
    if ((!query && !pendingImage) || isLoading) return;

    setErrorMsg(null);
    msgSeqRef.current += 1;
    const userMsg = {
      id: `u_${msgSeqRef.current}`,
      role: 'user',
      text: query || (isAr ? 'تحليل صورة الطعام / الملصق الغذائي' : 'Analyze attached food/label photo'),
      hasImage: Boolean(pendingImage),
      previewUrl: pendingImage?.previewUrl || null,
    };

    const nextHistory = [...messages, userMsg];
    persistMessages(nextHistory);
    if (!overrideText) setInputText('');
    const imgPayload = pendingImage;
    setPendingImage(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/genomics/dna-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleCode,
          patientName,
          message: userMsg.text,
          language,
          audienceMode,
          activeChapter,
          nutritionistToken,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          ...(imgPayload ? { imageBase64: imgPayload.base64, imageMimeType: imgPayload.mimeType } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'Request failed');
      }

      const aiReply = json.reply || {};
      msgSeqRef.current += 1;
      const assistantMsg = {
        id: `a_${msgSeqRef.current}`,
        role: 'assistant',
        text: aiReply.answer || '',
        foodBadges: aiReply.foodBadges || [],
        suggestedGroceryItems: aiReply.suggestedGroceryItems || [],
        suggestedChapter: aiReply.suggestedChapter || null,
        chefShareText: aiReply.chefShareText || null,
        followUps: aiReply.followUps || [],
      };
      persistMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      setErrorMsg(
        err?.message ||
          (isAr ? 'تعذر الاتصال بمساعد Atlas AI الآن' : 'Could not reach Atlas DNA AI right now')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = getContextualPrompts(language, activeChapter);

  const badgeColors = (status) => {
    if (status === 'GREEN') return { dot: '#1e8e3e', bg: '#e6f4ea', color: '#137333', border: '#ceead6' };
    if (status === 'AMBER') return { dot: '#f29900', bg: '#fef7e0', color: '#b06000', border: '#fde293' };
    return { dot: '#ea4335', bg: '#fce8e6', color: '#c5221f', border: '#fad2cf' };
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32, 33, 36, 0.45)',
        zIndex: 120,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          height: '100%',
          backgroundColor: '#ffffff',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          borderInlineStart: '1px solid #dadce0',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #dadce0',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#e8f0fe',
                color: '#1a73e8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Sparkles size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#202124' }}>
                {isAr ? 'مساعد Atlas الذكي لتقريرك الجيني' : isEs ? 'Atlas AI · Tu Copiloto de ADN' : 'Atlas DNA Copilot'}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                {isAr ? 'مرتبط بجميع نتائجك و 116 صنفاً غذائياً' : 'Grounded in your DNA, 116 foods & 7-day menu'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {messages.length > 0 && (
              <button
                type="button"
                aria-label="Clear chat history"
                onClick={() => persistMessages([])}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#5f6368',
                  minWidth: '40px',
                  minHeight: '40px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              aria-label="Close Atlas AI"
              onClick={onClose}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#5f6368',
                minWidth: '44px',
                minHeight: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Chat Thread */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px', backgroundColor: '#f8f9fa', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {messages.length === 0 && (
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1a73e8', marginBottom: '6px' }}>
                {isAr
                  ? 'اسأل أي سؤال معقد أو صوّر قائمة المطعم أو ملصق المنتج:'
                  : isEs
                    ? 'Haz preguntas complejas o fotografía un plato/etiqueta:'
                    : 'Ask complex questions or snap a food label / menu:'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {quickPrompts.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(q)}
                    style={{
                      textAlign: 'start',
                      padding: '10px 12px',
                      minHeight: '42px',
                      borderRadius: '6px',
                      border: '1px solid #dadce0',
                      backgroundColor: '#f8f9fa',
                      color: '#202124',
                      fontSize: '0.78rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span>{q}</span>
                    <ArrowRight size={14} color="#5f6368" className="dna-rtl-flip" style={{ flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: msg.role === 'user' ? '85%' : '96%',
                backgroundColor: msg.role === 'user' ? '#1a73e8' : '#ffffff',
                color: msg.role === 'user' ? '#ffffff' : '#202124',
                border: msg.role === 'user' ? 'none' : '1px solid #dadce0',
                borderRadius: '10px',
                padding: '10px 13px',
                fontSize: '0.82rem',
                lineHeight: 1.55,
                boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
              }}
            >
              {msg.previewUrl && (
                <img
                  src={msg.previewUrl}
                  alt="Uploaded food"
                  style={{ width: '100%', maxHeight: '150px', objectFit: 'cover', borderRadius: '6px', marginBottom: '6px' }}
                />
              )}
              <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>

              {/* Traffic Light Badges */}
              {Array.isArray(msg.foodBadges) && msg.foodBadges.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                  {msg.foodBadges.map((fb, idx) => {
                    const clr = badgeColors(fb.status);
                    return (
                      <span
                        key={idx}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.70rem',
                          fontWeight: 600,
                          backgroundColor: clr.bg,
                          color: clr.color,
                          border: `1px solid ${clr.border}`,
                          padding: '2px 8px',
                          borderRadius: '999px',
                        }}
                      >
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: clr.dot }} />
                        <span>{fb.name}</span>
                        {fb.note && <span style={{ opacity: 0.85 }}>· {fb.note}</span>}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons: Add to Grocery / Jump to Chapter / Chef Share */}
              {(msg.suggestedGroceryItems?.length > 0 || msg.suggestedChapter || msg.chefShareText) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #e8eaed' }}>
                  {msg.suggestedGroceryItems?.map((item, idx) => {
                    const added = typeof isGroceryItemChecked === 'function' ? isGroceryItemChecked(item) : false;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onAddGroceryItem?.(item)}
                        style={{
                          minHeight: '34px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: added ? '#ceead6' : '#dadce0',
                          backgroundColor: added ? '#e6f4ea' : '#f8f9fa',
                          color: added ? '#137333' : '#202124',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Plus size={12} />
                        <span>{added ? (isAr ? `مضاف: ${item}` : `In List: ${item}`) : (isAr ? `أضف للقائمة: ${item}` : `Grocery: ${item}`)}</span>
                      </button>
                    );
                  })}

                  {msg.suggestedChapter && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChapter?.(msg.suggestedChapter);
                        onClose?.();
                      }}
                      className="gcp-btn-secondary"
                      style={{ minHeight: '34px', fontSize: '0.72rem', padding: '4px 10px' }}
                    >
                      <ArrowRight size={12} className="dna-rtl-flip" />
                      <span>{isAr ? 'فتح القسم المختص' : 'Open Section'}</span>
                    </button>
                  )}

                  {msg.chefShareText && (
                    <button
                      type="button"
                      onClick={() => {
                        const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg.chefShareText)}`;
                        window.open(waUrl, '_blank', 'noopener,noreferrer');
                      }}
                      className="gcp-btn-secondary"
                      style={{ minHeight: '34px', fontSize: '0.72rem', padding: '4px 10px' }}
                    >
                      <MessageSquare size={12} />
                      <span>{isAr ? 'إرسال للشيف' : 'Send to Chef'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Clickable Follow-Ups */}
              {Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                  {msg.followUps.map((fu, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(fu)}
                      style={{
                        border: '1px solid #d2e3fc',
                        backgroundColor: '#e8f0fe',
                        color: '#1a73e8',
                        borderRadius: '999px',
                        padding: '4px 10px',
                        minHeight: '32px',
                        fontSize: '0.71rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {fu}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div
              style={{
                alignSelf: 'flex-start',
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '10px',
                padding: '10px 14px',
                fontSize: '0.78rem',
                color: '#5f6368',
              }}
            >
              {isAr ? 'جاري تحليل التقرير الجيني...' : 'Analyzing your genomic profile...'}
            </div>
          )}

          {errorMsg && (
            <div style={{ backgroundColor: '#fce8e6', color: '#c5221f', border: '1px solid #fad2cf', borderRadius: '6px', padding: '8px 12px', fontSize: '0.76rem' }}>
              {errorMsg}
            </div>
          )}

          <div ref={scrollBottomRef} />
        </div>

        {/* Input Composer (Safe Area + 16px Mobile Input + Camera Capture) */}
        <div
          style={{
            padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))',
            borderTop: '1px solid #dadce0',
            backgroundColor: '#ffffff',
          }}
        >
          {pendingImage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', padding: '6px 8px', backgroundColor: '#f1f3f4', borderRadius: '6px' }}>
              <img src={pendingImage.previewUrl} alt="Preview" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
              <span style={{ fontSize: '0.74rem', color: '#202124', flex: 1 }}>
                {isAr ? 'تم إرفاق صورة للتحليل الجيني' : 'Photo attached for DNA analysis'}
              </span>
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => setPendingImage(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#5f6368', padding: '4px' }}
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleImagePick}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              aria-label="Attach food label or menu photo"
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                backgroundColor: '#f8f9fa',
                color: '#5f6368',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
              title={isAr ? 'تصوير ملصق غذائي أو طبق' : 'Snap label / menu photo'}
            >
              <Camera size={18} />
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                isAr
                  ? 'اسأل عن وجبة أو مطعم أو مكمل...'
                  : isEs
                    ? 'Pregunta sobre platos, restaurantes o cápsulas...'
                    : 'Ask about meals, menus, snacks, or supplements...'
              }
              style={{
                flex: 1,
                minHeight: '44px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                backgroundColor: '#f8f9fa',
                fontSize: '16px',
                color: '#202124',
                outline: 'none',
              }}
            />

            <button
              type="button"
              aria-label="Send message"
              onClick={() => sendMessage()}
              disabled={isLoading || (!inputText.trim() && !pendingImage)}
              className="gcp-btn-primary"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                padding: '0 12px',
                justifyContent: 'center',
                opacity: isLoading || (!inputText.trim() && !pendingImage) ? 0.5 : 1,
              }}
            >
              <Send size={16} className="dna-rtl-flip" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
