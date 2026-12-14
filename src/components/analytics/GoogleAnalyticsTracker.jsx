'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackPageView, trackEvent } from '@/hooks/useAnalytics';

/**
 * GoogleAnalyticsTracker
 * ─────────────────────────────────────────────────────────────────────────────
 * Tracks SPA route transitions for GA4 (G-LYMXGY71FJ) and Firestore `page_views`
 * without using `useSearchParams()` (reads `window.location.search` post-mount).
 */
export default function GoogleAnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedUrlRef = useRef('');

  useEffect(() => {
    if (typeof window === 'undefined' || !pathname) return;

    const search = window.location.search || '';
    const fullPath = `${pathname}${search}`;
    if (lastTrackedUrlRef.current === fullPath) return;
    lastTrackedUrlRef.current = fullPath;

    const timer = setTimeout(() => {
      const title = document.title || pathname;
      trackPageView(fullPath, title);

      if (pathname.startsWith('/pricing')) {
        const sp = new URLSearchParams(search);
        const rawTo = sp.get('to');
        const recipient = rawTo ? String(rawTo).trim().slice(0, 80) : '';
        if (recipient) {
          trackEvent('personalized_schedule_view', {
            recipient,
            page_path: pathname,
            currency: (sp.get('currency') || sp.get('cur') || 'EUR').toUpperCase(),
            lang: (sp.get('lang') || 'en').toLowerCase(),
          });
        }
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
