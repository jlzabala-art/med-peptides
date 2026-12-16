'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import {
  Sparkles,
  Dna,
  Download,
  Upload,
  ShieldAlert,
  Stethoscope,
  Scissors,
  FlaskConical,
  Pill,
  AlertTriangle,
  CheckCircle2,
  Info,
  Globe,
} from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';
import {
  evaluateSkinHair24g,
  PRACTICE_MODES,
  EVIDENCE_SOURCES,
  REGISTERED_SKIN_HAIR_SAMPLES,
  DEFAULT_ANAMNESIS,
} from '@/data/genomics/skinHairEngine24g';

const HAIR_LOSS_OPTIONS = [
  { value: 'diffuse_telogen', labelEs: 'Efluvio / Caída difusa', labelEn: 'Diffuse / Telogen shedding' },
  { value: 'androgenetic', labelEs: 'Alopecia androgenética', labelEn: 'Androgenetic alopecia' },
  { value: 'areata', labelEs: 'Alopecia areata (placas)', labelEn: 'Alopecia areata (patchy)' },
  { value: 'preventive', labelEs: 'Preventivo / Densidad', labelEn: 'Preventive / Density' },
  { value: 'none', labelEs: 'Sin caída capilar (Solo Skin)', labelEn: 'No hair loss (Skin focus)' },
];

const LEVEL_TO_STATUS = (lvl) => {
  if (lvl <= -2) return 'error';
  if (lvl === -1) return 'pending';
  if (lvl >= 1) return 'active';
  return 'inactive';
};

const LEVEL_LABEL = (lvl, lang) => {
  const es = { '-2': 'Desfavorable', '-1': 'Poco desfavorable', '0': 'Media', '1': 'Poco favorable', '2': 'Favorable' };
  const en = { '-2': 'Unfavorable', '-1': 'Slightly unfav.', '0': 'Average', '1': 'Slightly fav.', '2': 'Favorable' };
  return (lang === 'es' ? es : en)[String(lvl)] || (lang === 'es' ? 'Media' : 'Average');
};

