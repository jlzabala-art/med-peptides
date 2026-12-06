'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import { buildAtlasPensDossierPdfBlob } from '@/lib/pdf/pensDossierPdf';

const ClinicalCompendiumModal = dynamic(
  () => import('@/components/pricing/ClinicalCompendiumModal'),
  { ssr: false }
);

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  AED: 'AED ',
};

export default function PenPricePdfPreviewModal({
  isOpen,
  onClose,
  products = [],
  protocolItems = [],
  selectedVariants = {},
  selectedCategory = 'ALL',
  currency = 'USD',
  lang = 'en',
  resolvePrice = null,
}) {
  const isEs = lang === 'es';
  const isProtocolMode = Array.isArray(protocolItems) && protocolItems.length > 0;
  const [includePricing, setIncludePricing] = useState(true);
  const [recipientDraft, setRecipientDraft] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [showCompendium, setShowCompendium] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setRecipientName(recipientDraft.trim()), 420);
    return () => clearTimeout(t);
  }, [recipientDraft]);

  const currencySymbol = CURRENCY_SYMBOLS[currency] || '$';
  const today = new Date().toISOString().slice(0, 10);
  const cleanRecSlug = recipientName
    ? `_${recipientName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28)}`
    : '';

  const downloadName = isProtocolMode
    ? isEs
      ? `Atlas_Health_Protocolo_Plumas_${today}.pdf`
      : `Atlas_Health_Peptide_Pen_Protocol_${today}.pdf`
    : includePricing
      ? isEs
        ? `Atlas_Health_Formulario_Plumas${cleanRecSlug}_${currency}.pdf`
        : `Atlas_Health_Peptide_Pen_Formulary${cleanRecSlug}_${currency}.pdf`
      : isEs
        ? `Atlas_Health_Dossier_Cientifico_Plumas${cleanRecSlug}_${today}.pdf`
        : `Atlas_Health_Peptide_Pen_Scientific_Dossier${cleanRecSlug}_${today}.pdf`;

  const getPdfBlob = useCallback(
    () =>
      buildAtlasPensDossierPdfBlob({
        products,
        protocolItems: isProtocolMode ? protocolItems : [],
        selectedVariants,
        lang,
        selectedCategory,
        includePricing: isProtocolMode ? false : includePricing,
        includeCover: !isProtocolMode,
        recipientName,
        currency,
        currencySymbol,
        resolvePrice,
        documentRef: isProtocolMode
          ? 'ATL-PRO-PEN-2026'
          : includePricing
            ? 'ATL-FORM-PEN-2026'
            : 'ATL-SCI-PEN-2026',
      }),
    [
      products,
      protocolItems,
      isProtocolMode,
      selectedVariants,
      lang,
      selectedCategory,
      includePricing,
      recipientName,
      currency,
      currencySymbol,
      resolvePrice,
    ]
  );

  if (showCompendium) {
    return (
      <ClinicalCompendiumModal
        isOpen={isOpen}
        onClose={() => {
          setShowCompendium(false);
          onClose?.();
        }}
        initialPens={products}
        currency={currency}
        lang={lang}
      />
    );
  }

  const headerControls = !isProtocolMode ? (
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
  ) : null;

  const activeCount = isProtocolMode ? protocolItems.length : products.length;

  return (
    <DocumentPreviewModal
      isOpen={isOpen}
      onClose={onClose}
      printable={false}
      getPdfBlob={getPdfBlob}
      downloadName={downloadName}
      headerControls={headerControls}
      title={
        isProtocolMode
          ? isEs
            ? 'Vol. II · Plumas Precargadas — Protocolo Clínico PDF'
            : 'Vol. II · Pre-Filled Peptide Pens — Clinical Protocol PDF'
          : includePricing
            ? isEs
              ? 'Vol. II · Plumas Precargadas — Formulario Clínico PDF'
              : 'Vol. II · Pre-Filled Peptide Pens — Clinical Formulary PDF'
            : isEs
              ? 'Vol. II · Plumas Precargadas — Dossier Científico PDF'
              : 'Vol. II · Pre-Filled Peptide Pens — Scientific Dossier PDF'
      }
      subtitle={
        isProtocolMode
          ? `${activeCount} ${isEs ? 'fórmulas en protocolo' : 'formulas in protocol'} · U-100 (100 clicks = 1 mL)`
          : includePricing
            ? `${activeCount} ${isEs ? 'fórmulas' : 'formulas'} · ${currency}${recipientName ? ` · ${recipientName}` : ''}`
            : `${activeCount} ${isEs ? 'fórmulas · Sin precios' : 'formulas · Non-commercial'}${recipientName ? ` · ${recipientName}` : ''}`
      }
    />
  );
}
