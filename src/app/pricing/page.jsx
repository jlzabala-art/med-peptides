import React from 'react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import ClinicalFormatSwitcher from '@/components/pricing/shared/ClinicalFormatSwitcher';
import UnifiedPriceHub from '@/components/pricing/UnifiedPriceHub';
import { buildBilingualMetadata, normalizeMetaLang } from '@/utils/metadataHelper';
import './colway/ColwayPriceList.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);

  return buildBilingualMetadata({
    lang,
    topic: 'pricing',
    path: '/pricing',
    siteName: 'Atlas Health Services',
    en: {
      title: 'Unified B2B Price Hub • Atlas Health Services',
      description: 'Centralized directory and real-time price hub for clinical peptides, 24Genetics genomic panels, Colway collagen, diagnostics, and wellness lines with role-based pricing.',
    },
    es: {
      title: 'Centro Unificado de Tarifas B2B • Atlas Health Services',
      description: 'Directorio centralizado y tarifas en tiempo real para péptidos clínicos, paneles genómicos 24Genetics, colágeno Colway, diagnósticos y líneas clínicas.',
    },
  });
}

export default async function PricingDirectoryPage({ searchParams }) {
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const rawCur = String(resolvedSearch?.cur || resolvedSearch?.currency || 'EUR').toUpperCase();
  const currency = ['EUR', 'USD', 'AED'].includes(rawCur) ? rawCur : 'EUR';

  return (
    <div className="colway-price-root atlas-page-bg">
      <PublicUnifiedHeader
        brandHref="/"
        loginRedirect="/pricing"
        lang={lang}
        currency={currency}
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[
          { label: lang === 'es' ? 'Portal B2B' : 'B2B Portal', href: '/' },
          { label: lang === 'es' ? 'Centro de Tarifas B2B' : 'Unified Price Hub' },
        ]}
      />

      <ClinicalFormatSwitcher activeFormat="directory" lang={lang} currency={currency} />

      <main className="atlas-page-shell">
        <UnifiedPriceHub initialLang={lang} initialCurrency={currency} />
      </main>

      <PublicUnifiedFooter lang={lang} />
    </div>
  );
}
