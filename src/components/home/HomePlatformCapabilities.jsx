'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, FileCode2, QrCode, Search, ArrowRight, FlaskConical, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import ClinicalBiomarkerRangeChart from '@/components/diagnostic/ClinicalBiomarkerRangeChart';
import ExportFhirButton from '@/components/prescription/ExportFhirButton';
import {
  GcpTabs,
  GcpTabsList,
  GcpTabsTrigger,
  GcpTabsContent,
} from '@/components/ui/primitives/GcpTabs';
import {
  GcpMobileSheet,
  GcpMobileSheetTrigger,
  GcpMobileSheetContent,
} from '@/components/ui/primitives/GcpMobileSheet';

const SAMPLE_BIOMARKER_SERIES = {
  vitd: {
    label: '25-OH Vitamin D (Bloodo DBS)',
    title: '25-OH Vitamin D',
    unit: 'ng/mL',
    optimalRange: [45, 75],
    borderlineRange: [30, 45],
    dataPoints: [
      { date: 'Baseline', value: 26 },
      { date: 'Week 4', value: 38 },
      { date: 'Week 8', value: 52 },
      { date: 'Week 12', value: 61 },
    ],
  },
  nad: {
    label: 'Intracellular NAD+ Index',
    title: 'NAD+ Cellular Score',
    unit: 'uM',
    optimalRange: [35, 55],
    borderlineRange: [22, 35],
    dataPoints: [
      { date: 'Baseline', value: 21 },
      { date: 'Week 4', value: 31 },
      { date: 'Week 8', value: 42 },
      { date: 'Week 12', value: 47 },
    ],
  },
};

const SAMPLE_FHIR_PATIENT = {
  id: 'demo-patient-atlas',
  name: 'Atlas Clinical Reference Profile',
};

const SAMPLE_FHIR_PRESCRIPTIONS = [
  {
    id: 'RX-DEMO-FHIR-01',
    code: 'RX-DEMO-FHIR-01',
    status: 'approved',
    createdAt: '2026-12-01T10:00:00Z',
    items: [
      { name: 'BPC-157 + TB-500 + GHK-Cu (GLOW)', dose: '10 mg + 10 mg + 75 mg', quantity: 1 },
    ],
  },
];

const QUICK_CATEGORY_ITEMS = [
  {
    label: 'Peptides & Monographs',
    subtitle: 'Clinical dossiers, 2D/3D viewers & dosing',
    category: 'Peptides',
    href: '/collection/peptides',
  },
  {
    label: 'Recovery & Repair',
    subtitle: 'Tissue regeneration & cellular protocols',
    category: 'Recovery & Repair',
    href: '/proto?goal=Recovery%20%26%20Repair',
  },
  {
    label: 'Metabolic & Weight',
    subtitle: 'GLP-1 / GIP & metabolic optimization',
    category: 'Metabolic & Weight',
    href: '/proto?goal=Metabolic%20%26%20Weight',
  },
  {
    label: 'Longevity & Anti-Aging',
    subtitle: 'NAD+, mitochondrial & epigenetic pathways',
    category: 'Longevity & Anti-Aging',
    href: '/proto?goal=Longevity%20%26%20Anti-Aging',
  },
  {
    label: 'Reconstitution Calculator',
    subtitle: 'BAC water, U-100 units & concentration math',
    category: 'Calculator',
    href: '/calculator',
  },
  {
    label: 'Clinical Journal (MDX)',
    subtitle: 'Peer-reviewed notes & protocol briefings',
    category: null,
    href: '/blog',
  },
];

