'use client';

import React, { useState, useEffect, useCallback } from 'react';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import { buildAtlasClinicalCompendiumPdfBlob } from '@/lib/pdf/atlasClinicalCompendiumPdf';

export default function ClinicalCompendiumModal({
  isOpen,
  onClose,
  initialPeptides = null,
  initialPens = null,
  initialPellets = null,
  currency = 'USD',
  lang = 'en',
}) {
  const isEs = lang === 'es';
  const [data, setData] = useState({
    peptides: Array.isArray(initialPeptides) ? initialPeptides : [],
    pens: Array.isArray(initialPens) ? initialPens : [],
    pellets: Array.isArray(initialPellets) ? initialPellets : [],
  });
  const [isLoaded, setIsLoaded] = useState(false);

  const [includePeptides, setIncludePeptides] = useState(true);
  const [includePens, setIncludePens] = useState(true);
  const [includePellets, setIncludePellets] = useState(true);
  const [includePricing, setIncludePricing] = useState(false); // Non-commercial Scientific Dossier by default
  const [recipientDraft, setRecipientDraft] = useState('');
  const [recipientName, setRecipientName] = useState('');

  // Debounce clinic/physician personalization input so preview updates smoothly
  useEffect(() => {
    const t = setTimeout(() => setRecipientName(recipientDraft.trim()), 420);
    return () => clearTimeout(t);
  }, [recipientDraft]);

  // Fetch all 3 volumes on first open
  useEffect(() => {
    if (!isOpen || isLoaded) return;
    let cancelled = false;
    fetch(`/api/public/clinical-compendium-data?currency=${encodeURIComponent(currency)}`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.ok) {
          setData({
            peptides: Array.isArray(initialPeptides) && initialPeptides.length > 0 ? initialPeptides : json.peptides || [],
            pens: Array.isArray(initialPens) && initialPens.length > 0 ? initialPens : json.pens || [],
            pellets: Array.isArray(initialPellets) && initialPellets.length > 0 ? initialPellets : json.pellets || [],
          });
        }
        setIsLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isLoaded, currency, initialPeptides, initialPens, initialPellets]);

  const today = new Date().toISOString().slice(0, 10);
  const cleanRecSlug = recipientName
    ? `_${recipientName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28)}`
    : '';
  const downloadName = includePricing
    ? isEs
      ? `Atlas_Health_Compendio_Clinico${cleanRecSlug}_${currency}.pdf`
      : `Atlas_Health_Clinical_Compendium${cleanRecSlug}_${currency}.pdf`
    : isEs
      ? `Atlas_Health_Dossier_Maestro${cleanRecSlug}_${today}.pdf`
      : `Atlas_Health_Master_Scientific_Dossier${cleanRecSlug}_${today}.pdf`;

  const getPdfBlob = useCallback(async () => {
    if (!isLoaded) {
      // Wait briefly if data is still resolving
      const res = await fetch(`/api/public/clinical-compendium-data?currency=${encodeURIComponent(currency)}`).catch(() => null);
      const json = res && res.ok ? await res.json().catch(() => null) : null;
      const mergedPeptides = Array.isArray(initialPeptides) && initialPeptides.length > 0 ? initialPeptides : json?.peptides || data.peptides;
      const mergedPens = Array.isArray(initialPens) && initialPens.length > 0 ? initialPens : json?.pens || data.pens;
      const mergedPellets = Array.isArray(initialPellets) && initialPellets.length > 0 ? initialPellets : json?.pellets || data.pellets;
      return buildAtlasClinicalCompendiumPdfBlob({
        peptides: mergedPeptides,
        pens: mergedPens,
        pellets: mergedPellets,
        includePeptides,
        includePens,
        includePellets,
        includePricing,
        recipientName,
        currency,
        isEs,
      });
    }
    return buildAtlasClinicalCompendiumPdfBlob({
      peptides: data.peptides,
      pens: data.pens,
      pellets: data.pellets,
      includePeptides,
      includePens,
      includePellets,
      includePricing,
      recipientName,
      currency,
      isEs,
    });
  }, [
    isLoaded,
    data,
    initialPeptides,
    initialPens,
    initialPellets,
    includePeptides,
    includePens,
    includePellets,
    includePricing,
    recipientName,
    currency,
    isEs,
  ]);

  const togglePillStyle = (active) => ({
    border: active ? '1px solid #0d9488' : '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '4px 8px',
    fontSize: '0.72rem',
    fontWeight: 600,
    cursor: 'pointer',
    background: active ? '#f0fdfa' : '#ffffff',
    color: active ? '#0f766e' : '#64748b',
    whiteSpace: 'nowrap',
  });

  const headerControls = (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
      {/* Personalize cover for a clinic / physician */}
      <input
        type="text"
        value={recipientDraft}
        onChange={(e) => setRecipientDraft(e.target.value)}
        placeholder={isEs ? 'Preparado para (Clínica / Dr.)...' : 'Prepared for (Clinic / Dr.)...'}
        aria-label={isEs ? 'Nombre de clínica o médico' : 'Clinic or physician name'}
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

      {/* Volume selectors */}
      <button
        type="button"
        onClick={() => {
          if (includePeptides && !includePens && !includePellets) return;
          setIncludePeptides((v) => !v);
        }}
        style={togglePillStyle(includePeptides)}
      >
        {includePeptides ? '✓ ' : ''}Vol. I {isEs ? 'Viales' : 'Vials'}
      </button>
      <button
        type="button"
        onClick={() => {
          if (!includePeptides && includePens && !includePellets) return;
          setIncludePens((v) => !v);
        }}
        style={togglePillStyle(includePens)}
      >
        {includePens ? '✓ ' : ''}Vol. II Pens
      </button>
      <button
        type="button"
        onClick={() => {
          if (!includePeptides && !includePens && includePellets) return;
          setIncludePellets((v) => !v);
        }}
        style={togglePillStyle(includePellets)}
      >
        {includePellets ? '✓ ' : ''}Vol. III Pellets
      </button>

      {/* Scientific vs Fee Schedule toggle */}
      <div
        role="group"
        aria-label={isEs ? 'Edición del compendio' : 'Compendium edition'}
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
          onClick={() => setIncludePricing(false)}
          style={{
            border: 'none',
            borderRadius: '6px',
            padding: '4px 8px',
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: !includePricing ? '#003666' : 'transparent',
            color: !includePricing ? '#ffffff' : '#475569',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? 'Dossier Científico' : 'Scientific Dossier'}
        </button>
        <button
          type="button"
          onClick={() => setIncludePricing(true)}
          style={{
            border: 'none',
            borderRadius: '6px',
            padding: '4px 8px',
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer',
            background: includePricing ? '#003666' : 'transparent',
            color: includePricing ? '#ffffff' : '#475569',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? '+ Tarifa' : '+ Fees'}
        </button>
      </div>
    </div>
  );

  const selectedCount = [includePeptides, includePens, includePellets].filter(Boolean).length;

  return (
    <DocumentPreviewModal
      isOpen={isOpen}
      onClose={onClose}
      printable={false}
      getPdfBlob={getPdfBlob}
      downloadName={downloadName}
      headerControls={headerControls}
      title={isEs ? 'Atlas Clinical Compendium (3-en-1)' : 'Atlas Clinical Compendium (3-in-1)'}
      subtitle={`${selectedCount} ${isEs ? 'volúmenes' : 'volumes'} · ${
        includePricing ? currency : isEs ? 'Sin precios' : 'Non-commercial'
      }${recipientName ? ` · ${recipientName}` : ''}`}
    />
  );
}
