'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { useDnaGroceryList } from '@/hooks/useDnaGroceryList';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';
import DnaAtlasAiWorkspace from '@/components/patient/dna/ai/DnaAtlasAiWorkspace';

/**
 * Client mount for the isolated `/dna-ai` standalone Copilot route.
 * Keeps `?lang=`, `<html lang dir>`, and the shareable Copilot URL strictly
 * synchronized with the active language (EN / ES / AR).
 */
export default function DnaAiStandaloneClient({
  sampleCode,
  patientName,
  initialLanguage = 'en',
  initialAction = '',
  initialScanMode = 'auto',
  shareCopilotUrl = '',
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const { checkedItems, isItemChecked, toggleItem } = useDnaGroceryList(sampleCode);

  const checkedList = useMemo(
    () => Object.keys(checkedItems || {}).filter((k) => checkedItems[k]),
    [checkedItems]
  );

  // Sync <html lang> and <html dir> with the selected language
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = language;
    document.documentElement.dir = isRtlLanguage(language) ? 'rtl' : 'ltr';
  }, [language]);

  const handleChangeLanguage = useCallback((nextLang) => {
    setLanguage(nextLang);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (nextLang === 'en') {
          url.searchParams.delete('lang');
        } else {
          url.searchParams.set('lang', nextLang);
        }
        safeReplaceState(url.toString());
      } catch {
        // Ignore URL history errors
      }
    }
  }, []);

  // Recompute share URL with the currently active language
  const resolvedShareUrl = useMemo(() => {
    if (!shareCopilotUrl) return '';
    try {
      const parsed = new URL(shareCopilotUrl);
      if (language === 'en') {
        parsed.searchParams.delete('lang');
      } else {
        parsed.searchParams.set('lang', language);
      }
      return parsed.toString();
    } catch {
      return shareCopilotUrl;
    }
  }, [shareCopilotUrl, language]);

  return (
    <DnaAtlasAiWorkspace
      variant="standalone"
      isOpen
      sampleCode={sampleCode}
      patientName={patientName}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      audienceMode="patient"
      activeChapter="priorities"
      onAddGroceryItem={toggleItem}
      isGroceryItemChecked={isItemChecked}
      checkedGroceryItems={checkedList}
      initialScanMode={initialScanMode}
      initialAction={initialAction}
      shareCopilotUrl={resolvedShareUrl}
    />
  );
}
