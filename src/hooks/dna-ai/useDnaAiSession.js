'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { getClientClockContext } from '@/components/patient/dna/ai/dnaAiCopy';

/**
 * Core Atlas DNA AI chat session hook.
 * Handles message history, sessionStorage + Firestore recentMessages sync,
 * 3-step live reasoning progress, and /api/genomics/dna-ai requests.
 */
export function useDnaAiSession({
  sampleCode,
  patientName,
  language = 'en',
  audienceMode = 'patient',
  activeChapter = 'priorities',
  nutritionistToken = null,
  patientPrefs,
  checkedGroceryItems = [],
  copy,
  enabled = true,
  onVerdictSaved,
}) {
  const storageKey = `atlas_dna_ai_chat_${sampleCode || 'default'}`;

  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState(null);

  const msgSeqRef = useRef(1);

  // Hydrate messages from sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;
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
  }, [storageKey, enabled]);

  // Animated 3-step clinical reasoning indicator while loading
  useEffect(() => {
    if (!isLoading) return;
    const t0 = setTimeout(() => setProgressStep(0), 0);
    const t1 = setTimeout(() => setProgressStep(1), 1500);
    const t2 = setTimeout(() => setProgressStep(2), 3400);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isLoading]);

  const hydrateRecentMessages = useCallback((recentMsgs) => {
    if (!Array.isArray(recentMsgs) || recentMsgs.length === 0) return;
    setMessages((prev) => (prev.length > 0 ? prev : recentMsgs));
  }, []);

  const persistMessages = useCallback(
    (nextMsgs) => {
      setMessages(nextMsgs);
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify(nextMsgs.slice(-16)));
        } catch {
          // Ignore storage quota errors
        }
      }
      if (sampleCode) {
        fetch('/api/genomics/patient-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleCode, recentMessages: nextMsgs.slice(-12) }),
        }).catch(() => {});
      }
    },
    [sampleCode, storageKey]
  );

  const clearMessages = useCallback(() => {
    setErrorMsg(null);
    persistMessages([]);
  }, [persistMessages]);

  const sendMessage = useCallback(
    async ({
      text = '',
      scanMode = 'auto',
      images = [],
      menuUrl = '',
      barcodeProduct = null,
      action = '',
      compareMode = false,
    }) => {
      const query = String(text || '').trim();
      if (
        (!query && images.length === 0 && !menuUrl && !barcodeProduct && action !== 'eat_now') ||
        isLoading
      ) {
        return false;
      }

      setErrorMsg(null);
      msgSeqRef.current += 1;

      const userDisplayText =
        query ||
        (barcodeProduct
          ? `EAN ${barcodeProduct.barcode}: ${barcodeProduct.productName}`
          : menuUrl
            ? `Menu URL: ${menuUrl}`
            : compareMode
              ? copy.defaultComparePrompt
              : copy.defaultPhotoPrompt);

      const userMsg = {
        id: `u_${Date.now()}_${msgSeqRef.current}`,
        role: 'user',
        text: userDisplayText,
        scanMode,
        previewUrls: images.map((img) => img.previewUrl),
      };

      const nextHistory = [...messages, userMsg];
      persistMessages(nextHistory);
      setIsLoading(true);

      const liveClock = getClientClockContext();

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
            scanMode,
            action: action || undefined,
            compareMode: Boolean(compareMode),
            menuUrl: menuUrl || undefined,
            barcodeProduct: barcodeProduct || undefined,
            patientPreferences: patientPrefs,
            checkedGroceryItems: Array.isArray(checkedGroceryItems) ? checkedGroceryItems : [],
            clientLocalTime: liveClock.clientLocalTime,
            clientTimeZone: liveClock.clientTimeZone,
            nutritionistToken,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            ...(images.length > 0
              ? {
                  images: images.map((img) => ({
                    base64: img.base64,
                    mimeType: img.mimeType,
                  })),
                }
              : {}),
          }),
        });

        const json = await res.json();
        if (!res.ok || !json?.ok) {
          throw new Error(json?.error || 'Request failed');
        }

        const aiReply = json.reply || {};
        msgSeqRef.current += 1;
        const assistantMsg = {
          id: `a_${Date.now()}_${msgSeqRef.current}`,
          role: 'assistant',
          text: aiReply.answer || '',
          nutritionVerdict: aiReply.nutritionVerdict || null,
          foodBadges: aiReply.foodBadges || [],
          suggestedGroceryItems: aiReply.suggestedGroceryItems || [],
          suggestedChapter: aiReply.suggestedChapter || null,
          chefShareText: aiReply.chefShareText || null,
          followUps: aiReply.followUps || [],
        };
        persistMessages([...nextHistory, assistantMsg]);

        if (aiReply.nutritionVerdict && typeof onVerdictSaved === 'function') {
          msgSeqRef.current += 1;
          onVerdictSaved({
            id: `scan_${sampleCode || 'dna'}_${Date.now()}_${msgSeqRef.current}`,
            scannedAt: new Date().toISOString(),
            verdict: aiReply.nutritionVerdict,
            chefShareText: aiReply.chefShareText || null,
            source: barcodeProduct ? 'barcode' : menuUrl ? 'menu_url' : scanMode,
          });
        }
        return true;
      } catch (err) {
        setErrorMsg(err?.message || copy.networkError);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [
      activeChapter,
      audienceMode,
      checkedGroceryItems,
      copy.defaultComparePrompt,
      copy.defaultPhotoPrompt,
      copy.networkError,
      isLoading,
      language,
      messages,
      nutritionistToken,
      onVerdictSaved,
      patientName,
      patientPrefs,
      persistMessages,
      sampleCode,
    ]
  );

  return {
    messages,
    isLoading,
    progressStep,
    errorMsg,
    setErrorMsg,
    persistMessages,
    clearMessages,
    hydrateRecentMessages,
    sendMessage,
  };
}
