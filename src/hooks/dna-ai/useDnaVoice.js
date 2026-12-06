'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Web Speech API dictation (STT) + SpeechSynthesis playback (TTS) hook
 * with trilingual EN / ES / AR support and clean teardown.
 */
export function useDnaVoice({ language = 'en', onTranscript, onError, unsupportedMessage }) {
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const recognitionRef = useRef(null);

  const stopVoice = useCallback(() => {
    try {
      recognitionRef.current?.stop?.();
      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel?.();
      }
    } catch {
      // Ignore browser speech teardown errors
    }
    setIsListening(false);
    setSpeakingMsgId(null);
  }, []);

  useEffect(() => {
    return () => stopVoice();
  }, [stopVoice]);

  const toggleVoiceDictation = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onError?.(unsupportedMessage || 'Voice dictation is not supported in this browser.');
      return;
    }
    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore
      }
      setIsListening(false);
      return;
    }

    onError?.(null);
    try {
      const rec = new SpeechRec();
      rec.lang = language === 'es' ? 'es-ES' : language === 'ar' ? 'ar-AE' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          onTranscript?.(transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      onError?.(unsupportedMessage || 'Voice dictation is not supported in this browser.');
    }
  }, [isListening, language, onError, onTranscript, unsupportedMessage]);

  const toggleSpeakMessage = useCallback(
    (msgId, text) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          String(text || '')
            .replace(/[*#_-]/g, ' ')
            .slice(0, 1200)
        );
        utter.lang = language === 'es' ? 'es-ES' : language === 'ar' ? 'ar-SA' : 'en-US';
        utter.onend = () => setSpeakingMsgId(null);
        utter.onerror = () => setSpeakingMsgId(null);
        setSpeakingMsgId(msgId);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeakingMsgId(null);
      }
    },
    [language, speakingMsgId]
  );

  return {
    isListening,
    speakingMsgId,
    toggleVoiceDictation,
    toggleSpeakMessage,
    stopVoice,
  };
}
