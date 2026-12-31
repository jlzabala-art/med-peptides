'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  FileText,
  FlaskConical,
  Syringe,
  Layers,
  ExternalLink,
  Award,
  Plus,
  ChevronDown,
  ChevronUp,
} from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import DataTable from '@/components/ui/DataTable';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import CopyableId from '@/components/ui/CopyableId';
import PageHeroCard from '@/components/ui/PageHeroCard';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import CatalogPricingBridgeBar from '@/components/shared/CatalogPricingBridgeBar';
import PricingScheduleShell from '@/components/pricing/shared/PricingScheduleShell';
import PricingHeroActions from '@/components/pricing/shared/PricingHeroActions';
import PublicWholesalePricingBanner from '@/components/pricing/shared/PublicWholesalePricingBanner';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import { usePricing } from '@/hooks/usePricing';
import { trackEvent } from '@/hooks/useAnalytics';
import { FX_RATES_FROM_EUR, CURRENCY_SYMBOLS } from '@/constants/fxRates';
import { resolvePeptideScientificProfile, resolvePeptideRegulatoryTag } from '@/lib/pdf/peptideScientificResolver';
import { formatAtlasPenSku, computePerMlRatio } from '@/lib/pdf/pensDossierPdf';
import { localizePenField } from '@/lib/pdf/peptideClinicalSpanishTranslator';
import '../colway/ColwayPriceList.css';

const ClinicalCompendiumModal = dynamic(
  () => import('@/components/pricing/ClinicalCompendiumModal'),
  { ssr: false }
);
const PublicInstitutionalInquiryDrawer = dynamic(
  () => import('@/components/shared/PublicInstitutionalInquiryDrawer'),
  { ssr: false }
);

const USD_FX_MULTIPLIER = { USD: 1, EUR: 0.92, AED: 3.6725 };

const SPECIALTY_FILTERS = [
  { id: 'all', labelEs: 'Todas las especialidades', labelEn: 'All Specialties' },
  { id: 'metabolic', labelEs: 'Metabólico / GLP-1', labelEn: 'Metabolic / GLP-1' },
  { id: 'repair', labelEs: 'Reparación Tisular', labelEn: 'Tissue Repair' },
  { id: 'gh', labelEs: 'Eje GH / Somatotropo', labelEn: 'Growth Hormone' },
  { id: 'longevity', labelEs: 'Longevidad / Biorreg.', labelEn: 'Longevity / Bioreg.' },
  { id: 'neuro', labelEs: 'Neuro / Sueño', labelEn: 'Cognitive / Sleep' },
  { id: 'aesthetic', labelEs: 'Estética y Piel', labelEn: 'Aesthetic & Skin' },
  { id: 'sexual', labelEs: 'Salud Sexual', labelEn: 'Sexual Wellness' },
  { id: 'bhrt', labelEs: 'Hormonal BHRT', labelEn: 'Hormonal BHRT' },
];

function resolveSpecialtyKey(rawCat = '', volumeKey = '', name = '') {
  if (volumeKey === 'pellets') return 'bhrt';
  const s = `${rawCat} ${name}`.toLowerCase();
  if (/weight|metabolic|glp|incretin|tirzepatide|semaglutide|retatrutide|survodutide|aod|adipotide|aicar|5-amino|slu-pp/.test(s)) return 'metabolic';
  if (/repair|recovery|healing|bpc|tb-500|tb500|ara-290|ll-37|kpv|larazotide|wolverine|glow|skin & tissue/.test(s)) return 'repair';
  if (/growth|somatotrop|cjc|ipamorelin|sermorelin|tesamorelin|igf|mgf|ghrp|hexarelin|follistatin|mk-677/.test(s)) return 'gh';
  if (/cognitive|sleep|neuro|dsip|selank|semax|dihexa|p21|pe-22|oxytocin/.test(s)) return 'neuro';
  if (/aesthetic|skin|cosmetic|ghk|snap-8|melanotan|ahkts|palamitoyl/.test(s)) return 'aesthetic';
  if (/sexual|libido|gonadal|pt-141|kisspeptin|hcg|hmg|gonadorelin|triptorelin/.test(s)) return 'sexual';
  return 'longevity';
}

