'use client';

import React from 'react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import ClinicalFormatSwitcher from '@/components/pricing/shared/ClinicalFormatSwitcher';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import PersonalizedScheduleBanner from '@/components/pricing/shared/PersonalizedScheduleBanner';

/**
 * PricingScheduleShell
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Application Shell for ALL pricing schedules (Modular & Specialized).
 * Unifies:
 *   1. PublicUnifiedHeader (sticky 56px GCP top bar)
 *   2. ClinicalFormatSwitcher (or optional market/bridge bar slot)
 *   3. AtlasLeftRailLayout (4-zone always-left contextual navigation & entity rail)
 *   4. PublicUnifiedFooter
 */
export default function PricingScheduleShell({
  rootClassName = 'atlas-page-bg',
  mainClassName = 'atlas-page-shell',
  headerProps = {},
  activeFormat = '',
  switcherLang = 'en',
  switcherCurrency = 'EUR',
  topBridgeSlot = null,
  railProps = null,
  footerProps = {},
  floatingSlots = null,
  recipientName = '',
  personalizedPdfUrl = '',
  children,
}) {
  const mainBody = (
    <main className={mainClassName} style={{ paddingBottom: '88px' }}>
      {railProps ? (
        <AtlasLeftRailLayout {...railProps}>
          {children}
        </AtlasLeftRailLayout>
      ) : (
        children
      )}
    </main>
  );

  return (
    <div className={rootClassName}>
      <PublicUnifiedHeader {...headerProps} />

      {topBridgeSlot || (
        activeFormat ? (
          <ClinicalFormatSwitcher
            activeFormat={activeFormat}
            lang={switcherLang}
            currency={switcherCurrency}
          />
        ) : null
      )}

      <PersonalizedScheduleBanner
        recipientName={recipientName}
        lang={switcherLang}
        pdfUrl={personalizedPdfUrl}
      />

      {mainBody}

      {floatingSlots}

      <PublicUnifiedFooter {...footerProps} />
    </div>
  );
}
