import React from 'react';
import { buildBilingualMetadata, normalizeMetaLang } from '@/utils/metadataHelper';
import { loadCompendiumDatasets } from '@/lib/pdf/loadCompendiumDatasets';
import CompendiumHubClient from './CompendiumHubClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const rawCur = String(resolvedSearch?.cur || resolvedSearch?.currency || 'EUR').toUpperCase();
  const currency = ['EUR', 'USD', 'AED'].includes(rawCur) ? rawCur : 'EUR';
  const recipient = String(resolvedSearch?.to || '').trim().slice(0, 40);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
  const ogImageUrl = `${baseUrl}/api/og?topic=compendium&lang=${lang}&cur=${currency}${recipient ? `&to=${encodeURIComponent(recipient)}` : ''}`;

  const enTitle = recipient
    ? `Atlas Clinical Compendium for ${recipient} • Official EXW Fees (${currency})`
    : `Atlas Clinical Compendium 2026 • Peptides, 3 mL Pens & Pellets (${currency})`;
  const esTitle = recipient
    ? `Compendio Clínico Atlas para ${recipient} • Tarifas Oficiales EXW (${currency})`
    : `Vademécum Clínico Atlas 2026 • Péptidos, Plumas 3 mL y Pellets (${currency})`;

  return buildBilingualMetadata({
    lang,
    topic: 'compendium',
    currency,
    path: `/pricing/compendium?lang=${lang}&currency=${currency}${recipient ? `&to=${encodeURIComponent(recipient)}` : ''}`,
    siteName: 'Atlas Health Services',
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: lang === 'es' ? esTitle : enTitle,
      },
    ],
    en: {
      title: enTitle,
      description: `Master 3-volume B2B formulary: sterile 10R lyophilized peptides, 25 multi-dose 3 mL pens + 6 therapeutic bundles, and EU GMP hormone pellets. ≥99% RP-HPLC purity · Batch COA in ${currency}.`,
    },
    es: {
      title: esTitle,
      description: `Catálogo maestro B2B en 3 volúmenes: péptidos liofilizados 10R, 25 plumas multidosis 3 mL + 6 bundles terapéuticos y pellets hormonales EU GMP. Pureza ≥99% RP-HPLC · COA por lote en ${currency}.`,
    },
  });
}

export default async function ClinicalCompendiumPage({ searchParams }) {
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const rawCur = String(resolvedSearch?.cur || resolvedSearch?.currency || 'EUR').toUpperCase();
  const currency = ['EUR', 'USD', 'AED'].includes(rawCur) ? rawCur : 'EUR';
  const initialVolume = String(resolvedSearch?.volumes || resolvedSearch?.volume || resolvedSearch?.vol || 'all').toLowerCase();
  const initialRecipient = String(resolvedSearch?.to || '').trim().slice(0, 80);
  const pricingParam = String(resolvedSearch?.pricing || '1').toLowerCase();
  const initialPricing = pricingParam !== '0' && pricingParam !== 'false';

  const { peptides, pens, pellets } = await loadCompendiumDatasets({
    currency,
    isEs: lang === 'es',
  });

  return (
    <CompendiumHubClient
      initialPeptides={JSON.parse(JSON.stringify(peptides))}
      initialPens={JSON.parse(JSON.stringify(pens))}
      initialPellets={JSON.parse(JSON.stringify(pellets))}
      initialLang={lang}
      initialCurrency={currency}
      initialVolume={initialVolume}
      initialRecipient={initialRecipient}
      initialPricing={initialPricing}
    />
  );
}
