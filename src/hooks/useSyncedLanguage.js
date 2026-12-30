'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { usePublicWorkspace } from '../context/PublicWorkspaceContext';

function normalizeLang(val) {
  if (!val || typeof val !== 'string') return '';
  const lower = val.toLowerCase().trim();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('es')) return 'es';
  return '';
}

/**
 * useSyncedLanguage
 * ─────────────────────────────────────────────────────────────────────────────
 * Keeps page-level bilingual UI ('en' | 'es') synchronized with:
 *   1. URL `?lang=en|es` (or Server Component `initialLang`)
 *   2. `PublicWorkspaceContext` (`PublicUnifiedHeader` EN | ES pill switcher)
 *   3. Global `i18next` language switcher
 * Defaults to 'en' when neither URL nor workspace/i18next specifies Spanish.
 */
export function useSyncedLanguage(initialLang = '') {
  const searchParams = useSearchParams();
  const { i18n } = useTranslation();
  const workspace = usePublicWorkspace();

  const urlLang = normalizeLang(searchParams?.get('lang'));
  const propLang = normalizeLang(initialLang);
  const workspaceLang = normalizeLang(workspace?.lang);
  const i18nLang = normalizeLang(i18n?.language);
  const [localOverride, setLocalOverride] = useState('');

  const explicit = urlLang;
  const lang = localOverride || explicit || workspaceLang || propLang || i18nLang || 'en';
  const lastSyncedExplicitRef = useRef('');

  useEffect(() => {
    if (!explicit) return;
    if (lastSyncedExplicitRef.current === explicit) return;
    lastSyncedExplicitRef.current = explicit;
    if (workspace?.setLang && workspaceLang !== explicit) {
      workspace.setLang(explicit);
    }
    if (i18n?.language && !i18n.language.toLowerCase().startsWith(explicit)) {
      i18n.changeLanguage?.(explicit);
    }
  }, [explicit, workspace, workspaceLang, i18n]);

  const setLang = useCallback(
    (nextOrUpdater) => {
      const current = localOverride || explicit || workspaceLang || i18nLang || 'en';
      const next =
        typeof nextOrUpdater === 'function' ? nextOrUpdater(current) : nextOrUpdater;
      const clean = normalizeLang(next) || 'en';
      setLocalOverride(clean);
      if (workspace?.setLang) {
        workspace.setLang(clean);
      }
      if (i18n?.changeLanguage) {
        i18n.changeLanguage(clean);
      }
    },
    [explicit, i18n, i18nLang, localOverride, workspace, workspaceLang]
  );

  return [lang, setLang];
}
