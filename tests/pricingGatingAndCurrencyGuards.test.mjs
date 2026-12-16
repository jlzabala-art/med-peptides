import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { getSurfacePolicy } from '../src/constants/surfacePolicy.js';
import { resolvePriceForSession, sanitizePricingItemForRole } from '../src/lib/pricing/pricingCore.js';

const ROOT = process.cwd();

test('surfacePolicy denies pricing and currency selector for unregistered guests', () => {
  const guest = getSurfacePolicy({ effectiveRole: 'guest', isAdmin: false });
  assert.equal(guest.isGuest, true);
  assert.equal(guest.canSeePricing, false);
  assert.equal(guest.canSeeCurrencySelector, false);

  const doctor = getSurfacePolicy({ effectiveRole: 'doctor', isAdmin: false });
  assert.equal(doctor.isGuest, false);
  assert.equal(doctor.canSeePricing, true);
  assert.equal(doctor.canSeeCurrencySelector, true);

  const signedShare = getSurfacePolicy({ effectiveRole: 'guest', isAdmin: false, hasShareGrant: true });
  assert.equal(signedShare.canSeePricing, true);
  assert.equal(signedShare.canSeeCurrencySelector, true);
  assert.equal(signedShare.canSeeGlobalMenus, false);
});

test('pricingCore locks all tier prices for unregistered guests and strips guest payloads', () => {
  const sampleItem = {
    id: 'glow',
    cost: 100,
    pricing: {
      masterPrice: 100,
      mediluxePrice: 115,
      wholesalePrice: 132.25,
      clinicPrice: 145,
    },
  };

  const guestRes = resolvePriceForSession(sampleItem, { user: null, role: 'guest' });
  assert.equal(guestRes.canViewPrices, false);
  assert.equal(guestRes.mode, 'locked_guest');
  assert.equal(guestRes.primaryPrice, null);
  assert.equal(guestRes.cost, null);
  assert.equal(guestRes.wholeseller, null);
  assert.equal(guestRes.distributor, null);
  assert.equal(guestRes.clinic, null);
  assert.equal(guestRes.retail, null);

  const stripped = sanitizePricingItemForRole(sampleItem, 'guest');
  assert.equal(stripped.pricing, undefined);
  assert.equal(stripped.cost, undefined);

  const tierSrc = fs.readFileSync(path.join(ROOT, 'src/hooks/pricing/usePriceTier.js'), 'utf8');
  assert.ok(tierSrc.includes("if (tier === 'guest')"), 'usePriceTier must explicitly lock guest pricing');
  assert.ok(tierSrc.includes("label: 'Sign in required'"), 'usePriceTier guest resolver must return Sign in required');
});

test('shared short-link /d/[code] strips pricing/tier params and enforces pricing=0', () => {
  const shortRouteSrc = fs.readFileSync(path.join(ROOT, 'src/app/d/[code]/page.jsx'), 'utf8');
  for (const blocked of ['share_token', 'priceSource', 'unlockPricing', 'showPrices']) {
    assert.ok(shortRouteSrc.includes(blocked), `/d/[code] must strip ${blocked}`);
  }
  assert.ok(shortRouteSrc.includes("parsed.searchParams.set('pricing', '0')"), '/d/[code] must append pricing=0');
});

test('PricingVisibilityContext and PublicUnifiedHeader tie currency selector visibility strictly to pricing visibility', () => {
  const ctxSrc = fs.readFileSync(path.join(ROOT, 'src/context/PricingVisibilityContext.jsx'), 'utf8');
  assert.ok(ctxSrc.includes('useSurfacePolicy'), 'PricingVisibilityContext must derive visibility from surfacePolicy');
  assert.ok(ctxSrc.includes('!surfacePolicy.canSeePricing'), 'Unauthenticated guests must suppress pricing');

  const headerSrc = fs.readFileSync(path.join(ROOT, 'src/components/shared/PublicUnifiedHeader.jsx'), 'utf8');
  assert.ok(headerSrc.includes('useHidePricing'), 'PublicUnifiedHeader must read useHidePricing');
  assert.ok(headerSrc.includes('!surfacePolicy.canSeeCurrencySelector'), 'PublicUnifiedHeader must hide currency selector when policy forbids currency switching');

  const dockSrc = fs.readFileSync(path.join(ROOT, 'src/components/shared/GlobalBottomStickyBar.jsx'), 'utf8');
  assert.ok(dockSrc.includes('allowPricingNavigation'), 'GlobalBottomStickyBar must hide Price Schedules CTA & Checkout when pricing is hidden');

  const switcherSrc = fs.readFileSync(path.join(ROOT, 'src/components/shared/public/AtlasAppSwitcher.jsx'), 'utf8');
  assert.ok(switcherSrc.includes('canSeePricing'), 'AtlasAppSwitcher must hide /pricing links when pricing is gated');

  const skuTableSrc = fs.readFileSync(path.join(ROOT, 'src/components/pricing/unified/PriceScheduleSkuTable.jsx'), 'utf8');
  assert.ok(skuTableSrc.includes("effectiveTier === 'guest'"), 'PriceScheduleSkuTable must lock numeric price cells for guests');

  const normaSrc = fs.readFileSync(path.join(ROOT, 'src/components/product/layouts/NormaPharmaceuticalDetail.jsx'), 'utf8');
  assert.ok(normaSrc.includes('useAuth') && normaSrc.includes('/login?redirect='), 'NormaPharmaceuticalDetail must require login rather than unauthenticated local unlock');
});
