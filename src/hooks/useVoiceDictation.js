'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};
const getSpeechSupportedSnapshot = () =>
  typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
const getSpeechSupportedServerSnapshot = () => false;

/**
 * useVoiceDictation
 * ─────────────────────────────────────────────────────────────────────────────
 * Thin wrapper around the browser Web Speech API (SpeechRecognition).
 * Audio never leaves the browser through our servers; only the final transcript
 * is placed in the input so the user can review it before sending (explicit
 * confirmation — no auto-send of clinical dictation).
 *
 * @param {object} opts
 * @param {(text: string) => void} opts.onTranscript  Called with final text chunks.
 * @param {string} [opts.lang='en-US']               BCP-47 language code.
 * @param {boolean} [opts.continuous=true]           Keep listening across pauses.
 */
export function useVoiceDictation({ onTranscript, lang = 'en-US', continuous = true } = {}) {
  const isSupported = useSyncExternalStore(
    noopSubscribe,
    getSpeechSupportedSnapshot,
    getSpeechSupportedServerSnapshot
  );
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
  }, []);

  const start = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('not-supported');
      return;
    }
    try {
      recognitionRef.current?.abort?.();
    } catch {
      // ignore
    }

    const recognition = new SR();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setError(null);
      setIsListening(true);
    };
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          const clean = transcript.trim();
          if (clean) onTranscriptRef.current?.(clean);
        } else {
          interim += transcript;
        }
      }
      setInterimText(interim.trim());
    };
    recognition.onerror = (event) => {
      setError(event?.error || 'unknown');
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      setError(err?.message || 'start-failed');
      setIsListening(false);
    }
  }, [lang, continuous]);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else start();
  }, [isListening, start, stop]);

  useEffect(() => () => {
    try {
      recognitionRef.current?.abort?.();
    } catch {
      // ignore
    }
  }, []);

  return { isSupported, isListening, interimText, error, start, stop, toggle };
}

export default useVoiceDictation;
