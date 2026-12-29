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

    // Quality engagement signal: 30s active dwell (filters 0s bot/bounce noise)
    const engagedTimer = setTimeout(() => {
      trackEvent('engaged_30s', {
        page_path: pathname,
        page_title: document.title || pathname,
      });
    }, 30_000);

    // Quality engagement signal: >=75% scroll depth (once per route)
    let scrollFired = false;
    const onScroll = () => {
      if (scrollFired) return;
      const docEl = document.documentElement;
      const scrollable = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (scrollable < 200) return;
      const ratio = window.scrollY / scrollable;
      if (ratio >= 0.75) {
        scrollFired = true;
        trackEvent('scroll_75', {
          page_path: pathname,
          page_title: document.title || pathname,
        });
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearTimeout(timer);
      clearTimeout(engagedTimer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  return null;
}
