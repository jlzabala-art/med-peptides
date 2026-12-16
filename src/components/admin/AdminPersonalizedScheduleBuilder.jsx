'use client';

import React, { useState, useMemo } from 'react';
import { Copy, Check, ExternalLink, FileText, Globe, MessageCircle, Sparkles } from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';

const SCHEDULE_TARGETS = [
  {
    id: 'compendium',
    label: '3-in-1 Clinical Compendium (Peptides + Pens + Pellets)',
    onlinePath: '/pricing/compendium',
    pdfPath: '/pricing/compendium/pdf',
    supportsVolumes: true,
    supportsPricingFlag: true,
  },
  {
    id: 'peptides',
    label: 'Vol. I · Sterile Lyophilized Peptides (/pricing/peptides)',
    onlinePath: '/pricing/peptides',
    pdfPath: '/pricing/compendium/pdf?volumes=peptides',
    supportsVolumes: false,
    supportsPricingFlag: true,
  },
  {
    id: 'pens',
    label: 'Vol. II · 3 mL Multi-Dose Pens (/pricing/pens)',
    onlinePath: '/pricing/pens',
    pdfPath: '/pricing/compendium/pdf?volumes=pens',
    supportsVolumes: false,
    supportsPricingFlag: true,
  },
  {
    id: 'pellets',
    label: 'Vol. III · EU GMP Hormone Pellets (/pricing/pellets · No NP LABS)',
    onlinePath: '/pricing/pellets',
    pdfPath: '/pricing/compendium/pdf?volumes=pellets',
    supportsVolumes: false,
    supportsPricingFlag: true,
  },
  {
    id: '24genetics',
    label: '24Genetics DNA Panels (/pricing/24genetics)',
    onlinePath: '/pricing/24genetics',
    pdfPath: null,
    supportsVolumes: false,
    supportsPricingFlag: false,
  },
  {
    id: 'colway',
    label: 'Colway Cellular Derma (/pricing/colway)',
    onlinePath: '/pricing/colway',
    pdfPath: null,
    supportsVolumes: false,
    supportsPricingFlag: false,
  },
  {
    id: 'bloodo',
    label: 'Bloodo™ DBS Diagnostics (/pricing/bloodo)',
    onlinePath: '/pricing/bloodo',
    pdfPath: null,
    supportsVolumes: false,
    supportsPricingFlag: false,
  },
  {
    id: 'fillers',
    label: 'Aesthetic Boosters & Fillers (/pricing/fillers)',
    onlinePath: '/pricing/fillers',
    pdfPath: null,
    supportsVolumes: false,
    supportsPricingFlag: false,
  },
];

