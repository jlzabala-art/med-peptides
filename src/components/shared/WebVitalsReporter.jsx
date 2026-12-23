'use client';

import { useEffect } from 'react';
import { onCLS, onINP, onLCP } from 'web-vitals';

/**
 * Lightweight Core Web Vitals reporter (LCP, INP, CLS).
 * Logs poor/needs-improvement metrics to the console in development
 * and emits a custom window event for optional telemetry collectors.
 */
export default function WebVitalsReporter() {
  useEffect(() => {
    const report = (metric) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('atlas:web-vital', { detail: metric }));
      }
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.debug(`[WebVitals] ${metric.name}: ${metric.value.toFixed(2)} (${metric.rating})`);
      }
    };

    try {
      onLCP(report);
      onINP(report);
      onCLS(report);
    } catch {
      // Never break app rendering due to performance observer differences
    }
  }, []);

  return null;
}