export default function HomePlatformCapabilities({ onOpenSearch, onSelectCategory }) {
  const [selectedSeries, setSelectedSeries] = useState('vitd');
  const [sheetOpen, setSheetOpen] = useState(false);
  const activeSeries = SAMPLE_BIOMARKER_SERIES[selectedSeries];

  return (
    <section
      aria-label="Atlas Clinical Infrastructure Capabilities"
      style={{
        maxWidth: '1200px',
        width: '100%',
        margin: '0 auto',
        padding: '0 20px',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(60, 64, 67, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#1a73e8',
                marginBottom: '4px',
              }}
            >
              <ShieldCheck size={14} />
              <span>Clinical Infrastructure Preview</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#202124' }}>
              Interactive Diagnostics, HL7 FHIR R4 &amp; Compounding Standards
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#5f6368', maxWidth: '700px' }}>
              Explore longitudinal DBS biomarker analytics, standards-based HL7 FHIR R4 clinical exports, and verified @pdfme vial documentation.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <GcpMobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <GcpMobileSheetTrigger asChild>
                <button
                  type="button"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    minHeight: '44px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    background: '#ffffff',
                    color: '#1a73e8',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <SlidersHorizontal size={15} />
                  <span>Browse Categories</span>
                </button>
              </GcpMobileSheetTrigger>
              <GcpMobileSheetContent
                title="Quick Clinical Categories"
                description="Jump directly to verified monographs, protocols, and clinical tools."
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
                  {QUICK_CATEGORY_ITEMS.map((item) => {
                    const rowStyle = {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      width: '100%',
                      minHeight: '48px',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #dadce0',
                      background: '#f8f9fa',
                      color: '#202124',
                      textAlign: 'left',
                      textDecoration: 'none',
                      cursor: 'pointer',
                    };
                    if (item.category && typeof onSelectCategory === 'function') {
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setSheetOpen(false);
                            onSelectCategory(item.category);
                          }}
                          style={rowStyle}
                        >
                          <div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{item.label}</div>
                            <div style={{ fontSize: '0.78rem', color: '#5f6368' }}>{item.subtitle}</div>
                          </div>
                          <ArrowRight size={16} color="#1a73e8" />
                        </button>
                      );
                    }
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setSheetOpen(false)}
                        style={rowStyle}
                      >
                        <div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{item.label}</div>
                          <div style={{ fontSize: '0.78rem', color: '#5f6368' }}>{item.subtitle}</div>
                        </div>
                        <ArrowRight size={16} color="#1a73e8" />
                      </Link>
                    );
                  })}
                </div>
              </GcpMobileSheetContent>
            </GcpMobileSheet>

            {typeof onOpenSearch === 'function' && (
              <button
                type="button"
                onClick={() => onOpenSearch()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  minHeight: '44px',
                  padding: '0 14px',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  background: '#f8f9fa',
                  color: '#3c4043',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Search size={15} />
                <span>Quick Search</span>
                <kbd
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: '#ffffff',
                    border: '1px solid #dadce0',
                    color: '#5f6368',
                  }}
                >
                  ⌘K
                </kbd>
              </button>
            )}
          </div>
        </div>

        <GcpTabs defaultValue="biomarkers">
          <GcpTabsList style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
            <GcpTabsTrigger value="biomarkers" style={{ minHeight: '44px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Activity size={15} />
              <span>Biomarker Analytics</span>
            </GcpTabsTrigger>
            <GcpTabsTrigger value="fhir" style={{ minHeight: '44px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <FileCode2 size={15} />
              <span>HL7 FHIR R4 Export</span>
            </GcpTabsTrigger>
            <GcpTabsTrigger value="labels" style={{ minHeight: '44px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <QrCode size={15} />
              <span>Vial Labels &amp; 3D Monographs</span>
            </GcpTabsTrigger>
          </GcpTabsList>

          <GcpTabsContent value="biomarkers">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#3c4043' }}>
                  {activeSeries.label} — Optimal Band ({activeSeries.optimalRange[0]}–{activeSeries.optimalRange[1]} {activeSeries.unit})
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {Object.entries(SAMPLE_BIOMARKER_SERIES).map(([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedSeries(key)}
                      style={{
                        minHeight: '36px',
                        padding: '0 12px',
                        borderRadius: '999px',
                        border: selectedSeries === key ? '1px solid #1a73e8' : '1px solid #dadce0',
                        background: selectedSeries === key ? '#e8f0fe' : '#ffffff',
                        color: selectedSeries === key ? '#1967d2' : '#5f6368',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {cfg.title}
                    </button>
                  ))}
                </div>
              </div>
              <ClinicalBiomarkerRangeChart
                title={activeSeries.title}
                unit={activeSeries.unit}
                dataPoints={activeSeries.dataPoints}
                optimalRange={activeSeries.optimalRange}
                borderlineRange={activeSeries.borderlineRange}
                height={230}
              />
            </div>
          </GcpTabsContent>

          <GcpTabsContent value="fhir">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                padding: '18px',
                borderRadius: '8px',
                background: '#f8f9fa',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ flex: '1 1 320px' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#202124', marginBottom: '4px' }}>
                  Standards-Based HL7 FHIR R4 Bundle Interoperability
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368', lineHeight: 1.5 }}>
                  Clinicians and patients can export structured MedicationRequest, DiagnosticReport, and Patient resources directly from any portal view in compliant JSON format.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <ExportFhirButton
                  patient={SAMPLE_FHIR_PATIENT}
                  prescriptions={SAMPLE_FHIR_PRESCRIPTIONS}
                  label="Download Sample FHIR R4 Bundle"
                />
                <Link
                  href="/calculator"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '44px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    background: '#ffffff',
                    color: '#1a73e8',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <FlaskConical size={15} />
                  <span>Open Reconstitution Calculator</span>
                </Link>
              </div>
            </div>
          </GcpTabsContent>

          <GcpTabsContent value="labels">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              <Link
                href="/p/glow"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  background: '#f8f9fa',
                  textDecoration: 'none',
                  color: '#202124',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>GLOW Clinical Monograph &amp; 3D Viewer</div>
                  <div style={{ fontSize: '0.8rem', color: '#5f6368', marginTop: '4px' }}>
                    Interactive molecular structure viewer, reconstitution guide, and QR batch verification.
                  </div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#1a73e8' }}>
                  <span>Inspect Monograph</span>
                  <ArrowRight size={14} />
                </span>
              </Link>

              <a
                href="/api/vial-label/glow"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  background: '#f8f9fa',
                  textDecoration: 'none',
                  color: '#202124',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>Thermal Vial Label PDF (38×90mm)</div>
                  <div style={{ fontSize: '0.8rem', color: '#5f6368', marginTop: '4px' }}>
                    Declarative @pdfme label rendering with verified compound strength and QR link.
                  </div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#1a73e8' }}>
                  <span>Open Sample PDF</span>
                  <ArrowRight size={14} />
                </span>
              </a>

              <Link
                href="/raw/virgin-olive-oil"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  background: '#f8f9fa',
                  textDecoration: 'none',
                  color: '#202124',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>Raw API &amp; Excipient Datasheets</div>
                  <div style={{ fontSize: '0.8rem', color: '#5f6368', marginTop: '4px' }}>
                    Dedicated pharmaceutical raw material specifications separate from peptide vials.
                  </div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#1a73e8' }}>
                  <span>View Raw API Datasheet</span>
                  <ArrowRight size={14} />
                </span>
              </Link>
            </div>
          </GcpTabsContent>
        </GcpTabs>
      </div>
    </section>
  );
}
