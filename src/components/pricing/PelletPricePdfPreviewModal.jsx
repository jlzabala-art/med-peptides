'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import { buildPelletsPriceSchedulePdfBlob } from '@/lib/pdf/pelletsPriceSchedulePdf';

const ClinicalCompendiumModal = dynamic(
  () => import('@/components/pricing/ClinicalCompendiumModal'),
  { ssr: false }
);

export default function PelletPricePdfPreviewModal({
  isOpen,
  onClose,
  products = [],
  currency = 'EUR',
  currencySymbol = '€',
  formatPrice,
  lang = 'en',
}) {
  const isEs = lang === 'es';
  const [includePricing, setIncludePricing] = useState(true);
  const [recipientDraft, setRecipientDraft] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [showCompendium, setShowCompendium] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setRecipientName(recipientDraft.trim()), 420);
    return () => clearTimeout(t);
  }, [recipientDraft]);

  const cleanRecSlug = recipientName
    ? `_${recipientName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28)}`
    : '';

  const downloadName = includePricing
    ? isEs
      ? `Atlas_Health_Formulario_Pellets${cleanRecSlug}_${currency}.pdf`
      : `Atlas_Health_Pellets_Formulary${cleanRecSlug}_${currency}.pdf`
    : isEs
      ? `Atlas_Health_Dossier_Cientifico_Pellets${cleanRecSlug}.pdf`
      : `Atlas_Health_Pellets_Scientific_Dossier${cleanRecSlug}.pdf`;

  const getPdfBlob = useCallback(
    () =>
      buildPelletsPriceSchedulePdfBlob({
        products,
        currency,
        currencySymbol,
        formatPrice,
        isEs,
        includePricing,
        includeCover: true,
        recipientName,
        documentRef: includePricing ? 'ATL-FORM-PEL-2026' : 'ATL-SCI-PEL-2026',
      }),
    [products, currency, currencySymbol, formatPrice, isEs, includePricing, recipientName]
  );

  if (showCompendium) {
    return (
      <ClinicalCompendiumModal
        isOpen={isOpen}
        onClose={() => {
          setShowCompendium(false);
          onClose?.();
        }}
        initialPellets={products}
        currency={currency}
        lang={lang}
      />
    );
  }

  const headerControls = (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
      <input
        type="text"
        value={recipientDraft}
        onChange={(e) => setRecipientDraft(e.target.value)}
        placeholder={isEs ? 'Preparado para (Clínica / Dr.)...' : 'Prepared for (Clinic / Dr.)...'}
        aria-label={isEs ? 'Preparado para clínica o médico' : 'Prepared for clinic or physician'}
        style={{
          height: '28px',
          padding: '0 8px',
          fontSize: '0.74rem',
          borderRadius: '6px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f172a',
          width: '175px',
          outline: 'none',
        }}
      />
      <div
        role="group"
        aria-label={isEs ? 'Formato del documento' : 'Document edition'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: '#f1f5f9',
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          padding: '2px',
          gap: '2px',
        }}
      >
        <button
          type="button"
          onClick={() => setIncludePricing(true)}
          style={{
            border: 'none',
            borderRadius: '6px',
            padding: '4px 9px',
            fontSize: '0.73rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: includePricing ? '#003666' : 'transparent',
            color: includePricing ? '#ffffff' : '#475569',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? 'Formulario + Tarifa' : 'Formulary + Fees'}
        </button>
        <button
          type="button"
          onClick={() => setIncludePricing(false)}
          style={{
            border: 'none',
            borderRadius: '6px',
            padding: '4px 9px',
            fontSize: '0.73rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: !includePricing ? '#003666' : 'transparent',
            color: !includePricing ? '#ffffff' : '#475569',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? 'Dossier Científico' : 'Scientific Dossier'}
        </button>
      </div>
      <button
        type="button"
        onClick={() => setShowCompendium(true)}
        style={{
          border: '1px solid #0d9488',
          borderRadius: '6px',
          padding: '5px 9px',
          fontSize: '0.73rem',
          fontWeight: 600,
          cursor: 'pointer',
          background: '#f0fdfa',
          color: '#0f766e',
          whiteSpace: 'nowrap',
        }}
      >
        {isEs ? 'Compendio 3-en-1' : '3-in-1 Compendium'}
      </button>
    </div>
  );

  return (
    <DocumentPreviewModal
      isOpen={isOpen}
      onClose={onClose}
      printable={false}
      getPdfBlob={getPdfBlob}
      downloadName={downloadName}
      headerControls={headerControls}
      title={
        includePricing
          ? isEs
            ? 'Vol. III · Pellets Hormonales EU GMP — Formulario Clínico PDF'
            : 'Vol. III · EU GMP Hormone Pellets — Clinical Formulary PDF'
          : isEs
            ? 'Vol. III · Pellets Hormonales EU GMP — Dossier Científico PDF'
            : 'Vol. III · EU GMP Hormone Pellets — Scientific Dossier PDF'
      }
      subtitle={
        includePricing
          ? `${products.length} SKUs · ${currency}${recipientName ? ` · ${recipientName}` : ''}`
          : `${products.length} ${isEs ? 'Formulaciones · Sin precios' : 'Formulations · Non-commercial'}${recipientName ? ` · ${recipientName}` : ''}`
      }
    />
  );
}