export default function AdminPersonalizedScheduleBuilder() {
  const [recipient, setRecipient] = useState('');
  const [scheduleId, setScheduleId] = useState('compendium');
  const [lang, setLang] = useState('en');
  const [currency, setCurrency] = useState('USD');
  const [includePricing, setIncludePricing] = useState(true);
  const [volPeptides, setVolPeptides] = useState(true);
  const [volPens, setVolPens] = useState(true);
  const [volPellets, setVolPellets] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');

  const origin = typeof window !== 'undefined'
    ? window.location.origin
    : 'https://www.atlashealth-services.com';

  const activeTarget = useMemo(
    () => SCHEDULE_TARGETS.find((t) => t.id === scheduleId) || SCHEDULE_TARGETS[0],
    [scheduleId]
  );

  const selectedVolumes = useMemo(() => {
    const vols = [];
    if (volPeptides) vols.push('peptides');
    if (volPens) vols.push('pens');
    if (volPellets) vols.push('pellets');
    return vols.length > 0 ? vols : ['peptides', 'pens', 'pellets'];
  }, [volPeptides, volPens, volPellets]);

  const { onlineUrl, pdfUrl } = useMemo(() => {
    const cleanTo = recipient.trim().slice(0, 80);

    const onlineParams = new URLSearchParams();
    onlineParams.set('lang', lang);
    onlineParams.set('currency', currency);
    if (activeTarget.supportsPricingFlag) {
      onlineParams.set('pricing', includePricing ? '1' : '0');
    }
    if (activeTarget.supportsVolumes && selectedVolumes.length < 3) {
      onlineParams.set('volumes', selectedVolumes.join(','));
      if (selectedVolumes.length === 1) {
        onlineParams.set('vol', selectedVolumes[0]);
      }
    }
    if (cleanTo) {
      onlineParams.set('to', cleanTo);
    }
    const nextOnline = `${origin}${activeTarget.onlinePath}?${onlineParams.toString()}`;

    let nextPdf = '';
    if (activeTarget.pdfPath) {
      const [basePdf, presetQs] = activeTarget.pdfPath.split('?');
      const pdfParams = new URLSearchParams(presetQs || '');
      pdfParams.set('lang', lang);
      pdfParams.set('currency', currency);
      pdfParams.set('pricing', includePricing ? '1' : '0');
      if (activeTarget.supportsVolumes && selectedVolumes.length < 3) {
        pdfParams.set('volumes', selectedVolumes.join(','));
      }
      if (cleanTo) {
        pdfParams.set('to', cleanTo);
      }
      nextPdf = `${origin}${basePdf}?${pdfParams.toString()}`;
    }

    return { onlineUrl: nextOnline, pdfUrl: nextPdf };
  }, [origin, activeTarget, lang, currency, includePricing, selectedVolumes, recipient]);

  const handleCopy = (text, key, label) => {
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleCopyWhatsapp = () => {
    const cleanTo = recipient.trim();
    const isEs = lang === 'es';
    const greeting = cleanTo
      ? (isEs ? `Hola ${cleanTo},` : `Hi ${cleanTo},`)
      : (isEs ? 'Hola,' : 'Hello,');

    const lines = [
      greeting,
      '',
      isEs
        ? `Te comparto tu lista clínica personalizada de Atlas Health (${currency}${includePricing ? ' · Tarifas EXW' : ' · Dossier Científico'}):`
        : `Here is your personalized Atlas Health clinical schedule (${currency}${includePricing ? ' · EXW Fees' : ' · Scientific Dossier'}):`,
      '',
      `🌐 ${isEs ? 'Catálogo Online Interactivo' : 'Interactive Online Schedule'}:`,
      onlineUrl,
    ];

    if (pdfUrl) {
      lines.push(
        '',
        `📄 ${isEs ? 'Descarga Directa en PDF' : 'Direct PDF Download'}:`,
        pdfUrl
      );
    }

    lines.push(
      '',
      isEs
        ? 'Quedamos a tu disposición para cualquier consulta técnica o pedido.'
        : 'Please let us know if you need any clinical specifications or proforma support.'
    );

    handleCopy(lines.join('\n'), 'whatsapp', 'WhatsApp message');
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '10px',
        padding: '1rem 1.15rem',
        marginBottom: '1.25rem',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#003666',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={15} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 750, color: '#0f172a' }}>
              Personalized Client Schedule Generator (Online + PDF)
            </h3>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>
              Generate client-branded links (`?to=...`) for both the interactive web schedule and direct PDF download.
            </p>
          </div>
        </div>
      </div>

      {/* Controls Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '0.75rem',
          marginBottom: '0.85rem',
        }}
      >
        <div>
          <label
            htmlFor="personalized-to-input"
            style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}
          >
            Client / Clinic Name (`to`)
          </label>
          <input
            id="personalized-to-input"
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g. Nuria or Dr. Nuria · Clinic"
            maxLength={80}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              color: '#0f172a',
              background: '#f8fafc',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label
            htmlFor="personalized-schedule-select"
            style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}
          >
            Price Schedule
          </label>
          <select
            id="personalized-schedule-select"
            value={scheduleId}
            onChange={(e) => setScheduleId(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              color: '#0f172a',
              background: '#f8fafc',
            }}
          >
            {SCHEDULE_TARGETS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="personalized-lang-select"
            style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}
          >
            Language
          </label>
          <select
            id="personalized-lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              color: '#0f172a',
              background: '#f8fafc',
            }}
          >
            <option value="en">English (EN)</option>
            <option value="es">Español (ES)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="personalized-currency-select"
            style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}
          >
            Currency
          </label>
          <select
            id="personalized-currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              color: '#0f172a',
              background: '#f8fafc',
            }}
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="AED">AED (د.إ)</option>
          </select>
        </div>

        {activeTarget.supportsPricingFlag && (
          <div>
            <label
              htmlFor="personalized-mode-select"
              style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}
            >
              Commercial Mode
            </label>
            <select
              id="personalized-mode-select"
              value={includePricing ? '1' : '0'}
              onChange={(e) => setIncludePricing(e.target.value === '1')}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                color: '#0f172a',
                background: '#f8fafc',
              }}
            >
              <option value="1">EXW Price Schedule (pricing=1)</option>
              <option value="0">Scientific Dossier · No Prices (pricing=0)</option>
            </select>
          </div>
        )}
      </div>

      {/* Compendium Volumes selector */}
      {activeTarget.supportsVolumes && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
            Included Volumes:
          </span>
          {[
            { key: 'peptides', label: 'Vol. I · 10R Peptides', active: volPeptides, toggle: () => setVolPeptides((v) => !v) },
            { key: 'pens', label: 'Vol. II · 3 mL Pens', active: volPens, toggle: () => setVolPens((v) => !v) },
            { key: 'pellets', label: 'Vol. III · Hormone Pellets (EU GMP)', active: volPellets, toggle: () => setVolPellets((v) => !v) },
          ].map((vol) => (
            <button
              key={vol.key}
              type="button"
              onClick={vol.toggle}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '0.73rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: vol.active ? '#003666' : '#cbd5e1',
                background: vol.active ? '#eff6ff' : '#f8fafc',
                color: vol.active ? '#003666' : '#64748b',
              }}
            >
              {vol.active ? '✓ ' : ''}{vol.label}
            </button>
          ))}
        </div>
      )}

      {/* Generated Links Output */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '8px 10px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: 700, color: '#003666', minWidth: '105px' }}>
            <Globe size={14} /> Online Link
          </span>
          <code
            style={{
              flex: '1 1 280px',
              fontSize: '0.75rem',
              color: '#334155',
              wordBreak: 'break-all',
              fontFamily: 'var(--font-jetbrains-mono), monospace',
            }}
          >
            {onlineUrl}
          </code>
          <div style={{ display: 'inline-flex', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => handleCopy(onlineUrl, 'online', 'Online URL')}
              className="gcp-btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.73rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedKey === 'online' ? <Check size={13} /> : <Copy size={13} />} Copy
            </button>
            <a
              href={onlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gcp-btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.73rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <ExternalLink size={13} /> Open
            </a>
          </div>
        </div>

        {pdfUrl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '8px 10px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: 700, color: '#0f766e', minWidth: '105px' }}>
              <FileText size={14} /> Direct PDF
            </span>
            <code
              style={{
                flex: '1 1 280px',
                fontSize: '0.75rem',
                color: '#334155',
                wordBreak: 'break-all',
                fontFamily: 'var(--font-jetbrains-mono), monospace',
              }}
            >
              {pdfUrl}
            </code>
            <div style={{ display: 'inline-flex', gap: '6px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => handleCopy(pdfUrl, 'pdf', 'PDF URL')}
                className="gcp-btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.73rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                {copiedKey === 'pdf' ? <Check size={13} /> : <Copy size={13} />} Copy
              </button>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gcp-btn-primary"
                style={{ padding: '4px 10px', fontSize: '0.73rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <ExternalLink size={13} /> Open PDF
              </a>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '2px' }}>
          <button
            type="button"
            onClick={handleCopyWhatsapp}
            className="gcp-btn-secondary"
            style={{ padding: '5px 12px', fontSize: '0.75rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {copiedKey === 'whatsapp' ? <Check size={14} /> : <MessageCircle size={14} />}
            <span>Copy WhatsApp Message (Online + PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