function formatAmount(val, currencySymbol) {
  const num = Number(val || 0);
  if (!Number.isFinite(num) || num <= 0) return null;
  return `${currencySymbol} ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function CompendiumMobileCard({ row, isEs, expandableRender, onInquire }) {
  const [expanded, setExpanded] = useState(false);
  const safeHref = row?.volumeHref || '/pricing/compendium';

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <CopyableId value={row.refCode} displayValue={row.refCode} />
            <StatusBadge status={row.volumeKey === 'peptides' ? 'converted' : row.volumeKey === 'pens' ? 'active' : 'published'} customLabel={row.volumeTag} />
          </div>
          <Link
            href={safeHref}
            style={{ color: '#003666', fontWeight: 750, fontSize: '0.90rem', textDecoration: 'none', lineHeight: 1.25 }}
          >
            {row.name}
          </Link>
        </div>

        {expandableRender && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              width: '32px',
              height: '32px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            aria-expanded={expanded}
            aria-label={isEs ? 'Ver detalle clínico' : 'Toggle clinical details'}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        )}
      </div>

      <div style={{ fontSize: '0.74rem', color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        <strong style={{ color: '#0f172a' }}>{row.specLabel}</strong>
        <span>·</span>
        <span>{row.clinicalSummary}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
        <div>
          <span style={{ fontSize: '0.66rem', color: '#64748b', display: 'block', fontWeight: 600 }}>
            {row.priceSubLabel}
          </span>
          <strong style={{ fontSize: '0.92rem', color: '#003666' }}>{row.priceDisplay}</strong>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <Link
            href={safeHref}
            className="gcp-btn-secondary"
            style={{ height: '32px', padding: '0 9px', fontSize: '0.72rem', fontWeight: 650, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <span>{isEs ? 'Tarifa' : 'Schedule'}</span>
            <ExternalLink size={11} />
          </Link>
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => onInquire(row)}
            style={{ height: '32px', padding: '0 10px', fontSize: '0.72rem', fontWeight: 700 }}
          >
            {isEs ? 'Consultar' : 'Inquire'}
          </button>
        </div>
      </div>

      {expanded && expandableRender && (
        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
          {expandableRender(row)}
        </div>
      )}
    </div>
  );
}

export default function CompendiumHubClient({
  initialPeptides = [],
  initialPens = [],
  initialPellets = [],
  initialLang = 'es',
  initialCurrency = 'EUR',
  initialVolume = 'all',
  initialRecipient = '',
  initialPricing = true,
}) {
  const workspace = usePublicWorkspace?.() || null;
  const isWorkspaceHydrated = Boolean(workspace?.hydrated);
  const [localLang, setLocalLang] = useState(initialLang === 'es' ? 'es' : 'en');
  const lang = ((isWorkspaceHydrated ? workspace?.lang : null) || localLang || initialLang || 'es') === 'es' ? 'es' : 'en';
  const isEs = lang === 'es';

  const rawCur = String((isWorkspaceHydrated ? workspace?.currency : null) || initialCurrency || 'EUR').toUpperCase();
  const currency = ['EUR', 'USD', 'AED'].includes(rawCur) ? rawCur : 'EUR';
  const currencySymbol = CURRENCY_SYMBOLS[currency] || '€';

  const { isAdmin, isGuest, pricingRole } = usePricing({ currency });

  const [activeVolume, setActiveVolume] = useState(
    ['peptides', 'pens', 'pellets'].includes(initialVolume) ? initialVolume : 'all'
  );
  const [recipientName, setRecipientName] = useState(String(initialRecipient || '').trim().slice(0, 80));
  const [includePricingParam, setIncludePricingParam] = useState(Boolean(initialPricing));
  const [activeSpecialty, setActiveSpecialty] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeMode, setScopeMode] = useState('filtered');
  const [isCompendiumModalOpen, setIsCompendiumModalOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [inquiryItem, setInquiryItem] = useState(null);
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);
  const [copiedPdfUrl, setCopiedPdfUrl] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);

  // Hydrate optional specialty/pdf URL flags cleanly post-mount so SSR HTML matches 100%
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const urlSpec = sp.get('specialty');
    if (urlSpec && SPECIALTY_FILTERS.some((f) => f.id === urlSpec)) {
      setActiveSpecialty(urlSpec);
    }
    const urlTo = sp.get('to');
    if (urlTo !== null) {
      setRecipientName(String(urlTo).trim().slice(0, 80));
    }
    const urlPricing = sp.get('pricing');
    if (urlPricing !== null) {
      const pLower = urlPricing.toLowerCase();
      setIncludePricingParam(pLower !== '0' && pLower !== 'false');
    }
    if (sp.get('pdf') === '1') {
      setIsCompendiumModalOpen(true);
    }
  }, []);

  // Sync active filters, language, and currency to browser URL once workspace context is hydrated
  useEffect(() => {
    if (typeof window === 'undefined' || !isWorkspaceHydrated) return;
    const params = new URLSearchParams(window.location.search);
    params.set('lang', lang);
    params.set('currency', currency);
    if (recipientName) params.set('to', recipientName);
    else params.delete('to');
    if (!includePricingParam) params.set('pricing', '0');
    else if (params.has('pricing')) params.set('pricing', '1');
    if (activeVolume !== 'all') params.set('volume', activeVolume);
    else params.delete('volume');
    if (activeSpecialty !== 'all') params.set('specialty', activeSpecialty);
    else params.delete('specialty');
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      safeReplaceState(nextUrl);
    }
  }, [isWorkspaceHydrated, lang, currency, activeVolume, activeSpecialty, recipientName, includePricingParam]);

  const handleLangChange = useCallback(
    (next) => {
      const norm = next === 'es' ? 'es' : 'en';
      setLocalLang(norm);
      workspace?.setLang?.(norm);
    },
    [workspace]
  );

  const handleCurrencyChange = useCallback(
    (next) => {
      workspace?.setCurrency?.(next);
    },
    [workspace]
  );

  const directPdfPath = useMemo(() => {
    const params = new URLSearchParams({
      lang,
      currency,
      pricing: includePricingParam ? '1' : '0',
    });
    if (activeVolume && activeVolume !== 'all') {
      params.set('volumes', activeVolume);
    }
    if (recipientName) {
      params.set('to', recipientName);
    }
    return `/pricing/compendium/pdf?${params.toString()}`;
  }, [lang, currency, activeVolume, recipientName, includePricingParam]);

  const usdToTarget = USD_FX_MULTIPLIER[currency] || 1;
  const eurToTarget = FX_RATES_FROM_EUR[currency] || 1;

  // Build unified cross-volume dataset (Vol. I + Vol. II + Vol. III)
  const unifiedRows = useMemo(() => {
    const out = [];

    // Vol. I Peptides 10R
    initialPeptides.forEach((p, idx) => {
      const refCode = `ATL-V1-${String(idx + 1).padStart(3, '0')}`;
      const sci = resolvePeptideScientificProfile(p, { isEs });
      const regTag = resolvePeptideRegulatoryTag(p, { isEs });
      const unitConv = Number(p.unitPrice || 0) * usdToTarget;
      const packConv = Number(p.pack10Price || Number(p.unitPrice || 0) * 10 * 0.85) * usdToTarget;
      const unitStr = formatAmount(unitConv, currencySymbol) || '—';
      const packStr = formatAmount(packConv, currencySymbol);

      out.push({
        id: `v1-${p.id || idx}`,
        volumeKey: 'peptides',
        specialtyKey: resolveSpecialtyKey(p.categoryMeta?.labelEn || p.therapeuticClass || p.category, 'peptides', p.productName || p.name),
        volumeTag: isEs ? 'Vol. I · Vial 10R' : 'Vol. I · 10R Vial',
        volumeHref: `/pricing/peptides?lang=${lang}&currency=${currency}`,
        refCode,
        name: p.productName || p.name || 'Peptide',
        specLabel: p.dosage || '10R Vial',
        clinicalSummary: sci.targetSystem,
        detailText: `${sci.casNumber ? `CAS ${sci.casNumber} · ` : ''}${sci.molecularWeight ? `MW ${sci.molecularWeight} Da · ` : ''}${sci.molecularFormula || ''}`,
        mechanism: sci.mechanism,
        halfLifeOrDuration: sci.halfLife,
        regulatoryBadge: regTag,
        priceDisplay: unitStr,
        priceSubLabel: packStr
          ? `Pack ×10: ${packStr}`
          : (isEs ? 'Vial 10R cGMP' : '10R cGMP Vial'),
        rawItem: p,
      });
    });

    // Vol. II Multi-Dose Pens (3 mL Mechanical Click-Dial · EU Hub EUR)
    let penSeq = 0;
    initialPens.forEach((p) => {
      const variants = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [{}];
      variants.forEach((variant) => {
        penSeq += 1;
        const refCode = `ATL-V2-${String(penSeq).padStart(3, '0')}`;
        const sci = resolvePeptideScientificProfile(p, { isEs });
        const isBundle = Boolean(variant.isBundle || p.isBundle || variant.presentation === 'Bundle');
        const perMl = isBundle ? '' : computePerMlRatio(variant.concentration, variant.volume || '3 mL');
        const clicksStr = isBundle
          ? (isEs ? `Pack ${variant.penCount || 2} plumas · 3 mL` : `${variant.penCount || 2}-Pen Bundle · 3 mL`)
          : `${variant.clicksRange || variant.clicksPerDose || 10} ${isEs ? 'clics (dial)' : 'dial clicks'}`;
        const freqStr = localizePenField(variant.frequency || 'Once daily, Subcutaneous', isEs);
        const timingStr = localizePenField(p.timing || '', isEs);
        const baseEur = Number(
          variant.wholesalePriceEur ??
            variant.wholesalePrice ??
            variant.wholesellerPrice ??
            p.wholesalePrice ??
            p.price ??
            0
        );
        const penPriceConv = baseEur * eurToTarget;
        const penPriceStr = formatAmount(penPriceConv, currencySymbol) || (isEs ? 'Consultar' : 'On request');
        const dosesCount = Math.max(1, Math.floor((variant.totalUnits || 300) / (variant.clicksPerDose || 10)));
        const perDoseStr = !isBundle && penPriceConv > 0 ? formatAmount(penPriceConv / dosesCount, currencySymbol) : null;

        out.push({
          id: `v2-${p.id || penSeq}-${String(variant.id || penSeq)}`,
          volumeKey: 'pens',
          specialtyKey: resolveSpecialtyKey(p.category, 'pens', p.name),
          volumeTag: isBundle
            ? (isEs ? 'Vol. II · Bundle Plumas' : 'Vol. II · Pen Bundle')
            : (isEs ? 'Vol. II · Pluma 3 mL' : 'Vol. II · 3 mL Pen'),
          volumeHref: `/pricing/pens?lang=${lang}&currency=${currency}`,
          refCode,
          name: p.name || 'Peptide Pen',
          specLabel: isBundle
            ? (variant.specText || variant.concentration || `${variant.penCount || 2} × 3 mL`)
            : `${variant.concentration || '-'} / ${variant.volume || '3 mL'} (${perMl})`,
          clinicalSummary: sci.targetSystem,
          detailText: `${formatAtlasPenSku(variant.sku || p.sku, penSeq)} · ${sci.casNumber ? `CAS ${sci.casNumber} · ` : ''}${clicksStr}`,
          mechanism: `${sci.mechanism} ${timingStr ? `(${timingStr})` : ''}`.trim(),
          halfLifeOrDuration: sci.halfLife,
          regulatoryBadge: isBundle ? `${variant.penCount || 2}×3 mL · 2–8°C` : '3 mL · 2–8°C',
          priceDisplay: penPriceStr,
          priceSubLabel: isBundle
            ? (isEs ? `${variant.penCount || 2} plumas × 3 mL (Pack completo)` : `${variant.penCount || 2} pens × 3 mL bundle`)
            : perDoseStr
              ? `~${perDoseStr}/${isEs ? 'dosis' : 'dose'} · ${clicksStr}`
              : `${clicksStr} · ${freqStr}`,
          rawItem: p,
        });
      });
    });

    // Vol. III EU GMP Hormone Pellets & Trocars
    initialPellets.forEach((p, idx) => {
      const refCode = p.atlasRefCode || `ATL-V3-${String(idx + 1).padStart(3, '0')}`;
      const baseEur = Number(p.pricing?.wholesalePriceEur ?? p.pricing?.price_eur ?? p.costPriceEur ?? 0);
      const packEur = Number(p.pricing?.pack10PriceEur ?? baseEur * 10 * 0.9);
      const unitConv = baseEur * eurToTarget;
      const packConv = packEur * eurToTarget;
      const unitStr = formatAmount(unitConv, currencySymbol) || '—';
      const packStr = formatAmount(packConv, currencySymbol);

      out.push({
        id: `v3-${p.id || idx}`,
        volumeKey: 'pellets',
        specialtyKey: 'bhrt',
        volumeTag: isEs ? 'Vol. III · Pellet EU GMP' : 'Vol. III · EU GMP Pellet',
        volumeHref: `/pricing/pellets?lang=${lang}&currency=${currency}`,
        refCode,
        name: p.name || p.canonicalName || 'Hormone Pellet',
        specLabel: `${p.strength || ''} · ${isEs ? 'Trócar' : 'Trocar'} ${p.trocarSize || '3.2 mm'}`.replace(/^\s*·\s*/, ''),
        clinicalSummary: p.resolvedRole || p.role || (isEs ? 'Terapia Hormonal Subcutánea' : 'Subcutaneous Hormone Therapy'),
        detailText: `${isEs ? 'Ventana sérica' : 'Target Serum'}: ${p.targetSerum || '-'} · ${isEs ? 'Duración' : 'Duration'}: ${p.duration || '3.5 - 6 m'}`,
        mechanism: `${p.targetSerum ? `${isEs ? 'Ventana sérica objetivo' : 'Target serum window'}: ${p.targetSerum}. ` : ''}${isEs ? 'Liberación continua de orden cero sin primer paso hepático.' : 'Zero-order subcutaneous dissolution bypassing hepatic first-pass.'}`,
        halfLifeOrDuration: p.duration || '3.5 - 6 m',
        regulatoryBadge: p.qualityStandard || 'EU GMP · SAL 10^-6',
        priceDisplay: unitStr,
        priceSubLabel: packStr
          ? `Pack ×10 (-10%): ${packStr}`
          : (p.qualityStandard || 'EU GMP'),
        rawItem: p,
      });
    });

    return out;
  }, [initialPeptides, initialPens, initialPellets, isEs, lang, currency, currencySymbol, usdToTarget, eurToTarget]);

  const filteredRows = useMemo(() => {
    let list = unifiedRows;
    if (activeVolume !== 'all') {
      list = list.filter((r) => r.volumeKey === activeVolume);
    }
    if (activeSpecialty !== 'all') {
      list = list.filter((r) => r.specialtyKey === activeSpecialty);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      list = list.filter((r) => {
        const corpus = `${r.refCode} ${r.name} ${r.specLabel} ${r.clinicalSummary} ${r.detailText} ${r.regulatoryBadge} ${r.volumeTag}`.toLowerCase();
        return tokens.every((t) => corpus.includes(t));
      });
    }
    return list;
  }, [unifiedRows, activeVolume, activeSpecialty, searchQuery]);

  const specialtyCounts = useMemo(() => {
    const counts = { all: unifiedRows.length };
    unifiedRows.forEach((r) => {
      if (activeVolume !== 'all' && r.volumeKey !== activeVolume) return;
      counts[r.specialtyKey] = (counts[r.specialtyKey] || 0) + 1;
    });
    if (activeVolume !== 'all') {
      counts.all = unifiedRows.filter((r) => r.volumeKey === activeVolume).length;
    }
    return counts;
  }, [unifiedRows, activeVolume]);

  const copyShareUrl = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/pricing/compendium?lang=${lang}&currency=${currency}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPageUrl(true);
      toast.success(isEs ? 'Enlace del Compendio copiado ✓' : 'Compendium URL copied ✓');
      setTimeout(() => setCopiedPageUrl(false), 2400);
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Copy failed');
    }
  }, [lang, currency, isEs]);

  const copyDirectPdfUrl = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${directPdfPath}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPdfUrl(true);
      toast.success(isEs ? 'Enlace directo al PDF 3-en-1 copiado ✓' : 'Direct 3-in-1 PDF link copied ✓');
      setTimeout(() => setCopiedPdfUrl(false), 2400);
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Copy failed');
    }
  }, [directPdfPath, isEs]);

  const copyWhatsAppMessage = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const portalUrl = `${window.location.origin}/pricing/compendium?lang=${lang}&currency=${currency}`;
    const pdfUrl = `${window.location.origin}${directPdfPath}`;
    const volNamesEs = { peptides: 'Vol. I Péptidos 10R', pens: 'Vol. II Plumas 3 mL', pellets: 'Vol. III Pellets Hormonales EU GMP' };
    const volNamesEn = { peptides: 'Vol. I 10R Peptides', pens: 'Vol. II 3 mL Pens', pellets: 'Vol. III EU GMP Hormone Pellets' };
    const isSingleVol = activeVolume && activeVolume !== 'all';
    const scopeLabel = isSingleVol
      ? (isEs ? volNamesEs[activeVolume] : volNamesEn[activeVolume])
      : (isEs ? 'Compendio Clínico 3-en-1 de Atlas Health (Péptidos Clínicos 10R, Plumas Multidosis 3 mL y Pellets Hormonales EU GMP)' : 'Atlas Health 3-in-1 Clinical Compendium (10R Lyophilized Peptides, 3 mL Multi-Dose Pens, and EU GMP Hormone Pellets)');
    const msg = isEs
      ? `Hola,\n\nAquí tienes ${isSingleVol ? `el formulario ${scopeLabel} de Atlas Health` : `el ${scopeLabel}`} con fichas técnicas, posología y tarifas Ex-Works en ${currency}:\n\nPortal interactivo:\n${portalUrl}\n\nDescarga directa del PDF:\n${pdfUrl}\n\nQuedo a tu disposición para cualquier ajuste o pedido.`
      : `Hello,\n\nSharing ${isSingleVol ? `the Atlas Health ${scopeLabel} formulary` : `the unified ${scopeLabel}`} with EXW fees in ${currency}:\n\nInteractive Portal:\n${portalUrl}\n\nDirect PDF Download:\n${pdfUrl}\n\nLet me know if you need batch CoAs or any adjustment.`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedPitch(true);
      toast.success(isEs ? 'Mensaje WhatsApp copiado ✓' : 'WhatsApp message copied ✓');
      setTimeout(() => setCopiedPitch(false), 2400);
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Copy failed');
    }
  }, [lang, currency, directPdfPath, isEs, activeVolume]);

  useRegisterAtlasContext(
    {
      contextType: 'compendium_hub',
      storageKey: 'pricing-compendium',
      lang,
      contextAnchor: {
        type: 'compendium',
        lang,
        name: isEs
          ? `Compendio Clínico 3-en-1 (${unifiedRows.length} Formulaciones)`
          : `3-in-1 Clinical Compendium (${unifiedRows.length} Formulations)`,
        sectionTitle: isEs
          ? 'Péptidos 10R · Plumas 3 mL · Pellets EU GMP'
          : '10R Peptides · 3 mL Pens · EU GMP Pellets',
        currency,
      },
      bottomBar: {
        summaryTitle: isEs ? 'Compendio Clínico 3-en-1' : '3-in-1 Clinical Compendium',
        summarySubtitle: `${unifiedRows.length} ${isEs ? 'formulaciones' : 'formulations'}`,
        atlasAiLabel: isEs ? 'Consultar a Atlas AI' : 'Ask Atlas AI',
        primaryAction: null,
      },
    },
    [isEs, lang, currency, unifiedRows.length]
  );

  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: isEs ? 'Formulación e ID' : 'Formulation & ID',
        sortable: true,
        width: '38%',
        render: (_val, row) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <Link
                href={row?.volumeHref || '/pricing/compendium'}
                style={{ fontWeight: 750, color: '#1a73e8', fontSize: '0.86rem', textDecoration: 'none' }}
              >
                {row.name}
              </Link>
              <span style={{ fontSize: '0.65rem', fontWeight: 650, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '1px 6px', whiteSpace: 'nowrap' }}>
                {row.regulatoryBadge}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.72rem', color: '#475569' }}>
              <span style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center' }}>
                <CopyableId value={row.refCode} displayValue={row.refCode} />
              </span>
              <span style={{ color: '#0f766e', fontWeight: 700, whiteSpace: 'nowrap' }}>{row.volumeTag}</span>
              {row.detailText && <span style={{ color: '#64748b' }}>· {row.detailText}</span>}
            </div>
          </div>
        ),
      },
      {
        key: 'specLabel',
        label: isEs ? 'Presentación / Dosis' : 'Strength / Spec',
        width: '155px',
        render: (_val, row) => (
          <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#0f172a', whiteSpace: row.specLabel?.length <= 22 ? 'nowrap' : 'normal' }}>
            {row.specLabel}
          </span>
        ),
      },
      {
        key: 'clinicalSummary',
        label: isEs ? 'Diana Clínica / Cinética' : 'Clinical Target / PK',
        render: (_val, row) => (
          <div style={{ fontSize: '0.75rem', color: '#334155', lineHeight: 1.35 }}>
            <div>{row.clinicalSummary}</div>
            {row.halfLifeOrDuration && (
              <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                {isEs ? 'Cinética:' : 'PK:'} {row.halfLifeOrDuration}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'priceDisplay',
        label: isEs ? `Tarifa EXW (${currency})` : `EXW Rate (${currency})`,
        align: 'right',
        width: '160px',
        render: (_val, row) => (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#003666', fontVariantNumeric: 'tabular-nums' }}>{row.priceDisplay}</div>
            <div style={{ fontSize: '0.67rem', color: '#64748b' }}>{row.priceSubLabel}</div>
          </div>
        ),
      },
      {
        key: 'actions',
        label: '',
        align: 'right',
        width: '92px',
        render: (_val, row) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInquiryItem(row);
              setIsInquiryOpen(true);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#1a73e8',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              padding: '4px 6px',
              borderRadius: '6px',
              whiteSpace: 'nowrap',
            }}
            title={isEs ? 'Solicitar presupuesto de esta formulación' : 'Request quote for this formulation'}
          >
            <Plus size={13} />
            <span>{isEs ? 'Cotizar' : 'Quote'}</span>
          </button>
        ),
      },
    ],
    [isEs, currency]
  );

  const expandableRender = useCallback(
    (row) => (
      <div style={{ padding: '12px 14px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 320px', fontSize: '0.78rem', color: '#334155', lineHeight: 1.45 }}>
            <strong style={{ color: '#003666', display: 'block', marginBottom: '3px' }}>
              {isEs ? 'Mecanismo y Consideraciones Clínicas' : 'Mechanism & Clinical Considerations'}
            </strong>
            <span>{row.mechanism}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              href={row?.volumeHref || '/pricing/compendium'}
              className="gcp-btn-secondary"
              style={{ height: '32px', padding: '0 10px', fontSize: '0.74rem', fontWeight: 650, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <span>{isEs ? 'Abrir Catálogo Completo' : 'Open Volume Schedule'}</span>
              <ExternalLink size={12} />
            </Link>
            <button
              type="button"
              className="gcp-btn-primary"
              onClick={() => {
                setInquiryItem(row);
                setIsInquiryOpen(true);
              }}
              style={{ height: '32px', padding: '0 12px', fontSize: '0.74rem', fontWeight: 700 }}
            >
              {isEs ? 'Solicitar Presupuesto' : 'Request Quote'}
            </button>
          </div>
        </div>
      </div>
    ),
    [isEs]
  );

  const kpiDataset = scopeMode === 'all' ? unifiedRows : filteredRows;
  const volCounts = useMemo(
    () => {
      const pensCount = initialPens.reduce(
        (acc, p) => acc + (Array.isArray(p.variants) && p.variants.length > 0 ? p.variants.length : 1),
        0
      );
      return {
        all: unifiedRows.length,
        peptides: initialPeptides.length,
        pens: pensCount,
        pellets: initialPellets.length,
      };
    },
    [unifiedRows.length, initialPeptides.length, initialPens, initialPellets.length]
  );

  return (
    <PricingScheduleShell
      rootClassName="colway-price-root atlas-page-bg"
      mainClassName="atlas-page-shell"
      headerProps={{
        brandHref: '/pricing',
        loginRedirect: '/pricing/compendium',
        lang,
        onLangChange: handleLangChange,
        currency,
        onCurrencyChange: handleCurrencyChange,
        hideCurrencySelector: !isAdmin && (isGuest || !pricingRole || pricingRole === 'guest'),
        hideAiButton: false,
        hideContactButton: true,
        breadcrumb: [
          { label: isEs ? 'Tarifas B2B' : 'B2B Schedules', href: '/pricing' },
          { label: isEs ? 'Compendio 3-en-1' : '3-in-1 Compendium' },
        ],
      }}
      topBridgeSlot={
        <CatalogPricingBridgeBar
          activeMode="pricing"
          slug="compendium"
          lang={lang}
        />
      }
      railProps={{
        title: isEs ? 'Compendio 3-en-1' : '3-in-1 Compendium',
        status: 'published',
        statusLabel: '3 Volúmenes',
        entityId: 'ATL-COMP-2026',
        storageKey: 'atlas_rail_compendium_hub',
        navTitle: isEs ? 'Volúmenes Incluidos' : 'Included Volumes',
        navItems: [
          { id: 'all', label: isEs ? 'Los 3 Dossiers' : 'All 3 Volumes', icon: Layers, badge: volCounts.all },
          { id: 'peptides', label: isEs ? 'Vol. I · Péptidos 10R' : 'Vol. I · 10R Peptides', icon: FlaskConical, badge: volCounts.peptides },
          { id: 'pens', label: isEs ? 'Vol. II · Plumas 3 mL' : 'Vol. II · 3 mL Pens', icon: Syringe, badge: volCounts.pens },
          { id: 'pellets', label: isEs ? 'Vol. III · Pellets EU GMP' : 'Vol. III · Hormone Pellets', icon: Award, badge: volCounts.pellets },
        ],
        activeNavId: activeVolume,
        onSelectNav: (id) => setActiveVolume(id),
        extraRailContent: (
          <div style={{ padding: '0.5rem 0.875rem', borderTop: '1px solid var(--gcp-sb-divider, #e8eaed)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div className="gcp-sb-section-title gcp-sb-section-title--static" style={{ padding: '0.15rem 0', marginBottom: '2px' }}>
              {isEs ? 'Especialidad Clínica' : 'Clinical Specialty'}
            </div>
            {SPECIALTY_FILTERS.filter((sp) => sp.id === 'all' || (specialtyCounts[sp.id] || 0) > 0).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setActiveSpecialty(sp.id)}
                className={`gcp-sb-item ${activeSpecialty === sp.id ? 'is-active' : ''}`}
                style={{ minHeight: '28px', padding: '4px 8px', fontSize: '0.75rem' }}
              >
                <span className="gcp-sb-item-label">{isEs ? sp.labelEs : sp.labelEn}</span>
                {specialtyCounts[sp.id] > 0 && (
                  <span className="gcp-sb-count">{specialtyCounts[sp.id]}</span>
                )}
              </button>
            ))}
          </div>
        ),
        links: [
          { label: isEs ? 'Vol. I · Péptidos 10R ↗' : 'Vol. I · 10R Peptides ↗', href: `/pricing/peptides?lang=${lang}&currency=${currency}` },
          { label: isEs ? 'Vol. II · Plumas 3 mL ↗' : 'Vol. II · 3 mL Pens ↗', href: `/pricing/pens?lang=${lang}&currency=${currency}` },
          { label: isEs ? 'Vol. III · Pellets EU GMP ↗' : 'Vol. III · Pellets EU GMP ↗', href: `/pricing/pellets?lang=${lang}&currency=${currency}` },
        ],
        mobileTriggerLabel: isEs ? 'Volúmenes y Especialidades' : 'Volumes & Specialties',
      }}
      footerProps={{ lang }}
      recipientName={recipientName}
      personalizedPdfUrl={directPdfPath}
      floatingSlots={
        <>
          {isCompendiumModalOpen && (
            <ClinicalCompendiumModal
              isOpen={isCompendiumModalOpen}
              onClose={() => setIsCompendiumModalOpen(false)}
              initialPeptides={initialPeptides}
              initialPens={initialPens}
              initialPellets={initialPellets}
              initialVolume={activeVolume}
              initialRecipient={recipientName}
              initialIncludePricing={includePricingParam}
              currency={currency}
              lang={lang}
            />
          )}
          {isInquiryOpen && (
            <PublicInstitutionalInquiryDrawer
              isOpen={isInquiryOpen}
              onClose={() => {
                setIsInquiryOpen(false);
                setInquiryItem(null);
              }}
              contextType="compendium_3in1_schedule"
              brandType="atlas_compendium"
              lang={lang}
              initialEntity={
                inquiryItem
                  ? {
                      name: `${inquiryItem.name} (${inquiryItem.specLabel})`,
                      currency,
                      selectedItemsSummary: `${inquiryItem.refCode} · ${inquiryItem.name} · ${inquiryItem.priceDisplay}`,
                    }
                  : {
                      name: isEs
                        ? `Compendio Clínico 3-en-1 (${unifiedRows.length} Formulaciones)`
                        : `3-in-1 Clinical Compendium (${unifiedRows.length} Formulations)`,
                      currency,
                    }
              }
            />
          )}
        </>
      }
    >
      <PageHeroCard
        brandRight={isEs ? 'COMPENDIO 3-EN-1' : '3-IN-1 COMPENDIUM'}
        badges={[
          isEs ? 'Vol. I Péptidos 10R' : 'Vol. I 10R Peptides',
          isEs ? 'Vol. II Plumas 3 mL' : 'Vol. II 3 mL Pens',
          isEs ? 'Vol. III Pellets EU GMP' : 'Vol. III EU GMP Pellets',
        ]}
        metaItems={[{ label: 'REF:', value: 'ATL-COMP-2026', mono: true }]}
        title={
          isEs
            ? 'Compendio Clínico Maestro · Péptidos, Plumas 3 mL y Pellets Hormonales'
            : 'Master Clinical Compendium · Peptides, 3 mL Pens & Hormone Pellets'
        }
        subtitle={
          isEs
            ? `Acceso único unificado a los 3 catálogos oficiales (${unifiedRows.length} formulaciones) con fichas técnicas, posología y descarga directa en PDF en ${currency}.`
            : `Single unified portal for all 3 clinical formularies (${unifiedRows.length} formulations) with molecular dossiers, dosing schedules, and direct PDF export in ${currency}.`
        }
        actions={
          <PricingHeroActions
            isEs={isEs}
            pdfLabel={
              activeVolume === 'peptides'
                ? 'PDF Vol. I'
                : activeVolume === 'pens'
                  ? 'PDF Vol. II'
                  : activeVolume === 'pellets'
                    ? 'PDF Vol. III'
                    : (isEs ? 'Compendio PDF' : '3-in-1 PDF')
            }
            onOpenPdf={() => setIsCompendiumModalOpen(true)}
            onCopyLink={copyShareUrl}
            copiedLink={copiedPageUrl}
            directPdfHref={directPdfPath}
            onCopyDirectPdf={copyDirectPdfUrl}
            copiedDirectPdf={copiedPdfUrl}
            onCopyWhatsApp={copyWhatsAppMessage}
            copiedWhatsApp={copiedPitch}
            primaryLabel={isEs ? 'Solicitar Presupuesto' : 'Request Quote'}
            onPrimaryClick={() => {
              setInquiryItem(null);
              setIsInquiryOpen(true);
            }}
          />
        }
      />

      <PublicWholesalePricingBanner
        isGuest={!isAdmin && (isGuest || !pricingRole || pricingRole === 'guest')}
        loginRedirect="/pricing/compendium"
        lang={lang}
      />

      {/* Global Search Bar FIRST with integrated active filter chips (Strict Rule #7) */}
      <div style={{ marginBottom: '12px' }}>
        <GlobalSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          namespace="atlas-compendium"
          searchScope="local"
          size="lg"
          resultCount={filteredRows.length}
          totalCount={unifiedRows.length}
          placeholder={
            isEs
              ? 'Buscar entre los 3 dossiers (BPC-157, Tirzepatide, Estradiol, CAS, ATL-V2...)'
              : 'Search across all 3 formularies (BPC-157, Tirzepatide, Estradiol, CAS, ATL-V2...)'
          }
          lang={lang}
          filters={[
            ...(activeVolume !== 'all'
              ? [{
                  key: 'volume',
                  label: isEs ? 'Volumen' : 'Volume',
                  value: activeVolume === 'peptides' ? 'Vol. I · 10R' : activeVolume === 'pens' ? 'Vol. II · 3 mL' : 'Vol. III · Pellets',
                  onRemove: () => setActiveVolume('all'),
                }]
              : []),
            ...(activeSpecialty !== 'all'
              ? [{
                  key: 'specialty',
                  label: isEs ? 'Especialidad' : 'Specialty',
                  value: (() => {
                    const spObj = SPECIALTY_FILTERS.find((s) => s.id === activeSpecialty);
                    return isEs ? (spObj?.labelEs || activeSpecialty) : (spObj?.labelEn || activeSpecialty);
                  })(),
                  onRemove: () => setActiveSpecialty('all'),
                }]
              : []),
          ]}
        />
      </div>

      {/* 4 KPIs with Scope Switcher (Strict Rule #22) */}
      <div className="gcp-kpis-summary-block atlas-card" style={{ padding: '10px 14px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingBottom: '8px', marginBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 750, color: '#003666' }}>
            {isEs ? 'Resumen del Compendio Maestro' : 'Master Compendium Summary'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="gcp-segmented-switch">
              <button
                type="button"
                className={`gcp-segmented-btn ${scopeMode === 'filtered' ? 'active' : ''}`}
                onClick={() => setScopeMode('filtered')}
              >
                {isEs ? `Filtro Activo (${filteredRows.length})` : `Active (${filteredRows.length})`}
              </button>
              <button
                type="button"
                className={`gcp-segmented-btn ${scopeMode === 'all' ? 'active' : ''}`}
                onClick={() => setScopeMode('all')}
              >
                {isEs ? `Global (${unifiedRows.length})` : `All (${unifiedRows.length})`}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px' }}>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Total Formulaciones' : 'Total Formulations'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>{kpiDataset.length}</div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px' }}>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Vol. I · Péptidos 10R' : 'Vol. I · 10R Peptides'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#003666' }}>{volCounts.peptides}</div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px' }}>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Vol. II · Plumas 3 mL' : 'Vol. II · 3 mL Pens'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0d9488' }}>{volCounts.pens}</div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px' }}>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Vol. III · Pellets EU GMP' : 'Vol. III · Hormone Pellets'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#003666' }}>{volCounts.pellets}</div>
          </div>
        </div>
      </div>

      {/* Unified Cross-Volume DataTable (Rule #3) */}
      <div style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', overflowX: 'clip' }}>
        {filteredRows.length > 0 ? (
          <DataTable
            data={filteredRows}
            columns={columns}
            keyField="id"
            pageSize={50}
            initialRowsPerPage={50}
            showPagination={true}
            sortable={true}
            lang={lang}
            mobileView="cards"
            expandableRender={expandableRender}
            mobileCardComponent={CompendiumMobileCard}
            mobileCardProps={{
              isEs,
              expandableRender,
              onInquire: (row) => {
                setInquiryItem(row);
                setIsInquiryOpen(true);
              },
            }}
          />
        ) : (
          <div style={{ padding: '2.5rem 1.5rem' }}>
            <EmptyState
              icon={FileText}
              title={isEs ? 'No se encontraron formulaciones' : 'No formulations found'}
              subtitle={isEs ? 'Prueba a limpiar el filtro de búsqueda o seleccionar los 3 volúmenes.' : 'Try clearing your search filter or showing all 3 volumes.'}
              action={{
                label: isEs ? 'Mostrar los 3 Volúmenes' : 'Show All 3 Volumes',
                onClick: () => {
                  setActiveVolume('all');
                  setActiveSpecialty('all');
                  setSearchQuery('');
                },
              }}
            />
          </div>
        )}
      </div>

      {/* Ex-Works (EXW) & Destination Shipping Summary (Single contextual block below schedule) */}
      <div
        className="atlas-card"
        style={{
          marginTop: '14px',
          padding: '12px 16px',
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          fontSize: '0.77rem',
          color: '#334155',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <strong style={{ color: '#003666', fontSize: '0.80rem' }}>
            {isEs
              ? 'Condiciones Comerciales Ex-Works (EXW) y Tarifas de Envío según Destino'
              : 'Commercial Incoterms (Ex-Works / EXW) & Destination Shipping Schedule'}
          </strong>
          <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#0f766e', background: '#f0fdfa', border: '1px solid #99f6e4', padding: '2px 8px', borderRadius: '999px' }}>
            Incoterms® 2020: EXW · 2–8 °C Cold-Chain / EU GMP
          </span>
        </div>
        <p style={{ margin: 0, lineHeight: 1.45, color: '#475569' }}>
          {isEs
            ? 'Todas las tarifas unitarias y Pack ×10 indicadas corresponden a precios Ex-Works (EXW · Origen hub farmacéutico), excluyendo transporte y despacho aduanero. Costes orientativos de envío courier exprés (<= 2 kg):'
            : 'All displayed unit and Pack ×10 prices are Ex-Works (EXW · Pharmaceutical Dispatch Hub), excluding cold-chain freight and destination customs duties. Indicative express courier rates (<= 2 kg):'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '7px 10px' }}>
            <strong style={{ color: '#003666', display: 'block', fontSize: '0.74rem' }}>
              {isEs ? 'Unión Europea (2–4 días · Cold-Pack)' : 'European Union (2–4 days · Cold-Pack)'}
            </strong>
            <span style={{ color: '#0f172a', fontWeight: 700 }}>
              {formatAmount(60 * eurToTarget, currencySymbol) || '€ 60.00'}
            </span>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '7px 10px' }}>
            <strong style={{ color: '#003666', display: 'block', fontSize: '0.74rem' }}>
              {isEs ? 'Estados Unidos (USA Express 1–3 días)' : 'United States (USA Express 1–3 days)'}
            </strong>
            <span style={{ color: '#0f172a', fontWeight: 700 }}>
              {formatAmount(25 * usdToTarget, currencySymbol) || '$ 25.00'}
            </span>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '7px 10px' }}>
            <strong style={{ color: '#003666', display: 'block', fontSize: '0.74rem' }}>
              {isEs ? 'Emiratos / GCC (UAE Express 1–3 días)' : 'UAE / GCC (Express Cold-Chain 1–3 days)'}
            </strong>
            <span style={{ color: '#0f172a', fontWeight: 700 }}>
              {formatAmount(80 * usdToTarget, currencySymbol) || '$ 80.00'}
            </span>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '7px 10px' }}>
            <strong style={{ color: '#003666', display: 'block', fontSize: '0.74rem' }}>
              {isEs ? 'Resto del mundo / > 2 kg o Hielo Seco' : 'Rest of World / > 2 kg or Dry-Ice'}
            </strong>
            <span style={{ color: '#475569', fontWeight: 650 }}>
              {isEs ? 'Según destino y proforma' : 'Quoted upon destination & volume'}
            </span>
          </div>
        </div>
      </div>
    </PricingScheduleShell>
  );
}
