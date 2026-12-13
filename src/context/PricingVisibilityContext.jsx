'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BLOG_REFERRAL_PARAM, BLOG_REFERRAL_VALUE } from '@/utils/blogReferral';

/**
 * PricingVisibilityContext
 * ─────────────────────────────────────────────────────────────────────────────
 * Lets a detail page (/p/[slug], /proto/[slug]) suppress every price surface
 * and order/cart control when the visitor arrives from editorial content
 * (blog → `?from=blog`).
 *
 * - Accepts `hidden` from the Server Component `searchParams` AND verifies
 *   `window.location.search` on mount so ISR / client navigations never leak prices.
 * - Price components read `useHidePricing()` and render nothing when true.
 * - Wraps children in `.atlas-no-pricing` as CSS defense-in-depth.
 */
const PricingVisibilityContext = createContext(false);

const NO_PRICING_CSS = `
.atlas-no-pricing { display: contents; }
.atlas-no-pricing .pds-square-price-dock,
.atlas-no-pricing [class*="price-dock"],
.atlas-no-pricing [class*="pd-price"],
.atlas-no-pricing [class*="price-card"],
.atlas-no-pricing [class*="price-tier"],
.atlas-no-pricing [class*="PriceShield"],
.atlas-no-pricing .tlt-price-row,
.atlas-no-pricing .tlt-tier-badge,
.atlas-no-pricing .pellet-price-display,
.atlas-no-pricing .telstar-currency-tabs,
.atlas-no-pricing [data-pricing],
.atlas-no-pricing button[class*="add-to-cart"],
.atlas-no-pricing button:has(.lucide-shopping-cart),
.atlas-no-pricing button:has(.lucide-shopping-bag) {
  display: none !important;
}
`;

export function PricingVisibilityProvider({ hidden = false, children }) {
  const [clientReferral, setClientReferral] = useState(false);

  useEffect(() => {
    if (hidden || typeof window === 'undefined') return;
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get(BLOG_REFERRAL_PARAM) === BLOG_REFERRAL_VALUE) {
        setClientReferral(true);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [hidden]);

  const isHidden = Boolean(hidden || clientReferral);

  if (!isHidden) return children;
  return (
    <PricingVisibilityContext.Provider value={true}>
      <style>{NO_PRICING_CSS}</style>
      <div className="atlas-no-pricing">{children}</div>
    </PricingVisibilityContext.Provider>
  );
}

export function useHidePricing() {
  return useContext(PricingVisibilityContext);
}
