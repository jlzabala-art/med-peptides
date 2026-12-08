'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { FileText, Download, ShieldCheck, Globe } from '@/lib/icons';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import {
  buildDefaultProFormaNumber,
  generateCustomsDatasheetPdf,
  generateProFormaInvoicePdf,
} from '@/utils/labels/customsPackPdfGenerator';
import { getCustomsFriendlySuggestions } from '@/utils/labels/customsNaming';

const SHIPPER_STORAGE_KEY = 'atlas_customs_shipper_profile_v1';

const DEFAULT_SHIPPER = {
  name: 'Mediluxe / Atlas Dispatch',
  address: 'Dubai, United Arab Emirates',
  country: 'United Arab Emirates',
  phone: '',
  email: '',
};

function detectCustomsCountry(sourceRx = {}, currentItem = {}) {
  const hay = [
    sourceRx?.country,
    sourceRx?.shippingCountry,
    sourceRx?.patientCountry,
    sourceRx?.doctorCountry,
    sourceRx?.patient?.country,
    sourceRx?.shippingAddress?.country,
    sourceRx?.address,
    sourceRx?.patientAddress,
    sourceRx?.patient?.address,
    currentItem?.country,
    sourceRx?.patientPhone,
    sourceRx?.patient?.phone,
    currentItem?.patientPhone,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (hay.includes('kuwait') || hay.includes('+965')) return 'Kuwait';
  if (hay.includes('qatar') || hay.includes('+974')) return 'Qatar';
  return '';
}

/**
 * CustomsPackPanel
 * -----------------------------------------------------------------------------
 * Renders inside PharmacyLabelsModal when Shipping Label is active or when the
 * destination is Kuwait / Qatar, allowing inline editing & 1-click PDF export
 * for both the Customs Datasheet and Pro-Forma Invoice.
 */
export default function CustomsPackPanel({
  sourceRx = {},
  currentItem = {},
  labels = [],
  isEs = false,
}) {
  const detectedCountry = useMemo(
    () => detectCustomsCountry(sourceRx, currentItem),
    [sourceRx, currentItem]
  );

  const [expanded, setExpanded] = useState(Boolean(detectedCountry));
  const [destinationCountry, setDestinationCountry] = useState(detectedCountry || 'Kuwait');
  const [carrier, setCarrier] = useState('FedEx Express');
  const [invoiceNumber, setInvoiceNumber] = useState(() => buildDefaultProFormaNumber());
  const [shipper, setShipper] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(SHIPPER_STORAGE_KEY);
        if (saved) return { ...DEFAULT_SHIPPER, ...JSON.parse(saved) };
      } catch {}
    }
    return DEFAULT_SHIPPER;
  });

  const [consignee, setConsignee] = useState({
    name: sourceRx?.patientName || sourceRx?.patient?.name || currentItem?.patientName || '',
    address: sourceRx?.patientAddress || sourceRx?.patient?.address || sourceRx?.address || '',
    phone: sourceRx?.patientPhone || sourceRx?.patient?.phone || currentItem?.patientPhone || '',
    civilId: sourceRx?.civilId || sourceRx?.nationalId || sourceRx?.patient?.civilId || '',
  });

  const defaultCustomsName = useMemo(() => {
    return (
      currentItem?.shippingTitle ||
      getCustomsFriendlySuggestions(currentItem, labels)[0] ||
      currentItem?.name ||
      'Daily Topical Skin Care Cream (60 mL)'
    );
  }, [currentItem, labels]);

  const [lineDefaults, setLineDefaults] = useState({
    description: defaultCustomsName,
    hsCode: '3304.99',
    origin: 'Bulgaria',
    qty: 1,
    weightKg: 0.2,
    unitValue: 15,
    manufacturer:
      'Pharmapolis Compounding Pharmacy, 1A Arhimandrit Evlogi Street, 4013 Plovdiv, Bulgaria',
    ingredients:
      'Aqua (Water), Glycerin, Caprylic/Capric Triglyceride, Glyceryl Stearate, Butyrospermum Parkii (Shea) Butter, Dimethicone, Tocopherol (Vitamin E), Ethylhexylglycerin. (Alcohol-Free)',
    directions: currentItem?.posology || currentItem?.directions || 'Apply as directed once daily to clean, dry skin.',
    storage: currentItem?.storageCondition || 'Protect from direct light and moisture.',
  });

  const [busyDoc, setBusyDoc] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (detectedCountry) {
      setDestinationCountry(detectedCountry);
      setExpanded(true);
    }
  }, [detectedCountry]);

  useEffect(() => {
    setLineDefaults((prev) => ({
      ...prev,
      description: currentItem?.shippingTitle || defaultCustomsName,
    }));
  }, [currentItem?.shippingTitle, defaultCustomsName]);

  const persistShipper = (next) => {
    setShipper(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SHIPPER_STORAGE_KEY, JSON.stringify(next));
      } catch {}
    }
  };

  const handleDownloadDatasheet = async () => {
    setBusyDoc('datasheet');
    setStatusMsg('');
    try {
      const fn = await generateCustomsDatasheetPdf(
        [
          {
            shortTitle: lineDefaults.description,
            fullProductName: lineDefaults.description,
            manufacturer: lineDefaults.manufacturer,
            ingredients: lineDefaults.ingredients,
            directions: lineDefaults.directions,
            storage: lineDefaults.storage,
          },
        ],
        { rxCode: sourceRx?.code || sourceRx?.rxCode || 'KW_QA' }
      );
      setStatusMsg(isEs ? `Datasheet generado: ${fn}` : `Datasheet downloaded: ${fn}`);
    } finally {
      setBusyDoc('');
    }
  };

  const handleDownloadProForma = async () => {
    setBusyDoc('proforma');
    setStatusMsg('');
    try {
      const result = await generateProFormaInvoicePdf({
        invoiceNumber,
        shipper,
        consignee: { ...consignee, country: destinationCountry },
        items: [lineDefaults],
        carrier,
        destinationCountry,
      });

      // Persist Pro-Forma record in Firestore for audit & reprinting
      try {
        await addDoc(collection(db, 'customs_proforma_invoices'), {
          invoiceNumber: result.invoiceNumber,
          rxCode: sourceRx?.code || sourceRx?.rxCode || null,
          destinationCountry,
          carrier,
          shipper,
          consignee: { ...consignee, country: destinationCountry },
          items: [lineDefaults],
          declaredTotalEur: result.declaredTotal,
          totalWeightKg: result.totalWeight,
          createdAt: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('[CustomsPackPanel] Firestore audit log skipped:', e?.message);
      }

      setStatusMsg(
        isEs
          ? `Pro-Forma guardada y descargada: ${result.fileName}`
          : `Pro-Forma saved & downloaded: ${result.fileName}`
      );
    } finally {
      setBusyDoc('');
    }
  };

  return (
    <div
      style={{
        marginTop: '12px',
        border: detectedCountry ? '1px solid #0d9488' : '1px solid #dadce0',
        borderRadius: '10px',
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '10px 14px',
          background: detectedCountry ? '#f0fdfa' : '#f8f9fa',
          borderBottom: expanded ? '1px solid #e2e8f0' : 'none',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={16} color="#003666" />
          <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#003666' }}>
            {isEs ? 'Pack Aduana (Kuwait / Qatar): Datasheet + Pro-Forma' : 'Customs Pack (Kuwait / Qatar): Datasheet + Pro-Forma'}
          </span>
          {detectedCountry && (
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                background: '#ccfbf1',
                color: '#0f766e',
              }}
            >
              {detectedCountry} detected
            </span>
          )}
        </div>

        <button
          type="button"
          className="gcp-btn-secondary"
          onClick={() => setExpanded((p) => !p)}
          style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.76rem' }}
        >
          {expanded ? (isEs ? 'Ocultar' : 'Hide') : isEs ? 'Configurar y Descargar' : 'Configure & Download'}
        </button>
      </div>

      {expanded && (
        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
            }}
          >
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Destination Country
              <select
                value={destinationCountry}
                onChange={(e) => setDestinationCountry(e.target.value)}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              >
                <option value="Kuwait">Kuwait</option>
                <option value="Qatar">Qatar</option>
                <option value="United Arab Emirates">UAE</option>
                <option value="Saudi Arabia">Saudi Arabia</option>
              </select>
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Pro-Forma Invoice #
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Consignee Civil ID / QID #
              <input
                type="text"
                placeholder="Civil ID #"
                value={consignee.civilId}
                onChange={(e) => setConsignee((p) => ({ ...p, civilId: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Carrier
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
            }}
          >
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Shipper Name (From)
              <input
                type="text"
                value={shipper.name}
                onChange={(e) => persistShipper({ ...shipper, name: e.target.value })}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Shipper Address
              <input
                type="text"
                value={shipper.address}
                onChange={(e) => persistShipper({ ...shipper, address: e.target.value })}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Recipient Name (To)
              <input
                type="text"
                value={consignee.name}
                onChange={(e) => setConsignee((p) => ({ ...p, name: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Recipient Phone
              <input
                type="text"
                value={consignee.phone}
                onChange={(e) => setConsignee((p) => ({ ...p, phone: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '10px',
            }}
          >
            <label style={{ gridColumn: 'span 2', fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Customs Item Description (Datasheet & Pro-Forma)
              <input
                type="text"
                value={lineDefaults.description}
                onChange={(e) => setLineDefaults((p) => ({ ...p, description: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              HS Code
              <input
                type="text"
                value={lineDefaults.hsCode}
                onChange={(e) => setLineDefaults((p) => ({ ...p, hsCode: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Origin
              <input
                type="text"
                value={lineDefaults.origin}
                onChange={(e) => setLineDefaults((p) => ({ ...p, origin: e.target.value }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Weight (kg)
              <input
                type="number"
                step="0.1"
                value={lineDefaults.weightKg}
                onChange={(e) => setLineDefaults((p) => ({ ...p, weightKg: Number(e.target.value) }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
              Unit Value (€)
              <input
                type="number"
                step="1"
                value={lineDefaults.unitValue}
                onChange={(e) => setLineDefaults((p) => ({ ...p, unitValue: Number(e.target.value) }))}
                style={{ width: '100%', marginTop: '4px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '4px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="gcp-btn-secondary"
                disabled={Boolean(busyDoc)}
                onClick={handleDownloadDatasheet}
                style={{ minHeight: '38px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
              >
                <FileText size={15} />
                {busyDoc === 'datasheet' ? 'Generating…' : isEs ? 'Descargar Datasheet (PDF)' : 'Download Datasheet (PDF)'}
              </button>

              <button
                type="button"
                className="gcp-btn-primary"
                disabled={Boolean(busyDoc)}
                onClick={handleDownloadProForma}
                style={{ minHeight: '38px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
              >
                <Download size={15} />
                {busyDoc === 'proforma' ? 'Generating…' : isEs ? 'Descargar Pro-Forma Invoice (PDF)' : 'Download Pro-Forma Invoice (PDF)'}
              </button>
            </div>

            {statusMsg && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', color: '#0f766e', fontWeight: 600 }}>
                <ShieldCheck size={14} />
                {statusMsg}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
