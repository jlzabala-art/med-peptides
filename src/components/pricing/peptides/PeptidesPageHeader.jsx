'use client';

import React from 'react';
import PageHeroCard from '@/components/ui/PageHeroCard';
import PricingHeroActions from '@/components/pricing/shared/PricingHeroActions';

/**
 * PeptidesPageHeader
 * Canonical Compact GCP PageHeroCard wrapper with HPLC purity badges, hero title,
 * and inline right-aligned action toolbar unified with Compendium & Annexes II–III.
 */
export default function PeptidesPageHeader({
  isDistributor = false,
  isEs = false,
  copied = false,
  copiedPitch = false,
  setInquiryProductContext,
  setIsInquiryDrawerOpen,
  setIsPdfPreviewOpen,
  handleShareSchedule,
  handleCopyWhatsAppPitch,
  handleOpenPatientQr
}) {
  const title = isDistributor
    ? (isEs ? 'Tarifa Oficial de Péptidos · Distribuidor B2B' : 'Official Peptide Price Schedule · Distributor')
    : (isEs ? 'Tarifa Oficial de Péptidos · Mayoristas y Clínicas' : 'Official Peptide Price Schedule · Wholesaler & Clinic');

  const subtitle = isDistributor
    ? (isEs
        ? 'Catálogo oficial B2B de viales liofilizados estériles (Borosilicato 10R) con pureza ≥99.0% HPLC y descuentos por volumen.'
        : 'Certified sterile lyophilized 10R peptide vials with verified ≥99.0% HPLC analytical purity and volume tier discounts.')
    : (isEs
        ? 'Tarifa oficial mayorista y para clínicas de viales liofilizados estériles (≥99.0% HPLC) con ahorro por volumen en Pack ×10.'
        : 'Certified sterile lyophilized 10R peptide vials with verified ≥99.0% HPLC purity and manufacturer Pack ×10 volume savings.');

  return (
    <PageHeroCard
      className="peptides-page-header"
      brandRight={isDistributor ? (isEs ? 'DISTRIBUIDOR B2B' : 'DISTRIBUTOR B2B') : (isEs ? 'MAYORISTA B2B' : 'WHOLESALE B2B')}
      badges={isEs ? ['≥99.0% HPLC', 'Viales cGMP 10R'] : ['≥99.0% HPLC', 'cGMP 10R Vials']}
      title={title}
      subtitle={subtitle}
      metaItems={[
        { label: 'REF:', value: 'DOC-PEP-B2B-2026', mono: true },
      ]}
      actions={
        <PricingHeroActions
          isEs={isEs}
          pdfLabel={isEs ? 'Tarifa PDF' : 'PDF Schedule'}
          onOpenPdf={() => setIsPdfPreviewOpen && setIsPdfPreviewOpen(true)}
          onCopyLink={handleShareSchedule}
          copiedLink={copied}
          onCopyWhatsApp={handleCopyWhatsAppPitch}
          copiedWhatsApp={copiedPitch}
          onOpenPatientQr={handleOpenPatientQr}
          compendiumPdfHref={`/pricing/compendium/pdf?lang=${isEs ? 'es' : 'en'}`}
          primaryLabel={isEs ? 'Consultar' : 'Inquire'}
          onPrimaryClick={() => {
            if (setInquiryProductContext) setInquiryProductContext(null);
            if (setIsInquiryDrawerOpen) setIsInquiryDrawerOpen(true);
          }}
        />
      }
    />
  );
}
