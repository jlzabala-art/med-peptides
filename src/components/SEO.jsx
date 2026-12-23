'use client';

import { useEffect } from 'react';
import { useSEOStore } from '../hooks/usePageMeta';

/**
 * Legacy client SEO helper — updates document.title & meta description without react-helmet-async.
 * Next.js App Router pages should prefer native `generateMetadata`.
 */
export default function SEO() {
  const meta = useSEOStore((state) => state.meta);

  useEffect(() => {
    if (!meta || typeof document === 'undefined') return;
    if (meta.title) document.title = meta.title;
    if (meta.description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'description');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', meta.description);
    }
  }, [meta]);

  return null;
}
