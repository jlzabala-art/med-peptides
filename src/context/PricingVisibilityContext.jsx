'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BLOG_REFERRAL_PARAM, BLOG_REFERRAL_VALUE } from '@/utils/blogReferral';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';

/**
 * PricingVisibilityContext
 * ─────────────────────────────────────────────────────────────────────────────
 * Enforces strict pricing visibility governance across public & shared routes
 * (/d/[code], /p/[slug], /raw/[slug], /proto/[slug], etc.):
 *   1. Blog referrals (?from=blog) NEVER show pricing.
 *   2. Shared clinical links (/d/[code] -> ?tc=...&pricing=0) NEVER unlock pricing
 *      without authenticated account sign-in.
 *   3. Unauthenticated visitors without an explicit signed pricing share token
 *      NEVER see pricing controls anywhere.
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

function checkUrlSuppressesPricing() {
  if (typeof window === 'undefined') return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    return (
      sp.get(BLOG_REFERRAL_PARAM) === BLOG_REFERRAL_VALUE ||
      sp.get('pricing') === '0'
    );
  } catch {
    return false;
  }
}

export function PricingVisibilityProvider({ hidden = false, children }) {
  const [clientSuppressed, setClientSuppressed] = useState(false);
  const surfacePolicy = useSurfacePolicy();

  useEffect(() => {
    if (hidden || typeof window === 'undefined') return undefined;
    if (checkUrlSuppressesPricing()) {
      Promise.resolve().then(() => setClientSuppressed(true));
    }
    return undefined;
  }, [hidden]);

  const isHidden = Boolean(hidden || clientSuppressed || !surfacePolicy.canSeePricing);

  return (
    <PricingVisibilityContext.Provider value={isHidden}>
      {isHidden ? <style>{NO_PRICING_CSS}</style> : null}
      <div className={isHidden ? 'atlas-no-pricing' : undefined} style={isHidden ? undefined : { display: 'contents' }}>
        {children}
      </div>
    </PricingVisibilityContext.Provider>
  );
}

export function useHidePricing() {
  const ctxHidden = useContext(PricingVisibilityContext);
  const surfacePolicy = useSurfacePolicy();
  const [urlSuppressed, setUrlSuppressed] = useState(false);

  useEffect(() => {
    if (checkUrlSuppressesPricing()) {
      Promise.resolve().then(() => setUrlSuppressed(true));
    }
  }, []);

  return Boolean(ctxHidden || urlSuppressed || !surfacePolicy.canSeePricing);
}