export default function SkinHairReportClient({
  initialSample = '356556',
  initialMode = PRACTICE_MODES.AESTHETIC_CLINIC,
  initialLang = '',
}) {
  const [lang, setLang] = useSyncedLanguage(initialLang);
  const [practiceMode, setPracticeMode] = useState(initialMode);
  const [selectedPreset, setSelectedPreset] = useState(
    REGISTERED_SKIN_HAIR_SAMPLES[initialSample] ? initialSample : '356556'
  );
  const [customExtracted, setCustomExtracted] = useState(null);
  const [anamnesis, setAnamnesis] = useState({ ...DEFAULT_ANAMNESIS });
  const [viewDepth, setViewDepth] = useState('simple'); // 'simple' | 'technical'
  const [activeTab, setActiveTab] = useState('skin'); // 'skin' | 'hair' | 'nutri' | 'formulas' | 'genotypes'
  const [isParsing, setIsParsing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const fileInputRef = useRef(null);

  const isEs = lang === 'es';
  const isAesthetic = practiceMode === PRACTICE_MODES.AESTHETIC_CLINIC;

  const evaluation = useMemo(() => {
    if (customExtracted) {
      return evaluateSkinHair24g({
        sampleId: customExtracted.sampleCode,
        patientName: customExtracted.patientName,
        gender: customExtracted.gender,
        traits: customExtracted.traits,
        practiceMode,
        anamnesis,
        lang,
      });
    }
    const preset = REGISTERED_SKIN_HAIR_SAMPLES[selectedPreset] || REGISTERED_SKIN_HAIR_SAMPLES['356556'];
    return evaluateSkinHair24g({
      sampleId: preset.sampleId,
      patientName: preset.patientName,
      gender: preset.gender,
      traits: preset.traits,
      practiceMode,
      anamnesis: { ...anamnesis, gender: preset.gender },
      lang,
    });
  }, [customExtracted, selectedPreset, practiceMode, anamnesis, lang]);

  const handleSelectPreset = (sampleId) => {
    setCustomExtracted(null);
    setSelectedPreset(sampleId);
    const preset = REGISTERED_SKIN_HAIR_SAMPLES[sampleId];
    if (preset) {
      setAnamnesis((prev) => ({
        ...prev,
        gender: preset.gender,
        hairLossType: preset.gender === 'Male' ? 'androgenetic' : 'diffuse_telogen',
      }));
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('practiceMode', practiceMode);
      fd.append('lang', lang);
      const res = await fetch('/api/compounding/parse-24genetics-skin-hair', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Error extracting 24Genetics PDF');
      }
      setCustomExtracted(data);
      setAnamnesis((prev) => ({ ...prev, gender: data.gender || prev.gender }));
      toast.success(
        isEs
          ? `PDF de ${data.patientName} extraído (${Object.keys(data.traits || {}).length} rasgos)`
          : `Extracted ${data.patientName} PDF (${Object.keys(data.traits || {}).length} traits)`
      );
    } catch (err) {
      toast.error(err.message || 'PDF extraction error');
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const payload = {
        sampleId: evaluation.patient.sampleId,
        patientName: evaluation.patient.name,
        clinicName: evaluation.patient.clinicName,
        specialistName: evaluation.patient.specialistName,
        gender: evaluation.patient.gender,
        traits: customExtracted?.traits || REGISTERED_SKIN_HAIR_SAMPLES[selectedPreset]?.traits,
        practiceMode,
        audience: viewDepth === 'simple' ? 'client' : 'professional',
        anamnesis,
        lang,
      };
      const res = await fetch('/api/reports/24genomics-skin-hair-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to generate PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Atlas-DermaHair-${isAesthetic ? 'Estetica' : 'Medico'}-${evaluation.patient.sampleId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(isEs ? 'Informe PDF descargado' : 'PDF Report downloaded');
    } catch (err) {
      toast.error(err.message || 'Download error');
    } finally {
      setIsDownloading(false);
    }
  };

  const activesColumns = useMemo(() => [
    {
      key: 'name',
      header: isEs ? 'Principio Activo' : 'Active Ingredient',
      width: '32%',
      render: (_, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ fontWeight: 700, color: row.blocked ? '#64748b' : '#0f172a', fontSize: '0.84rem' }}>
            {isEs ? row.name : (row.nameEn || row.name)}
          </span>
          {row.blocked && row.blockReason && (
            <span style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 600 }}>
              {row.blockReason}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'score',
      header: isEs ? 'Idoneidad' : 'Suitability',
      width: '16%',
      render: (val, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '99px', overflow: 'hidden', minWidth: '54px' }}>
            <div
              style={{
                width: `${row.blocked ? 100 : val}%`,
                height: '100%',
                background: row.blocked ? '#dc2626' : val >= 85 ? '#16a34a' : val >= 65 ? '#2563eb' : '#64748b',
              }}
            />
          </div>
          <span style={{ fontWeight: 700, fontSize: '0.78rem', color: row.blocked ? '#dc2626' : '#0f172a' }}>
            {row.blocked ? 'BLOCK' : `${val}/100`}
          </span>
        </div>
      ),
    },
    {
      key: 'evidenceSource',
      header: isEs ? 'Base' : 'Basis',
      width: '16%',
      render: (val) => {
        const label = val === EVIDENCE_SOURCES.GENOTYPE_DIRECT
          ? (isEs ? 'Genotipo 24G' : '24G Genotype')
          : val === EVIDENCE_SOURCES.PATHWAY_SUPPORT
            ? (isEs ? 'Vía 24G' : '24G Pathway')
            : (isEs ? 'Anamnesis' : 'Anamnesis');
        const status = val === EVIDENCE_SOURCES.GENOTYPE_DIRECT ? 'active' : val === EVIDENCE_SOURCES.PATHWAY_SUPPORT ? 'synced' : 'inactive';
        return <StatusBadge status={status} label={label} />;
      },
    },
    {
      key: 'rationale',
      header: isEs ? 'Justificación y Marcadores 24G' : 'Rationale & 24G Markers',
      width: '36%',
      render: (_, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.78rem' }}>
          <span style={{ color: '#334155', lineHeight: 1.4 }}>{isEs ? row.rationaleEs : row.rationaleEn}</span>
          <span style={{ color: '#64748b', fontStyle: 'italic', fontSize: '0.72rem' }}>{row.markers}</span>
        </div>
      ),
    },
  ], [isEs]);

  const genotypeColumns = useMemo(() => [
    {
      key: 'label',
      header: isEs ? 'Rasgo 24Genetics' : '24Genetics Trait',
      width: '30%',
      render: (_, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.84rem' }}>
            {isEs ? row.labelEs : row.labelEn}
          </span>
          <span style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase' }}>{row.category.replace('_', ' ')}</span>
        </div>
      ),
    },
    {
      key: 'level',
      header: isEs ? 'Semáforo 24G' : '24G Result',
      width: '18%',
      render: (val) => <StatusBadge status={LEVEL_TO_STATUS(val)} label={LEVEL_LABEL(val, lang)} />,
    },
    {
      key: 'markers',
      header: isEs ? 'Genes y Genotipos' : 'Genes & Genotypes',
      width: '52%',
      render: (markers) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {(markers || []).filter((m) => m.gene !== 'Intergenic' && m.gene !== 'Intron').slice(0, 10).map((m, i) => (
            <span
              key={`${m.gene}-${i}`}
              style={{
                fontSize: '0.72rem',
                fontFamily: 'ui-monospace, monospace',
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                borderRadius: '4px',
                padding: '1px 6px',
                color: '#0f172a',
              }}
            >
              {m.gene}: <strong>{m.gt}</strong>
            </span>
          ))}
        </div>
      ),
    },
  ], [isEs, lang]);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '48px' }}>
      {/* Sticky Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '14px 20px',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: isAesthetic ? '#9d174d' : '#003666',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Dna size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                ATLAS DermaHair DNA™
              </h1>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                {isEs
                  ? '24Genetics Skin & Hair → Informe tipo TrichoTest™ + Diferencial Dermocosmético'
                  : '24Genetics Skin & Hair → TrichoTest-Style + Skin Dermocosmetic Engine'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setLang(isEs ? 'en' : 'es')}
              className="gcp-btn-secondary"
              style={{ minHeight: '40px', padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Globe size={15} />
              <span>{isEs ? 'ES' : 'EN'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={handlePdfUpload}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="gcp-btn-secondary"
              style={{ minHeight: '40px', padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Upload size={15} />
              <span>{isParsing ? (isEs ? 'Extrayendo...' : 'Parsing...') : (isEs ? 'Subir PDF 24Genetics' : 'Upload 24G PDF')}</span>
            </button>

            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPdf}
              className="gcp-btn-primary"
              style={{
                minHeight: '40px',
                padding: '0 16px',
                background: isAesthetic ? '#9d174d' : '#003666',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Download size={15} />
              <span>{isDownloading ? (isEs ? 'Generando PDF...' : 'Generating...') : (isEs ? 'Descargar Informe PDF' : 'Download PDF Report')}</span>
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Practice Mode + Patient Selector */}
        <section
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
          {/* Mode Switcher */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? '1. Modo de Práctica (Clínica Estética vs. Médica)' : '1. Practice Mode (Aesthetic vs. Medical Rx)'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setPracticeMode(PRACTICE_MODES.AESTHETIC_CLINIC)}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: isAesthetic ? '2px solid #9d174d' : '1px solid #cbd5e1',
                  background: isAesthetic ? '#fdf2f8' : '#ffffff',
                  color: isAesthetic ? '#9d174d' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={16} />
                <span>{isEs ? 'Clínica Estética (Cosmético · Sin Rx)' : 'Aesthetic Clinic (Cosmetic · No Drugs)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPracticeMode(PRACTICE_MODES.MEDICAL_RX)}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: !isAesthetic ? '2px solid #003666' : '1px solid #cbd5e1',
                  background: !isAesthetic ? '#eff6ff' : '#ffffff',
                  color: !isAesthetic ? '#003666' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <Stethoscope size={16} />
                <span>{isEs ? 'Clínica Médica (Fórmulas Rx)' : 'Medical Clinic (Rx Formulas)'}</span>
              </button>
            </div>
          </div>

          {/* Preset / Patient Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? '2. Perfil 24Genetics Skin & Hair Cargado' : '2. Loaded 24Genetics Skin & Hair Profile'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => handleSelectPreset('356556')}
                style={{
                  minHeight: '44px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: !customExtracted && selectedPreset === '356556' ? '2px solid #0d9488' : '1px solid #cbd5e1',
                  background: !customExtracted && selectedPreset === '356556' ? '#f0fdfa' : '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Olivia (356556 · {isEs ? 'Mujer' : 'Female'})
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('356548')}
                style={{
                  minHeight: '44px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: !customExtracted && selectedPreset === '356548' ? '2px solid #0d9488' : '1px solid #cbd5e1',
                  background: !customExtracted && selectedPreset === '356548' ? '#f0fdfa' : '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Mike (356548 · {isEs ? 'Hombre' : 'Male'})
              </button>
              <CopyableId value={evaluation.patient.sampleId} />
            </div>
          </div>

          {/* Quick Clinical / Aesthetic Anamnesis */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? '3. Anamnesis y Seguridad (Estilo TrichoTest)' : '3. Anamnesis & Safety Locks'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={anamnesis.hairLossType}
                onChange={(e) => setAnamnesis((p) => ({ ...p, hairLossType: e.target.value }))}
                style={{ minHeight: '44px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', flex: 1 }}
              >
                {HAIR_LOSS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isEs ? opt.labelEs : opt.labelEn}
                  </option>
                ))}
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 600, color: '#334155', minHeight: '44px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(anamnesis.pregnantOrBreastfeeding)}
                  onChange={(e) => setAnamnesis((p) => ({ ...p, pregnantOrBreastfeeding: e.target.checked }))}
                />
                <span>{isEs ? 'Embarazo / Lactancia' : 'Pregnancy / Lactation'}</span>
              </label>
            </div>
          </div>
        </section>

        {/* View Depth Toggle: Simple (Client/Aesthetician) vs Technical (Genes/PGx) */}
        <section
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '10px 14px',
          }}
        >
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
            {isEs ? 'Nivel de lectura del informe:' : 'Report reading mode:'}
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setViewDepth('simple')}
              style={{
                minHeight: '38px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: viewDepth === 'simple' ? '2px solid #0d9488' : '1px solid #cbd5e1',
                background: viewDepth === 'simple' ? '#f0fdfa' : '#ffffff',
                color: viewDepth === 'simple' ? '#0f766e' : '#475569',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {isEs ? 'Vista Simple (Cliente / Esteticista)' : 'Simple View (Client / Aesthetician)'}
            </button>
            <button
              type="button"
              onClick={() => setViewDepth('technical')}
              style={{
                minHeight: '38px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: viewDepth === 'technical' ? '2px solid #003666' : '1px solid #cbd5e1',
                background: viewDepth === 'technical' ? '#eff6ff' : '#ffffff',
                color: viewDepth === 'technical' ? '#003666' : '#475569',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {isEs ? 'Vista Técnica (Genes y Evidencia)' : 'Technical View (Genes & Evidence)'}
            </button>
          </div>
        </section>

        {/* 30-Second Plain-Language Action Plan (Always Visible First) */}
        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
            {isEs ? 'Tu Plan en 30 Segundos (En lenguaje claro)' : 'Your 30-Second Action Plan (Plain Language)'}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            {(evaluation.quickActionPlan || []).map((step) => (
              <div
                key={step.id}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${isAesthetic ? '#9d174d' : '#003666'}`,
                  borderRadius: '8px',
                  padding: '12px',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.86rem', color: isAesthetic ? '#9d174d' : '#003666', marginBottom: '6px' }}>
                  {isEs ? step.titleEs : step.titleEn}
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#334155', lineHeight: 1.45 }}>
                  {isEs ? step.summaryEs : step.summaryEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {viewDepth === 'simple' ? (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Simple Priorities */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <h2 style={{ margin: '0 0 10px 0', fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                {isEs ? 'Lo que más necesita tu piel y cabello hoy' : 'What your skin & hair need most today'}
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {evaluation.redAlerts.length === 0 ? (
                  <span style={{ fontSize: '0.82rem', color: '#15803d', fontWeight: 600 }}>
                    {isEs ? 'Sin alertas genéticas destacadas: enfoque preventivo.' : 'No high-risk genetic alerts: focus on prevention.'}
                  </span>
                ) : (
                  evaluation.redAlerts.map((a) => (
                    <div key={a.key} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 10px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{isEs ? a.labelEs : a.labelEn}</span>
                      <StatusBadge status={LEVEL_TO_STATUS(a.level)} label={LEVEL_LABEL(a.level, lang)} />
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Simple Cabin & Formulas */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
              {evaluation.formulas.map((fm) => (
                <div
                  key={fm.id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderLeft: `4px solid ${fm.requiresPrescription ? '#dc2626' : '#16a34a'}`,
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>
                      {isEs ? fm.titleEs : fm.titleEn}
                    </h3>
                    <StatusBadge
                      status={fm.requiresPrescription ? 'error' : 'active'}
                      label={fm.requiresPrescription ? (isEs ? 'Receta Médica' : 'Rx Required') : (isEs ? 'Cosmético · Sin Rx' : 'Cosmetic · No Rx')}
                    />
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic' }}>
                    {isEs ? fm.vehicle : (fm.vehicleEn || fm.vehicle)}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {fm.ingredients.map((ing, idx) => (
                      <li key={idx} style={{ fontSize: '0.8rem', color: '#0f172a' }}>
                        <span>{isEs ? ing.name : (ing.nameEn || ing.name)}</span> — <strong>{ing.strength}</strong>
                      </li>
                    ))}
                  </ul>
                  <div style={{ marginTop: 'auto', paddingTop: '6px', borderTop: '1px solid #f1f5f9', fontSize: '0.76rem', color: '#334155' }}>
                    <strong>{isEs ? 'Cómo usarlo:' : 'How to use:'}</strong> {isEs ? fm.posologyEs : fm.posologyEn}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
        {/* 4 KPI Cards (Golden Rule #22) */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
          {[
            {
              title: isEs ? 'Rasgos 24G Evaluados' : '24G Traits Evaluated',
              value: evaluation.summaryStats.totalTraitsEvaluated,
              sub: `${evaluation.patient.name} · ${evaluation.patient.gender}`,
              color: '#0d9488',
            },
            {
              title: isEs ? 'Alertas Genéticas (Rojo/Ámbar)' : 'Genetic Priorities (Red/Amber)',
              value: evaluation.summaryStats.highRiskCount + evaluation.summaryStats.moderateRiskCount,
              sub: `${evaluation.summaryStats.highRiskCount} ${isEs ? 'críticos (-2)' : 'high (-2)'}`,
              color: '#dc2626',
            },
            {
              title: isEs ? 'Fórmulas Personalizadas' : 'Personalized Formulas',
              value: evaluation.formulas.length,
              sub: isAesthetic ? (isEs ? '0 fármacos · 100% Cosmético' : '0 drugs · 100% Cosmetic') : (isEs ? 'Incluye Magistrales Rx' : 'Includes Magistral Rx'),
              color: isAesthetic ? '#9d174d' : '#003666',
            },
            {
              title: isEs ? 'Brechas PGx Declaradas' : 'PGx Gaps Disclosed',
              value: evaluation.pgxGapDisclosure.length,
              sub: isEs ? 'Cero alucinación de SNPs' : 'Zero SNP fabrication',
              color: '#2563eb',
            },
          ].map((k) => (
            <div key={k.title} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 16px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.title}</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: k.color, margin: '4px 0' }}>{k.value}</div>
              <div style={{ fontSize: '0.75rem', color: '#475569' }}>{k.sub}</div>
            </div>
          ))}
        </section>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'skin', icon: Sparkles, label: isEs ? 'Skin & Cabina (Diferencial 24G)' : 'Skin & Cabin (24G Differentiator)' },
            { id: 'hair', icon: Scissors, label: isEs ? (isAesthetic ? 'Cabello (Cosmético)' : 'Cabello (Rx & Activos)') : 'Hair Matrix' },
            { id: 'nutri', icon: Pill, label: isEs ? 'Nutricosmética (ADN)' : 'Nutricosmetics (DNA)' },
            { id: 'formulas', icon: FlaskConical, label: isEs ? 'Fórmulas Listas' : 'Personalized Formulas' },
            { id: 'genotypes', icon: Dna, label: isEs ? 'Mapa Genético 24G + Transparencia' : '24G Genotypes + Transparency' },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  minHeight: '44px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: active ? `2px solid ${isAesthetic ? '#9d174d' : '#003666'}` : '1px solid #cbd5e1',
                  background: active ? (isAesthetic ? '#fdf2f8' : '#eff6ff') : '#ffffff',
                  color: active ? (isAesthetic ? '#9d174d' : '#003666') : '#475569',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Contents */}
        {activeTab === 'skin' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                {isEs ? 'Protocolos en Cabina y Alertas de Seguridad (Koebner / Láser)' : 'In-Cabin Aesthetic Protocols & Safety Alerts'}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                {evaluation.cabinProcedures.map((proc) => {
                  const caution = proc.status === 'caution';
                  return (
                    <div
                      key={proc.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        background: caution ? '#fffbeb' : '#f0fdf4',
                        border: `1px solid ${caution ? '#fde68a' : '#bbf7d0'}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.82rem', color: caution ? '#b45309' : '#15803d', marginBottom: '4px' }}>
                        {caution ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
                        <span>{isEs ? proc.titleEs : proc.titleEn}</span>
                      </div>
                      <p style={{ margin: '0 0 6px 0', fontSize: '0.78rem', color: '#334155', lineHeight: 1.45 }}>
                        {isEs ? proc.detailEs : proc.detailEn}
                      </p>
                      <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'ui-monospace, monospace' }}>{proc.markers}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <DataTable
              columns={activesColumns}
              data={evaluation.recommendations.skin}
              keyField="id"
              globalSearch={false}
              initialRowsPerPage={25}
            />
          </div>
        )}

        {activeTab === 'hair' && (
          <DataTable
            columns={activesColumns}
            data={evaluation.recommendations.hair}
            keyField="id"
            globalSearch={false}
            initialRowsPerPage={25}
          />
        )}

        {activeTab === 'nutri' && (
          <DataTable
            columns={activesColumns}
            data={evaluation.recommendations.nutricosmetics}
            keyField="id"
            globalSearch={false}
            initialRowsPerPage={25}
          />
        )}

        {activeTab === 'formulas' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {evaluation.formulas.map((fm) => (
              <div
                key={fm.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${fm.requiresPrescription ? '#dc2626' : '#16a34a'}`,
                  borderRadius: '10px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                    {isEs ? fm.titleEs : fm.titleEn}
                  </h3>
                  <StatusBadge
                    status={fm.requiresPrescription ? 'error' : 'active'}
                    label={fm.requiresPrescription ? (isEs ? 'Receta Médica' : 'Rx Required') : (isEs ? 'Cosmético · Sin Rx' : 'Cosmetic · No Rx')}
                  />
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', fontStyle: 'italic' }}>{isEs ? fm.vehicle : (fm.vehicleEn || fm.vehicle)}</div>
                <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {fm.ingredients.map((ing, idx) => (
                    <li key={idx} style={{ fontSize: '0.82rem', color: '#0f172a' }}>
                      <span>{isEs ? ing.name : (ing.nameEn || ing.name)}</span> — <strong style={{ color: isAesthetic ? '#9d174d' : '#003666' }}>{ing.strength}</strong>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#334155' }}>
                  <strong>{isEs ? 'Pauta:' : 'Directions:'}</strong> {isEs ? fm.posologyEs : fm.posologyEn}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'genotypes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '14px 16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#1e40af', fontSize: '0.88rem', marginBottom: '6px' }}>
                <ShieldAlert size={16} />
                <span>
                  {isEs
                    ? 'Transparencia Científica: Genes de TrichoTest™ NO presentes en el PDF de 24Genetics Skin & Hair'
                    : 'Scientific Transparency: TrichoTest™ Genes ABSENT from 24Genetics Skin & Hair PDF'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '6px', fontSize: '0.76rem', color: '#1e3a8a' }}>
                {evaluation.pgxGapDisclosure.map((g) => (
                  <div key={g.gene}>
                    <strong>{g.gene}</strong> ({g.snp}): {isEs ? g.roleEs : g.roleEn}
                  </div>
                ))}
              </div>
            </div>

            <DataTable
              columns={genotypeColumns}
              data={evaluation.presentTraits}
              keyField="key"
              globalSearch={true}
              searchPlaceholder={isEs ? 'Buscar rasgo o gen (ej. APOE, CAT, AR, TMPRSS6)...' : 'Search trait or gene...'}
              initialRowsPerPage={50}
            />
          </div>
        )}
          </>
        )}

        {/* B2C -> B2B Bridge CTA */}
        <section
          style={{
            marginBottom: '16px',
            background: 'linear-gradient(135deg, #0f172a 0%, #0f3a4a 100%)',
            color: '#f8fafc',
            borderRadius: '14px',
            padding: '18px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ maxWidth: '640px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5eead4', marginBottom: '4px' }}>
              {isEs ? 'PUENTE CLÍNICO ATLAS B2C → B2B' : 'ATLAS B2C → B2B CLINICAL BRIDGE'}
            </div>
            <div style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '4px' }}>
              {isEs
                ? '¿Quieres activar este protocolo genético en una Clínica Certificada Atlas?'
                : 'Ready to activate this genetic protocol at an Atlas Certified Clinic?'}
            </div>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
              {isEs
                ? 'Transfiere tu Sample ID directamente a un médico o clínica estética certificada para prescripción magistral y seguimiento.'
                : 'Pass your Sample ID directly to a certified medical or aesthetic clinic for compounded prescription and follow-up.'}
            </div>
          </div>

          <a
            href={`/discover?step=clinics&goal=skin_hair&sample=${encodeURIComponent(
              evaluation?.patient?.sampleId || ''
            )}&lang=${lang}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              padding: '0 18px',
              borderRadius: '10px',
              background: '#14b8a6',
              color: '#042f2e',
              fontWeight: 700,
              fontSize: '0.88rem',
              textDecoration: 'none',
            }}
          >
            {isEs
              ? 'Activar este protocolo en una Clínica Certificada Atlas'
              : 'Activate this protocol at an Atlas Certified Clinic'}
          </a>
        </section>

        <footer style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.74rem', color: '#64748b', padding: '8px 4px' }}>
          <Info size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            {isAesthetic
              ? (isEs
                ? 'Modo Clínica Estética activo: ningún fármaco de prescripción médica es incluido ni recomendado. Basado estrictamente en los genotipos presentes en 24Genetics Skin & Hair.'
                : 'Aesthetic Clinic Mode active: zero prescription drugs included or recommended. Strictly grounded in 24Genetics Skin & Hair PDF genotypes.')
              : (isEs
                ? 'Modo Médico activo: las fórmulas magistrales Rx requieren firma de médico colegiado y comprobación analítica/clínica.'
                : 'Medical Mode active: Rx compounded formulas require licensed physician sign-off and clinical/lab confirmation.')}
          </span>
        </footer>
      </main>
    </div>
  );
}
