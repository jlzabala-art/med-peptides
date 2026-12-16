'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/common/BrandLogo';
import GenomicsExplainerVideoCard from '@/components/genomics/GenomicsExplainerVideoCard';
import { resolveAssistantKeyForPanel, getGenomicsAssistantByKey } from '@/data/genomics/twentyFourGenomicsAssistants';
import { useRouter } from 'next/navigation';
import {
  Dna,
  FileText,
  Download,
  Share2,
  Check,
  Copy,
  ShoppingCart,
  ShieldCheck,
  Box,
  Layers,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Filter,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  FlaskConical,
  Activity,
  Award,
  Lock
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { useAuth } from '@/context/AuthContext';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import PricingScheduleShell from '@/components/pricing/shared/PricingScheduleShell';
import CatalogPricingBridgeBar from '@/components/shared/CatalogPricingBridgeBar';
import { usePricingViewMode } from '@/hooks/pricing/usePricingViewMode';
import { usePricing } from '@/hooks/usePricing';
import { buildSchedulePdfBlob } from '@/lib/pdf/schedulePdfBuilder';
import DataTable from '@/components/ui/DataTable';
import PricingScheduleMobileCard from '@/components/pricing/shared/PricingScheduleMobileCard';
import CatalogMasterDetailPanel from '@/components/pricing/shared/CatalogMasterDetailPanel';
import PriceScheduleRowActions from '@/components/pricing/shared/PriceScheduleRowActions';
import PriceScheduleExpandedActions from '@/components/pricing/shared/PriceScheduleExpandedActions';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import MetricCard from '@/components/ui/MetricCard';
import PublicWholesalePricingBanner from '@/components/pricing/shared/PublicWholesalePricingBanner';
import CopyableId from '@/components/ui/CopyableId';
import Breadcrumb from '@/components/ui/Breadcrumb';
import PageHeroCard from '@/components/ui/PageHeroCard';
import EmptyState from '@/components/ui/EmptyState';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import GcpUserBadge from '@/components/shared/GcpUserBadge';
import '../colway/ColwayPriceList.css';

const PATIENT_CONFIDENTIALITY_COPY = {
  es: 'Tu muestra de ADN se analiza exclusivamente en laboratorios europeos bajo el estricto cumplimiento del Reglamento General de Protección de Datos (RGPD). Desde que llega al laboratorio, tu muestra se identifica únicamente mediante un código anónimo —nunca con tu nombre— y toda tu información genética viaja y se almacena cifrada. Tus datos genéticos son solo tuyos: nunca se venden ni se comparten con terceros, aseguradoras ni empresas externas sin tu consentimiento expreso.',
  en: 'Your DNA sample is analyzed exclusively in European laboratories under strict EU General Data Protection Regulation (GDPR) compliance. From the moment it arrives at the lab, your sample is tracked solely by an anonymous code—never your name—and all genetic data is encrypted end-to-end. Your genetic data belongs exclusively to you: it is never sold or shared with third parties, insurers, or external companies without your explicit consent.',
};

export default function GenomicsPriceListClient({
  initialProducts = [],
  initialCurrency = 'EUR',
  initialLang = 'en',
}) {
  const { viewMode, handleViewModeChange } = usePricingViewMode();
  const { resolve: resolveProduct } = usePricing();
  const router = useRouter();
  const { user } = useAuth();
  const { is, effectiveRole } = useRoleAccess();

  // Role Access Hierarchy
  const isAdmin = is('admin') || is('medical_director');
  const isDistributor = is('distributor');
  const isWholesaler = is('wholesaler') || is('wholeseller') || isAdmin;
  const isClinicOrDoctor = is('doctor') || is('clinic') || is('fagron_clinic') || is('medical_director') || isWholesaler || isDistributor;
  const isGuest = !user || effectiveRole === 'guest';
  const canViewCost = Boolean(isAdmin);

  const workspace = usePublicWorkspace?.() || null;
  const [localCurrency, setLocalCurrency] = useState(initialCurrency); // EUR, USD, AED
  const [localLang, setLocalLang] = useState(initialLang);
  const currency = workspace?.currency || localCurrency;
  const lang = workspace?.lang || localLang;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [scopeMode] = useState('filtered');
  const [copied, setCopied] = useState(false);
  const [showCostBasis, setShowCostBasis] = useState(true);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isRailExpanded, setIsRailExpanded] = useState(true);
  const [selectedAssistantKey, setSelectedAssistantKey] = useState('skin-and-hair');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get('q');
    const cat = sp.get('category') || sp.get('cat');
    if (q) setSearchQuery(q);
    if (cat) setSelectedCategory(cat);
  }, []);

  // Quick Order Drawer State
  const [isOrderDrawerOpen, setIsOrderDrawerOpen] = useState(false);
  const [cartItems, setCartItems] = useState({}); // { [productId]: { quantity1x, quantity10x, product } }
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderForm, setOrderForm] = useState({
    name: '',
    clinicName: '',
    email: '',
    phone: '',
    country: 'Spain',
    notes: ''
  });

  // FX Rates (Base EUR)
  const fxRate = useMemo(() => {
    if (currency === 'USD') return 1.08;
    if (currency === 'AED') return 3.98;
    return 1;
  }, [currency]);

  const currencySymbol = useMemo(() => {
    if (currency === 'USD') return '$';
    if (currency === 'AED') return 'AED ';
    return '€';
  }, [currency]);

  const formatPrice = useCallback((eurAmount) => {
    if (eurAmount == null || isNaN(eurAmount)) return '—';
    const converted = eurAmount * fxRate;
    return `${currencySymbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }, [currencySymbol, fxRate]);

  // Categories extraction
  const categories = useMemo(() => {
    const cats = new Set(initialProducts.map(p => p.category).filter(Boolean));
    return ['all', ...Array.from(cats)];
  }, [initialProducts]);

  // Filter products
  const filteredProducts = useMemo(() => {
    return initialProducts.filter(p => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.subtitle || '').toLowerCase().includes(q) ||
        (p.keyGenes || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);

      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [initialProducts, searchQuery, selectedCategory]);

  // Add to order request
  const handleAddToCart = (product, packType) => {
    setCartItems(prev => {
      const current = prev[product.id] || { quantity1x: 0, quantity10x: 0, product };
      const updated = {
        ...current,
        [packType === '10x' ? 'quantity10x' : 'quantity1x']: current[packType === '10x' ? 'quantity10x' : 'quantity1x'] + 1
      };
      return { ...prev, [product.id]: updated };
    });
    toast.success(`Added ${product.name} (${packType === '10x' ? 'Pack ×10' : '1 Kit'}) to proforma request ✓`);
  };

  const totalCartCount = useMemo(() => {
    return Object.values(cartItems).reduce((sum, item) => sum + item.quantity1x + (item.quantity10x * 10), 0);
  }, [cartItems]);

  const totalCartValueEur = useMemo(() => {
    return Object.values(cartItems).reduce((sum, item) => {
      const p = item.product;
      const unit = isWholesaler ? p.wholesalePriceEur : (isClinicOrDoctor ? p.clinicPriceEur : p.retailPriceEur);
      const pack10 = isWholesaler ? (p.wholesalePriceEur * 10 * 0.85) : (p.clinicPriceEur * 10 * 0.90);
      const v1x = (item.quantity1x || 0) * (unit || 0);
      const v10x = (item.quantity10x || 0) * pack10;
      return sum + v1x + v10x;
    }, 0);
  }, [cartItems, isWholesaler, isClinicOrDoctor]);

  const handleShareSchedule = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success('24Genetics Official Price Schedule link copied ✓');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!orderForm.name || !orderForm.email || !orderForm.phone) {
      toast.error('Please enter name, email and phone number');
      return;
    }
    if (Object.keys(cartItems).length === 0) {
      toast.error('Your order request is empty.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const itemsPayload = Object.values(cartItems).map(item => ({
        id: item.product.id,
        name: item.product.name,
        quantity1x: item.quantity1x,
        quantity10x: item.quantity10x,
        totalKits: item.quantity1x + (item.quantity10x * 10),
        unitPriceEur: isWholesaler ? item.product.wholesalePriceEur : item.product.clinicPriceEur
      }));

      const res = await fetch('/api/orders/create-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: orderForm,
          items: itemsPayload,
          source: 'public_24genetics_price_schedule',
          totalAmountEur: totalCartValueEur,
          currency: 'EUR'
        })
      });

      if (!res.ok) throw new Error('Order submission failed');

      toast.success('Proforma request submitted successfully! Confirmation sent to your email.');
      setCartItems({});
      setIsOrderDrawerOpen(false);
    } catch (err) {
      toast.error('Unable to send order. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Columns definition with strict login-dependent visibility
  const columns = useMemo(() => {
    const cols = [
      {
        key: 'sku',
        label: 'SKU / Code',
        width: '12%',
        sortable: true,
        render: (val, row) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
            <CopyableId value={val || row.id} />
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 650,
              color: '#0369a1',
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              padding: '1px 6px',
              borderRadius: '4px'
            }}>
              {row.category}
            </span>
          </div>
        )
      },
      {
        key: 'name',
        label: 'Genomic Test / Clinical Panel',
        width: (canViewCost && showCostBasis) ? '30%' : '36%',
        sortable: true,
        render: (_, row) => {
          const q = (searchQuery || '').trim().toLowerCase();
          const matchedInDescription = Boolean(
            q &&
            !String(row.name || '').toLowerCase().includes(q) &&
            String(row.subtitle || '').toLowerCase().includes(q)
          );
          return (
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 650, fontSize: '0.88rem', color: '#202124', lineHeight: 1.3 }}>
                  {row.name}
                </span>
                {matchedInDescription && (
                  <span style={{
                    fontSize: '0.66rem',
                    fontWeight: 600,
                    color: '#1a73e8',
                    background: '#e8f0fe',
                    padding: '1px 6px',
                    borderRadius: '4px',
                  }}>
                    Match in description
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  color: '#5f6368',
                  background: '#f8f9fa',
                  border: '1px solid #dadce0',
                  padding: '1px 6px',
                  borderRadius: '4px'
                }}>
                  {row.sampleType}
                </span>
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  color: '#0f766e',
                  background: '#f0fdfa',
                  border: '1px solid #99f6e4',
                  padding: '1px 6px',
                  borderRadius: '4px'
                }}>
                  {row.snpsCount}
                </span>
                <span style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                  TAT: {row.turnaroundTime}
                </span>
              </div>
            </div>
          );
        }
      }
    ];

    // Optional Landed Cost basis (Admin only)
    if (canViewCost && showCostBasis) {
      cols.push({
        key: 'costPriceEur',
        label: 'Lab Cost (Madrid)',
        width: '12%',
        sortable: true,
        render: (val, row) => (
          <div style={{ fontFamily: 'monospace' }}>
            <span style={{
              fontSize: '0.82rem',
              fontWeight: 650,
              color: '#475569',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              {formatPrice(val ?? row.costPriceEur)}
            </span>
            <div style={{ fontSize: '0.62rem', color: '#94a3b8', marginTop: '2px' }}>
              Pack 10: {formatPrice(row.costPack10Eur)}
            </div>
          </div>
        )
      });
    }

    // Wholeseller B2B Tier (15% + 15%: Visible ONLY to authenticated Wholesalers & Admin)
    if (!isGuest && (isWholesaler || isAdmin)) {
      cols.push({
        key: 'wholesalePriceEur',
        label: 'Wholeseller',
        width: (canViewCost && showCostBasis) ? '15%' : '18%',
        sortable: true,
        render: (val, row) => {
          const resolved = resolveProduct(row);
          const wsPrice = resolved.wholeseller ?? val ?? row.wholesalePriceEur ?? (row.costPriceEur ? Number((row.costPriceEur * 1.3225).toFixed(2)) : null);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 750, color: '#0f766e', fontSize: '0.90rem' }}>
                {formatPrice(wsPrice)}
              </span>
              {row.costPack10Eur && wsPrice && (
                <span style={{
                  fontSize: '0.65rem',
                  fontWeight: 650,
                  color: '#065f46',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  width: 'fit-content'
                }}>
                  Pack ×10: {formatPrice(wsPrice * 0.85)} / kit
                </span>
              )}
            </div>
          );
        }
      });
    }

    // Distributor Price (+15%): Always visible to Admin & Distributors
    if (isAdmin || isDistributor) {
      cols.push({
        key: 'distributorPriceEur',
        label: isAdmin ? 'Distributor (+15%)' : 'Distributor Price',
        width: '14%',
        sortable: true,
        render: (val, row) => {
          const resolved = resolveProduct(row);
          const distPrice = resolved.distributor ?? val ?? row.distributorPriceEur ?? (row.costPriceEur ? Number((row.costPriceEur * 1.15).toFixed(2)) : null);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 750, color: '#1d4ed8', fontSize: '0.90rem' }}>
                {formatPrice(distPrice)}
              </span>
              <span style={{ fontSize: '0.62rem', color: '#64748b' }}>
                {isAdmin ? 'Cost + 15%' : 'Authorized Tier'}
              </span>
            </div>
          );
        }
      });
    }

    // Clinic / Practitioner Price (Only rendered for authenticated Clinics, Wholesalers & Admins — Rule #66)
    if (isClinicOrDoctor) {
      cols.push({
        key: 'clinicPriceEur',
        label: 'Clinic / Doctor',
        width: (canViewCost && showCostBasis) ? '16%' : '18%',
        sortable: true,
        render: (val, row) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 750, color: '#1d4ed8', fontSize: '0.92rem' }}>
              {formatPrice(val ?? row.clinicPriceEur)}
            </span>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 650,
              color: '#1e40af',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              padding: '1px 5px',
              borderRadius: '4px',
              width: 'fit-content'
            }}>
              Professional Rate
            </span>
          </div>
        ),
      });
    }

    // Retail MSRP (Authenticated only) or Locked Sign-in Pill for guests
    if (!isGuest) {
      cols.push({
        key: 'retailPriceEur',
        label: 'Retail MSRP',
        width: '16%',
        sortable: true,
        render: (val, row) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 750, color: '#0f172a', fontSize: '0.92rem' }}>
              {formatPrice(val ?? row.retailPriceEur)}
            </span>
            <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
              Recommended Patient Price
            </span>
          </div>
        )
      });
    } else {
      cols.push({
        key: 'lockedPricing',
        label: 'Pricing',
        width: '18%',
        align: 'right',
        sortable: false,
        render: () => (
          <a
            href="/login?redirect=/pricing/24genetics"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '999px',
              background: '#f8fafc',
              border: '1px solid #dadce0',
              color: '#3c4043',
              fontSize: '0.73rem',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <Lock size={12} color="#1a73e8" />
            <span>Sign in for pricing</span>
          </a>
        )
      });
    }

    cols.push({
      key: 'actions',
      label: 'Actions',
      width: '120px',
      align: 'right',
      render: (_val, row) => {
        const displayUnit = isGuest
          ? 0
          : isClinicOrDoctor || isWholesaler
            ? Number(row.clinicPriceEur ?? row.retailPriceEur ?? 0)
            : Number(row.retailPriceEur ?? 0);
        return (
          <PriceScheduleRowActions
            item={row}
            currency={currency}
            unitPrice={displayUnit}
            formattedPrice={displayUnit ? formatPrice(displayUnit) : ''}
            categoryLabel="24Genetics Genomics"
            onAddToQuote={(r) => handleAddToCart(r, '1x')}
          />
        );
      },
    });

    return cols;
  }, [formatPrice, isGuest, isClinicOrDoctor, isWholesaler, canViewCost, showCostBasis, searchQuery]);

  // Master-Detail Expandable View (Rule #4 — Google Cloud UX)
  const renderExpandedRow = useCallback((row) => (
    <CatalogMasterDetailPanel
      description={row.subtitle}
      descriptionLabel="Clinical Panel Description & Scope"
      sections={[
        {
          key: 'genes',
          icon: <Dna size={15} style={{ color: '#1a73e8' }} />,
          title: 'Target Genes & Analytical SNPs',
          content: (
            <p style={{ fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5, margin: 0, fontFamily: 'monospace', background: '#f8f9fa', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              {row.keyGenes}
            </p>
          )
        },
        {
          key: 'synergy',
          icon: <FlaskConical size={15} style={{ color: '#0d9488' }} />,
          title: 'Compounding Studio & Protocol Synergy',
          content: (
            <>
              <p style={{ fontSize: '0.80rem', color: '#3c4043', lineHeight: 1.45, margin: '0 0 8px 0' }}>
                {row.compoundingSynergy}
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link
                  href="/compounding"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: '#1a73e8',
                    background: '#e8f0fe',
                    border: '1px solid #d2e3fc',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    textDecoration: 'none'
                  }}
                >
                  <span>Open Compounding Studio</span>
                  <ExternalLink size={11} />
                </Link>
                {(() => {
                  const aKey = resolveAssistantKeyForPanel(row);
                  if (!aKey) return null;
                  const aInfo = getGenomicsAssistantByKey(aKey);
                  return (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAssistantKey(aKey);
                        document.getElementById('genomics-ai-assistants')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#0f766e',
                        background: '#f0fdfa',
                        border: '1px solid #99f6e4',
                        padding: '4px 9px',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      <Sparkles size={11} />
                      <span>Watch {aInfo.assistantName} AI Video</span>
                    </button>
                  );
                })()}
                {row.id === 'nutrigenetics' && (
                  <>
                    <Link
                      href="/patient/dna-report"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#0f766e',
                        background: '#f0fdfa',
                        border: '1px solid #99f6e4',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        textDecoration: 'none'
                      }}
                    >
                      <span>{lang === 'es' ? 'Ver Portal DNA Interactivo' : 'Open Interactive DNA Portal'}</span>
                      <ExternalLink size={11} />
                    </Link>
                    <Link
                      href="/dna-ai"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#6d28d9',
                        background: '#f5f3ff',
                        border: '1px solid #ddd6fe',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        textDecoration: 'none'
                      }}
                    >
                      <span>{lang === 'es' ? 'Probar Escáner IA Alimentos' : 'Try AI Food Scanner'}</span>
                      <ExternalLink size={11} />
                    </Link>
                  </>
                )}
                {row.id === 'skin' && (
                  <>
                    <Link
                      href="/skin-hair-report?sample=356556&mode=aesthetic_clinic"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#9d174d',
                        background: '#fdf2f8',
                        border: '1px solid #fbcfe8',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        textDecoration: 'none'
                      }}
                    >
                      <span>{lang === 'es' ? 'Estudio DermaHair (Mujer · Estética)' : 'DermaHair Studio (Female · Aesthetic)'}</span>
                      <ExternalLink size={11} />
                    </Link>
                    <Link
                      href="/skin-hair-report?sample=356548&mode=aesthetic_clinic"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#9d174d',
                        background: '#fdf2f8',
                        border: '1px solid #fbcfe8',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        textDecoration: 'none'
                      }}
                    >
                      <span>{lang === 'es' ? 'Estudio DermaHair (Hombre · Estética)' : 'DermaHair Studio (Male · Aesthetic)'}</span>
                      <ExternalLink size={11} />
                    </Link>
                    <Link
                      href="/pricing/colway?category=hair"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#0f766e',
                        background: '#f0fdfa',
                        border: '1px solid #99f6e4',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        textDecoration: 'none'
                      }}
                    >
                      <span>Pair with Colway Trichology Protocol</span>
                      <ExternalLink size={11} />
                    </Link>
                  </>
                )}
              </div>
            </>
          )
        },
        {
          key: 'specs',
          icon: <Award size={15} style={{ color: '#d97706' }} />,
          title: 'CE-IVD Lab Specifications',
          content: (
            <div style={{ fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.55 }}>
              <div>• Laboratory: 24Genetics S.L. (Madrid, Spain · EU CE-IVD)</div>
              <div>• Technology: Illumina Global Screening Array (GSA)</div>
              <div>• Sample Collection: Non-invasive Buccal Swab / Saliva</div>
              <div>• Direct Kit Order: Ready for institutional procurement</div>
            </div>
          )
        }
      ]}
      actions={
        <PriceScheduleExpandedActions
          item={row}
          currency={currency}
          unitPrice={
            isGuest
              ? 0
              : isClinicOrDoctor || isWholesaler
                ? Number(row.clinicPriceEur ?? row.retailPriceEur ?? 0)
                : Number(row.retailPriceEur ?? 0)
          }
          formattedPrice={
            isGuest
              ? ''
              : formatPrice(
                  isClinicOrDoctor || isWholesaler
                    ? (row.clinicPriceEur ?? row.retailPriceEur ?? 0)
                    : (row.retailPriceEur ?? 0)
                )
          }
          categoryLabel="24Genetics Genomics"
          onAddToQuote={(r) => handleAddToCart(r, '1x')}
        />
      }
    />
  ), [handleAddToCart, currency, formatPrice, isClinicOrDoctor, isWholesaler]);

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'pricing-24genetics',
        name: '24Genetics Clinical DNA Panels',
        subtitle: 'CE-IVD Genomics · Illumina GSA',
        sectionTitle: '24Genetics Clinical DNA Panels',
        currency,
        skuCount: initialProducts.length,
      },
      bottomBar: {
        summaryTitle: '24Genetics Clinical DNA Panels',
        summarySubtitle: `${currency} · CE-IVD Genomics`,
        atlasAiLabel: 'Ask Atlas AI',
        primaryAction: {
          label: 'Clinical Protocols',
          onClick: () => {
            if (typeof window !== 'undefined') window.location.href = '/proto';
          },
        },
      },
    },
    [currency, initialProducts.length]
  );

  const genomicsNavItems = useMemo(
    () =>
      categories.map((cat) => ({
        id: cat,
        label: cat === 'all' ? `All Panels (${initialProducts.length})` : cat,
        icon: Dna,
      })),
    [categories, initialProducts.length]
  );

  return (
    <PricingScheduleShell
      rootClassName="colway-price-root atlas-page-bg"
      mainClassName="atlas-page-shell"
      headerProps={{
        brandHref: '/',
        loginRedirect: '/pricing/24genetics',
        currency,
        onCurrencyChange: (nextCurr) => {
          setLocalCurrency(nextCurr);
          workspace?.setCurrency?.(nextCurr);
        },
        hideCurrencySelector: isGuest,
        lang,
        onLangChange: (nextLang) => {
          setLocalLang(nextLang);
          workspace?.setLang?.(nextLang);
        },
        hideAiButton: false,
        hideContactButton: true,
        hideAccountManager: true,
        mobileTitle: '24Genetics DNA',
        mobileSubtitle: lang === 'es' ? `${initialProducts.length} Paneles Clínicos` : `${initialProducts.length} Clinical Panels`,
        breadcrumb: [
          { label: 'B2B Schedules', href: '/pricing' },
          { label: '24Genetics Clinical Panels' },
        ],
      }}
      topBridgeSlot={
        <CatalogPricingBridgeBar
          activeMode={viewMode === 'cards' ? 'catalog' : 'pricing'}
          slug="24genomics"
          lang={lang}
          onViewModeChange={handleViewModeChange}
        />
      }
      railProps={{
        title: '24Genetics DNA',
        status: 'published',
        statusLabel: 'CE-IVD',
        entityId: 'DOC-24G-B2B-2026',
        storageKey: 'atlas_rail_24genetics',
        onRailModeChange: (mode) => setIsRailExpanded(mode === 'expanded'),
        navTitle: 'Panel Categories',
        navItems: genomicsNavItems,
        activeNavId: selectedCategory,
        onSelectNav: (id) => setSelectedCategory(id),
        propertiesTitle: 'Schedule Context',
        properties: [
          { label: 'Currency', value: currency },
          { label: 'Tier', value: isGuest ? 'Retail (Public)' : (isWholesaler ? 'Wholesaler B2B' : 'Clinic / Doctor') },
          { label: 'Panels', value: `${filteredProducts.length} / ${initialProducts.length}` },
          { label: 'Doc Ref', value: 'DOC-24G-B2B-2026', copyable: true },
        ],
        primaryAction: {
          label: `Request Quote${totalCartCount > 0 ? ` (${totalCartCount})` : ''}`,
          icon: ShoppingCart,
          onClick: () => setIsOrderDrawerOpen(true),
        },
        secondaryActions: [
          {
            label: 'Preview PDF',
            icon: Download,
            onClick: () => setIsPdfPreviewOpen(true),
          },
          {
            label: copied ? 'Copied' : 'Share Link',
            icon: Share2,
            onClick: handleShareSchedule,
          },
        ],
        mobileTriggerLabel: 'Panel Categories & Info',
      }}
      floatingSlots={
        <>
          <DocumentPreviewModal
            isOpen={isPdfPreviewOpen}
            onClose={() => setIsPdfPreviewOpen(false)}
            getPdfBlob={() => {
              const head = isAdmin
                ? ['SKU', 'Genomic Panel', `Cost (${currency})`, `Wholeseller (${currency})`, `Distributor (${currency})`]
                : ['SKU', 'Genomic Panel', `Wholeseller (${currency})`];
              const body = filteredProducts.map((r) => {
                const ws = r.wholesalePriceEur ?? (r.costPriceEur ? Number((r.costPriceEur * 1.3225).toFixed(2)) : null);
                const dist = r.distributorPriceEur ?? (r.costPriceEur ? Number((r.costPriceEur * 1.15).toFixed(2)) : null);
                return isAdmin
                  ? [r.sku || r.id, r.name, formatPrice(r.costPriceEur), formatPrice(ws), formatPrice(dist)]
                  : [r.sku || r.id, r.name, formatPrice(ws)];
              });
              return buildSchedulePdfBlob({
                title: 'ATLAS HEALTH — 24GENETICS CLINICAL PANELS',
                subtitle: `CE-IVD Genomics Price Schedule · ${currency}`,
                metaLine: `Panels: ${filteredProducts.length}  |  Currency: ${currency}`,
                documentRef: 'DOC-24GEN-2026-V1',
                currency,
                tierLabel: isAdmin ? 'Admin Master Schedule' : isGuest ? 'Public Wholeseller Schedule' : 'Authenticated Partner Schedule',
                isGuest,
                accountLabel: user?.email || user?.displayName || null,
                head,
                body,
              });
            }}
            downloadName={`24Genetics_Price_Schedule_${currency}.pdf`}
            title="24Genetics Clinical Panels — Official PDF"
            subtitle={`${filteredProducts.length} panels · ${currency}`}
          />
        </>
      }
    >
        <PageHeroCard
          brandLeft="ATLAS HEALTH"
          brandRight="24GENETICS GENOMICS"
          badges={['CE-IVD EUROPEAN LAB', 'SALIVA DNA PANELS']}
          title="24Genetics Clinical DNA Panels & AI Connect"
          subtitle="Official wholesale schedule for saliva-based DNA test kits. Direct integration with our Nutrigenomic Compounding Laboratory to formulate patient-specific therapies based on individual genetic predispositions."
          metaItems={[
            { label: 'DOCUMENT REF:', value: 'DOC-24G-B2B-2026', mono: true },
            { label: 'CURRENCY:', value: currency, mono: true },
          ]}
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {canViewCost && (
                <button
                  type="button"
                  onClick={() => setShowCostBasis(prev => !prev)}
                  className="gcp-btn-secondary"
                  style={{
                    height: '36px',
                    padding: '0 12px',
                    fontSize: '0.78rem',
                    fontWeight: 650,
                  }}
                >
                  {showCostBasis ? 'Hide Lab Cost Basis' : 'View Lab Cost Basis (Admin)'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsPdfPreviewOpen(true)}
                className="gcp-btn-secondary"
                style={{ height: '36px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Download size={13} />
                <span>Preview PDF</span>
              </button>
              <button
                type="button"
                onClick={handleShareSchedule}
                className="gcp-btn-secondary"
                style={{ height: '36px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                {copied ? <Check size={13} /> : <Share2 size={13} />}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOrderDrawerOpen(true)}
                className="gcp-btn-primary"
                style={{ height: '36px', padding: '0 13px', fontSize: '0.78rem', fontWeight: 750, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <ShoppingCart size={13} />
                <span>Request Quote{totalCartCount > 0 ? ` (${totalCartCount})` : ''}</span>
              </button>
            </div>
          }
        />

        {/* ── Role Banner (Informed Login UX) ── */}
        {isGuest ? (
          <PublicWholesalePricingBanner
            isGuest={true}
            loginRedirect="/pricing/24genetics"
            lang={lang}
          />
        ) : (
          <div style={{
            marginBottom: '0.75rem',
            padding: '8px 12px',
            borderRadius: '8px',
            background: isClinicOrDoctor ? '#f0fdfa' : '#f8fafc',
            border: `1px solid ${isClinicOrDoctor ? '#ccfbf1' : '#e2e8f0'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={15} className={isClinicOrDoctor ? 'text-teal-600' : 'text-slate-600'} />
              <span style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 600 }}>
                {isClinicOrDoctor && !isWholesaler ? (
                  <>
                    Authenticated as <strong>Clinical Practitioner</strong>. Professional Clinic Price Schedule is unlocked.
                  </>
                ) : (
                  <>
                    Authenticated as <strong>Wholesaler / Distributor</strong>. Volume B2B Wholesale Pricing is unlocked.
                  </>
                )}
              </span>
            </div>

            <span style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              padding: '2px 8px',
              borderRadius: '4px',
              background: '#e0f2fe',
              color: '#0369a1'
            }}>
              Active Tier: {isWholesaler ? 'Wholesaler B2B' : 'Clinic / Doctor'}
            </span>
          </div>
        )}

        {/* ── Global Search & Filters FIRST (Golden Rule #7) ── */}
        <div style={{ marginBottom: '0.75rem' }}>
          <GlobalSearchBar
            namespace="genomics"
            searchScope="local"
            value={searchQuery}
            onChange={setSearchQuery}
            size="lg"
            resultCount={filteredProducts.length}
            filters={
              <div
                className={isRailExpanded ? 'atlas-hide-desktop-when-rail-expanded' : undefined}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
              >
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  const label = cat === 'all' ? `All Panels (${initialProducts.length})` : cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '0.72rem',
                        fontWeight: 650,
                        border: '1px solid',
                        cursor: 'pointer',
                        background: active ? '#0f172a' : '#ffffff',
                        color: active ? '#ffffff' : '#475569',
                        borderColor: active ? '#0f172a' : '#cbd5e1'
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            }
          />
        </div>

        {/* ── 4 Micro-KPIs (Golden Rule #22 · Keeps Table Above the Fold) ── */}
        <div className="atlas-micro-kpi-grid" style={{ marginBottom: '0.9rem' }}>
          <MetricCard
            compact
            title="Total Genomic Panels"
            value={String(scopeMode === 'filtered' ? filteredProducts.length : initialProducts.length)}
            subtitle="Saliva Swab CE-IVD Kits"
            icon={Dna}
            color="#0d9488"
          />
          <MetricCard
            compact
            title="Genomic Coverage"
            value="+700,000"
            subtitle="Illumina GSA SNPs Analyzed"
            icon={Activity}
            color="#0284c7"
          />
          <MetricCard
            compact
            title="Volume Pack Tier"
            value="-15% Off"
            subtitle="Pack ×10 Box Orders"
            icon={Layers}
            color="#059669"
          />
          <MetricCard
            compact
            title="Turnaround Time"
            value="3-4 Wks"
            subtitle="Certified EU Laboratory (Madrid)"
            icon={Award}
            color="#475569"
          />
        </div>

        {/* ── DataTable with Expandable Master-Detail (Golden Rule #3 & #4) ── */}
        <div style={{
          background: '#ffffff',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          {filteredProducts.length === 0 ? (
            <div style={{ padding: '3rem 1.5rem' }}>
              <EmptyState
                icon={Dna}
                title="No genomic panels found"
                subtitle="Try adjusting your keyword search or category filter to discover available tests."
                action={{
                  label: 'Clear Filters',
                  onClick: () => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }
                }}
              />
            </div>
          ) : (
            <DataTable
              data={filteredProducts}
              columns={columns}
              keyField="id"
              pageSize={20}
              showPagination={true}
              sortable={true}
              forceCardsView={viewMode === 'cards'}
              mobileCardComponent={PricingScheduleMobileCard}
              mobileCardProps={{
                isEs: lang === 'es',
                getTitle: (r) => r.name,
                getBrand: (r) => r.category || 'DNA Panel',
                getSku: (r) => r.sku || r.id,
                getMeta: (r) => r.turnaround || r.sampleType || 'Saliva Swab CE-IVD',
                getPrice: (r) => {
                  const unitEur = isWholesaler ? r.wholesalePriceEur : (isClinicOrDoctor ? r.clinicPriceEur : r.retailPriceEur);
                  return formatPrice(unitEur);
                },
                getQuoteCount: (r) => (cartItems?.[r.id]?.quantity1x || 0) + ((cartItems?.[r.id]?.quantity10x || 0) * 10),
                onAddQuote: (r) => handleAddToCart(r, '1x'),
              }}
              expandableRender={renderExpandedRow}
            />
          )}
        </div>

        {/* ── Atlas Intelligence Value-Add Showcase (Nutrition 2.0 + Skin & Hair) ── */}
        <section
          aria-label="Atlas Value-Add Intelligence"
          style={{
            marginTop: '1.5rem',
            background: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {lang === 'es' ? 'VALOR AÑADIDO EXCLUSIVO DE ATLAS HEALTH' : 'EXCLUSIVE ATLAS HEALTH INTELLIGENCE LAYER'}
              </span>
              <h2 style={{ margin: '2px 0 4px 0', fontSize: '1.08rem', fontWeight: 700, color: '#202124' }}>
                {lang === 'es'
                  ? 'Qué genera Atlas automáticamente a partir de los PDFs de 24Genetics'
                  : 'What Atlas Automatically Generates on Top of 24Genetics Reports'}
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#5f6368', lineHeight: 1.5 }}>
                {lang === 'es'
                  ? 'Transformamos el informe técnico de laboratorio en guías sencillas para el cliente (Edición Cliente con QR) y dosieres accionables para clínicas estéticas y médicos.'
                  : 'We convert raw 24Genetics lab PDFs into plain-language Client Editions (with QR & weekly routines) plus actionable protocols for aesthetic clinics and physicians.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {/* Card 1: Nutrigenetics Value-Add */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderTop: '3px solid #0d9488', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                  {lang === 'es' ? '1. Nutrigenetics (24G-NUTRIGENETICS)' : '1. Nutrigenetics (24G-NUTRIGENETICS)'}
                </span>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0f766e', background: '#f0fdfa', border: '1px solid #99f6e4', padding: '2px 8px', borderRadius: '99px' }}>
                  ES · EN · AR (RTL)
                </span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.79rem', color: '#334155', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>{lang === 'es' ? 'Portal Interactivo + Escáner IA de alimentos, etiquetas y platos (/dna-ai).' : 'Interactive DNA Portal + Multimodal AI Food & Label Scanner (/dna-ai).'}</li>
                <li>{lang === 'es' ? 'Plan de 7 días + Semáforo de 17 familias de alimentos + Riesgo de efecto rebote.' : '7-Day Meal Plan + 17-Family Food Traffic Light + Weight Rebound Score.'}</li>
                <li>{lang === 'es' ? 'Protocolo crononutricional de 3 cápsulas (Mañana / Tarde / Noche) y alternativa OTC.' : '3-Capsule Chrononutrition Protocol (AM / Midday / PM) + OTC equivalent.'}</li>
                <li>{lang === 'es' ? 'Doble PDF con QR: Guía Simple de Cliente (11 pp., con hoja de nevera) y Dossier Nutricionista.' : 'Dual PDF with QR: Simple Patient Guide (11 pgs + Fridge Sheet) & Nutritionist Dossier.'}</li>
              </ul>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', paddingTop: '6px' }}>
                <Link href="/patient/dna-report" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#0f766e', background: '#ffffff', border: '1px solid #99f6e4', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'Portal DNA' : 'DNA Portal'}
                </Link>
                <Link href="/dna-ai" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#6d28d9', background: '#ffffff', border: '1px solid #ddd6fe', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'Escáner IA' : 'AI Scanner'}
                </Link>
                <a href={`/api/reports/24genomics-patient-pdf?lang=${lang === 'es' ? 'es' : 'en'}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#1a73e8', background: '#ffffff', border: '1px solid #bfdbfe', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'PDF Ejemplo' : 'Sample PDF'}
                </a>
              </div>
            </div>

            {/* Card 2: Skin & Hair Value-Add */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderTop: '3px solid #9d174d', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                  {lang === 'es' ? '2. Skin & Hair · DermaHair DNA™ (24G-SKIN-HAIR)' : '2. Skin & Hair · DermaHair DNA™ (24G-SKIN-HAIR)'}
                </span>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#9d174d', background: '#fdf2f8', border: '1px solid #fbcfe8', padding: '2px 8px', borderRadius: '99px' }}>
                  {lang === 'es' ? 'Estética (0 Rx) · Médico' : 'Aesthetic (0 Rx) · Medical'}
                </span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.79rem', color: '#334155', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>{lang === 'es' ? 'Modo Clínica Estética (100% cosmético, cero fármacos) y Modo Médico (fórmulas Rx en TrichoSol™).' : 'Aesthetic Clinic Mode (100% cosmetic, zero drugs) & Medical Rx Mode (TrichoSol™).'}</li>
                <li>{lang === 'es' ? 'Diferencial Skin: antiglicación (APOE), antioxidantes (CAT), fotoenvejecimiento (FBXO40) y alertas Koebner en cabina.' : 'Skin Differentiator: anti-glycation (APOE), antioxidants (CAT), photoaging (FBXO40) & in-clinic Koebner alerts.'}</li>
                <li>{lang === 'es' ? 'Tu Plan en 30 Segundos + Top 3 Fortalezas + Rutina Semanal de Baño + Analítica previa.' : '30-Second Action Plan + Top 3 Strengths + Weekly Bathroom Routine + Baseline Labs.'}</li>
                <li>{lang === 'es' ? 'Doble PDF con QR (Edición Cliente ligera vs. Edición Profesional completa) para Mujer y Hombre.' : 'Dual PDF with QR (light Client Edition vs. full Professional Edition) for Female & Male.'}</li>
              </ul>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', paddingTop: '6px' }}>
                <Link href={`/skin-hair-report?sample=356556&mode=aesthetic_clinic&lang=${lang === 'es' ? 'es' : 'en'}`} style={{ fontSize: '0.73rem', fontWeight: 700, color: '#9d174d', background: '#ffffff', border: '1px solid #fbcfe8', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'Demo Mujer' : 'Female Demo'}
                </Link>
                <Link href={`/skin-hair-report?sample=356548&mode=aesthetic_clinic&lang=${lang === 'es' ? 'es' : 'en'}`} style={{ fontSize: '0.73rem', fontWeight: 700, color: '#9d174d', background: '#ffffff', border: '1px solid #fbcfe8', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'Demo Hombre' : 'Male Demo'}
                </Link>
                <a href={`/api/reports/24genomics-skin-hair-pdf?sample=356556&mode=aesthetic_clinic&audience=client&lang=${lang === 'es' ? 'es' : 'en'}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#1a73e8', background: '#ffffff', border: '1px solid #bfdbfe', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'PDF Cliente' : 'Client PDF'}
                </a>
                <a href={`/api/reports/24genomics-skin-hair-pdf?sample=356556&mode=aesthetic_clinic&audience=professional&lang=${lang === 'es' ? 'es' : 'en'}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#003666', background: '#ffffff', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '6px', textDecoration: 'none' }}>
                  {lang === 'es' ? 'PDF Profesional' : 'Pro PDF'}
                </a>
              </div>
            </div>
          </div>

          {/* Patient Confidentiality & GDPR Trust Statement (24Genetics Official Policy) */}
          <div
            style={{
              marginTop: '14px',
              background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 100%)',
              border: '1px solid #bbf7d0',
              borderLeft: '4px solid #16a34a',
              borderRadius: '8px',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#15803d" />
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#14532d' }}>
                  {lang === 'es'
                    ? 'Compromiso de Confidencialidad para Pacientes (24Genetics · RGPD UE)'
                    : 'Patient Data Confidentiality Statement (24Genetics · EU GDPR)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const textToCopy = lang === 'es' ? PATIENT_CONFIDENTIALITY_COPY.es : PATIENT_CONFIDENTIALITY_COPY.en;
                  navigator.clipboard?.writeText(textToCopy);
                  toast.success(lang === 'es' ? 'Frase copiada para compartir con el paciente' : 'Confidentiality message copied for patient sharing');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#15803d',
                  background: '#ffffff',
                  border: '1px solid #86efac',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  cursor: 'pointer',
                }}
              >
                <Copy size={13} />
                <span>{lang === 'es' ? 'Copiar para paciente' : 'Copy for patient'}</span>
              </button>
            </div>
            <blockquote
              style={{
                margin: 0,
                padding: '10px 12px',
                background: '#ffffff',
                border: '1px solid #dcfce7',
                borderRadius: '6px',
                fontSize: '0.82rem',
                lineHeight: 1.55,
                color: '#1e293b',
                fontStyle: 'italic',
              }}
            >
              &ldquo;{lang === 'es' ? PATIENT_CONFIDENTIALITY_COPY.es : PATIENT_CONFIDENTIALITY_COPY.en}&rdquo;
            </blockquote>
          </div>
        </section>

        {/* ── 24Genomics AI Assistants Video & Clinical Documentation ── */}
        <div id="genomics-ai-assistants" style={{ marginTop: '1.5rem' }}>
          <GenomicsExplainerVideoCard
            assistantKey="skin-and-hair"
            activeKey={selectedAssistantKey}
            onSelectKey={setSelectedAssistantKey}
            lang="en"
          />
        </div>

      {/* ── Quick Order Proforma Drawer ── */}
      {isOrderDrawerOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '520px',
            background: '#ffffff',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '-4px 0 24px rgba(0,0,0,0.15)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Request 24Genetics B2B Proforma
                </h3>
                <p style={{ margin: '3px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Institutional DNA Kits Procurement & CE-IVD Swabs
                </p>
              </div>
              <button
                onClick={() => setIsOrderDrawerOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.75rem', textTransform: 'uppercase' }}>
                  Selected Genomic Tests ({totalCartCount} Kits)
                </h4>

                {Object.keys(cartItems).length === 0 ? (
                  <div style={{
                    padding: '1.5rem',
                    textAlign: 'center',
                    background: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px dashed #cbd5e1',
                    color: '#64748b',
                    fontSize: '0.82rem'
                  }}>
                    Your order request is empty. Click "+Kit" or "+Pack ×10" in the table to add tests.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {Object.values(cartItems).map(item => {
                      const p = item.product;
                      const unit = isWholesaler ? p.wholesalePriceEur : (isClinicOrDoctor ? p.clinicPriceEur : p.retailPriceEur);
                      const pack10 = isWholesaler ? (p.wholesalePriceEur * 10 * 0.85) : (p.clinicPriceEur * 10 * 0.90);
                      const subtotal = (item.quantity1x * unit) + (item.quantity10x * pack10);
                      return (
                        <div
                          key={p.id}
                          style={{
                            padding: '10px 12px',
                            background: '#f8fafc',
                            borderRadius: '6px',
                            border: '1px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {item.quantity1x > 0 ? `${item.quantity1x}x Kit ` : ''}
                              {item.quantity10x > 0 ? `${item.quantity10x}x Pack ×10` : ''}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a', fontSize: '0.85rem' }}>
                              {formatPrice(subtotal)}
                            </span>
                            <button
                              onClick={() => {
                                setCartItems(prev => {
                                  const copy = { ...prev };
                                  delete copy[p.id];
                                  return copy;
                                });
                              }}
                              style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '2px 4px' }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <div style={{
                      marginTop: '0.5rem',
                      padding: '10px 12px',
                      background: '#f0fdfa',
                      borderRadius: '6px',
                      border: '1px solid #ccfbf1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f766e' }}>Estimated Total:</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '1.05rem', color: '#0f766e' }}>
                        {formatPrice(totalCartValueEur)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmitOrder}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.75rem', textTransform: 'uppercase' }}>
                  Clinic & Delivery Details
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderForm.name}
                      onChange={e => setOrderForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Dr. Full Name / Lab Director"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Clinic / Institute Name
                    </label>
                    <input
                      type="text"
                      value={orderForm.clinicName}
                      onChange={e => setOrderForm(prev => ({ ...prev, clinicName: e.target.value }))}
                      placeholder="Center for Precision Medicine"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={orderForm.email}
                        onChange={e => setOrderForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="doctor@clinic.com"
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={orderForm.phone}
                        onChange={e => setOrderForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+34 600 000 000"
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Delivery Country
                    </label>
                    <input
                      type="text"
                      value={orderForm.country}
                      onChange={e => setOrderForm(prev => ({ ...prev, country: e.target.value }))}
                      placeholder="Spain, United Arab Emirates, Mexico, Colombia..."
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 650, color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Notes / Custom Branding Requirements
                    </label>
                    <textarea
                      rows={2}
                      value={orderForm.notes}
                      onChange={e => setOrderForm(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Any specific clinic delivery requirements or API Connect requests..."
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontFamily: 'inherit' }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingOrder || Object.keys(cartItems).length === 0}
                    style={{
                      marginTop: '0.5rem',
                      padding: '12px',
                      background: Object.keys(cartItems).length === 0 ? '#94a3b8' : '#0d9488',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '0.90rem',
                      cursor: Object.keys(cartItems).length === 0 ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {submittingOrder ? 'Submitting Proforma Request...' : 'Submit Proforma Request'}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </PricingScheduleShell>
  );
}

