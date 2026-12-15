'use client';
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import ShieldCheck from "lucide-react/dist/esm/icons/shield-check";
import CreditCard from "lucide-react/dist/esm/icons/credit-card";
import Landmark from "lucide-react/dist/esm/icons/landmark";
import Send from "lucide-react/dist/esm/icons/send";
import CheckCircle2 from "lucide-react/dist/esm/icons/check-circle-2";
import FileDown from "lucide-react/dist/esm/icons/file-down";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import ChevronUp from "lucide-react/dist/esm/icons/chevron-up";
import Check from "lucide-react/dist/esm/icons/check";
import Activity from "lucide-react/dist/esm/icons/activity";
import Truck from "lucide-react/dist/esm/icons/truck";
import BookOpen from "lucide-react/dist/esm/icons/book-open";
import MessageCircle from "lucide-react/dist/esm/icons/message-circle";
import Eye from "lucide-react/dist/esm/icons/eye";
import EyeOff from "lucide-react/dist/esm/icons/eye-off";
import Lock from "lucide-react/dist/esm/icons/lock";
import Plus from "lucide-react/dist/esm/icons/plus";
import Minus from "lucide-react/dist/esm/icons/minus";
import Sparkles from "lucide-react/dist/esm/icons/sparkles";
import UserCheck from "lucide-react/dist/esm/icons/user-check";
import Zap from "lucide-react/dist/esm/icons/zap";
import Package from "lucide-react/dist/esm/icons/package";
import FileSearch from "lucide-react/dist/esm/icons/file-search";
import Shield from "lucide-react/dist/esm/icons/shield";
import Dna from "lucide-react/dist/esm/icons/dna";
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { TextField } from '../components/ui';
import OrderSummary from '../components/checkout/OrderSummary';
import ShippingForm from '../components/checkout/ShippingForm';
import PaymentSection from '../components/checkout/PaymentSection';
import CheckoutConfirmationView from '../components/checkout/CheckoutConfirmationView';
import { generateReceiptHtml } from '../utils/checkoutReceiptGenerator';
import { EXCHANGE_RATES as DEFAULT_EXCHANGE_RATES } from '../utils/currencies';























import { motion, AnimatePresence } from 'framer-motion';
import Select from 'react-select';
import { useCart } from '../context/CartProvider';
import { useFirestoreData } from '../hooks/useFirestoreData';
import { useRegistration } from '../hooks/useRegistration';
import { useOrderSubmit } from '../hooks/shared/useOrderSubmit';
// import TermsOfSale from './snippets/TermsOfSale';
import { useAuth } from '../context/AuthContext';
import { z } from 'zod';
import { canonicalFormResolver } from '../schemas/firestoreConverters';

const checkoutCustomerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Valid email is required'),
});
import { db, storage, ref, uploadBytes, getDownloadURL } from '../firebase';
import { resolveVariantPrice } from '../utils/resolvePrice';
import { useB2CPricing } from '../hooks/checkout/useB2CPricing';
import { usePricingTier } from '../hooks/usePricingTier';
// jsPDF and autoTable are loaded dynamically on demand (see downloadPDF)
import { ALL_COUNTRIES } from '../data/countries';
import { trackEvent } from '../hooks/useAnalytics';
import { toast } from 'react-hot-toast';

const selectStyles = {
  control: (b, s) => ({
    ...b,
    padding: '0.2rem 0.25rem',
    borderRadius: '10px',
    borderColor: s.isFocused ? 'var(--primary)' : 'var(--color-border)',
    borderWidth: '1px',
    boxShadow: s.isFocused ? '0 0 0 3px rgba(0,75,135,0.08)' : 'none',
    fontSize: '0.95rem',
    '&:hover': { borderColor: 'var(--color-text-tertiary)' },
  }),
  option: (b, s) => ({
    ...b,
    fontSize: '0.9rem',
    backgroundColor: s.isSelected ? 'var(--primary)' : s.isFocused ? '#f0f9ff' : 'var(--color-bg-surface)',
  }),
};

import { loadPdfJs, scanCatalogProducts } from '../utils/checkoutPdfScanner';

export default function Checkout({
  cart: propCart,
  cartMetadata: propCartMetadata,
  updateCart: propUpdateCart,
  region = 'AE',
  isProfessional: propIsProfessional,
  EXCHANGE_RATES = DEFAULT_EXCHANGE_RATES,
  detectedCountry,
  onBack,
  onComplete,
  products,
  shippingCosts = { standard: 40, express: 80 },
  selectedShipping: propSelectedShipping,
  setSelectedShipping: propSetSelectedShipping,
  cartOwnership: propCartOwnership
}) {
  const { user, userProfile, login, loginWithGoogle, updateProfileData } = useAuth();
  const { register } = useRegistration();
  const {
    cart: contextCart,
    cartMetadata: contextCartMetadata,
    cartOwnership: contextCartOwnership,
    updateCart: contextUpdateCart,
    clearCart
  } = useCart();

  const cart = propCart || contextCart || {};
  const cartMetadata = propCartMetadata || contextCartMetadata || {};
  const cartOwnership = propCartOwnership || contextCartOwnership || {};
  const updateCart = propUpdateCart || contextUpdateCart;
  const isProfessional = propIsProfessional !== undefined ? propIsProfessional : (userProfile?.role === 'doctor' || userProfile?.role === 'wholesaler' || userProfile?.role === 'admin');

  const [internalSelectedShipping, setInternalSelectedShipping] = useState('standard');
  const selectedShipping = propSelectedShipping || internalSelectedShipping;
  const setSelectedShipping = propSetSelectedShipping || setInternalSelectedShipping;
  const rates = EXCHANGE_RATES || DEFAULT_EXCHANGE_RATES;
  const { tier: pricingTier, role: pricingRole } = usePricingTier();
  const { catalogue } = useFirestoreData();
  const allProducts = (products && products.length > 0) ? products : (catalogue || []);
  const [finalOrderData, setFinalOrderData] = useState(null);

  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [prescriptionName, setPrescriptionName] = useState('');
  const [prescriptionSpecs, setPrescriptionSpecs] = useState(null);
  const [isScanningPrescription, setIsScanningPrescription] = useState(false);
  const [prescriptionSelectedVariants, setPrescriptionSelectedVariants] = useState({});

  const loadTesseract = () => {
    return new Promise((resolve, reject) => {
      if (window.Tesseract) {
        resolve(window.Tesseract);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/tesseract.js@v4.0.1/dist/tesseract.min.js';
      script.onload = () => resolve(window.Tesseract);
      script.onerror = (err) => reject(err);
      document.head.appendChild(script);
    });
  };

  const handlePrescriptionUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPrescriptionFile(file);
    setPrescriptionName(file.name);
    setIsScanningPrescription(true);
    setPrescriptionSpecs(null);
    setPrescriptionSelectedVariants({});

    try {
      let text = '';
      if (file.type.startsWith('image/')) {
        const tesseract = await loadTesseract();
        const result = await tesseract.recognize(file, 'eng');
        text = result.data.text;
      } else if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdfjsLib = await loadPdfJs();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullText += pageText + '\n';
        }
        text = fullText;
      } else {
        text = await file.text();
      }

      if (!text.trim()) {
        throw new Error('The document appears to be empty or contains no extractable text.');
      }

      const dosageRegex = /\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|µg)\b/i;
      const dosageMatch = text.match(dosageRegex);
      const extractedDose = dosageMatch ? dosageMatch[0].toLowerCase().replace(/\s+/g, '') : '';
      const frequencyRegex = /\b(?:weekly|daily|twice\s+a\s+week|every\s+other\s+day|subcutaneous|sub-q|sc)\b/i;
      const frequencyMatch = text.match(frequencyRegex);

      const matches = scanCatalogProducts(text, allProducts || []);

      const initialSelected = {};
      matches.forEach(prod => {
        const vars = prod.variants || [];
        const matchedVar = vars.find(v => {
          const vDose = (v.dosage || v.strength || v.size || '').toLowerCase().replace(/\s+/g, '');
          return extractedDose && vDose.includes(extractedDose);
        });
        if (matchedVar) {
          initialSelected[prod.id || prod.name] = matchedVar.variantId || matchedVar.id;
        } else if (vars.length > 0) {
          initialSelected[prod.id || prod.name] = vars[0].variantId || vars[0].id;
        }
      });
      setPrescriptionSelectedVariants(initialSelected);

      setPrescriptionSpecs({
        dosage: dosageMatch ? dosageMatch[0] : 'Not specified',
        frequency: frequencyMatch ? frequencyMatch[0] : 'Not specified',
        matchedProducts: matches
      });
    } catch (err) {
      console.error('Prescription scanning failed:', err);
      toast.error(err.message || 'Error processing document.');
    } finally {
      setIsScanningPrescription(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('co-overlay')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [prefillApplied, setPrefillApplied] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  // P1 Fix 1.3 — inline errors/success instead of toast()
  const [inlineError, setInlineError] = useState(null);
  const [inlineSuccess, setInlineSuccess] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    isProfessional: !!isProfessional,
    clinic: '', address: '', country: null, paymentMethod: 'credit_card',
    password: '', confirmPassword: '', orderNotes: ''
  });

  const set = useCallback(patch => setFormData(p => ({ ...p, ...patch })), []);

  const countryOptions = useMemo(() =>
    ALL_COUNTRIES.map(c => ({ value: c.name, label: `${c.flag} ${c.name}` }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  []);

  useEffect(() => {
    if (!userProfile || prefillApplied || !countryOptions.length) return;
    // Back-compat: if old profile still has fullName, split it; new profiles have firstName/lastName directly
    const firstName = userProfile.firstName || (userProfile.fullName || user?.displayName || '').split(' ')[0] || '';
    const lastName = userProfile.lastName || (userProfile.fullName || user?.displayName || '').split(' ').slice(1).join(' ') || '';
    const addr = [userProfile.shippingStreet, userProfile.shippingCity, userProfile.shippingZip].filter(Boolean).join(', ');
    const countryOpt = countryOptions.find(c => c.value === userProfile.shippingCountry) || null;
    set({
      firstName,
      lastName,
      email: userProfile.email || user?.email || '',
      phone: userProfile.phone || '',
      clinic: userProfile.institution || '',
      address: addr,
      country: countryOpt,
    });
    setPrefillApplied(true);
  }, [userProfile, countryOptions, prefillApplied, user, set]);

  useEffect(() => {
    if (prefillApplied) return;
    const name = detectedCountry || (rates && rates[region]?.name) || 'United Arab Emirates';
    const found = countryOptions.find(c => c.value === name || c.value === detectedCountry);
    if (found) set({ country: found });
  }, [region, detectedCountry, countryOptions, prefillApplied, set, rates]);

  const scrollReset = () => {
    window.scrollTo(0, 0);
    document.getElementById('co-overlay')?.scrollTo(0, 0);
  };

  // P1 Fix 1.2 — Auto-skip to Step 3 for logged-in users with complete profiles
  useEffect(() => {
    if (!user || !prefillApplied || step !== 1) return;
    const s1 = !!(formData.firstName && formData.lastName && formData.email && formData.phone);
    const s2 = !!(formData.country && formData.address);
    if (s1 && s2) {
      setStep(3);
      scrollReset();
      trackEvent('checkout_auto_fast_track', { user_id: user?.uid });
    } else if (s1) {
      setStep(2);
      scrollReset();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillApplied]);

  const activeRegion = useMemo(() => {
    if (!formData.country) return region;
    const m = rates ? Object.entries(rates).find(([, v]) => v.name === formData.country.value) : null;
    return m ? m[0] : 'row';
  }, [formData.country, rates, region]);

  const cartItems = useMemo(() => Object.entries(cart || {}), [cart]);
  
  // Format cart items for the useB2CPricing hook
  const cartItemEntries = useMemo(() => {
    return cartItems.map(([itemKey, qty]) => {
      const meta = cartMetadata[itemKey] || {};
      return {
        id: meta.productId || itemKey,
        quantity: qty,
        type: meta.isProtocol || meta.protocolId ? 'protocol' : 'product',
        name: meta.protocolName || meta.productName || itemKey,
        products: meta.products || [],
      };
    });
  }, [cartItems, cartMetadata]);
  
  const { b2cTotals, isPricingLoading, pricingError } = useB2CPricing(!isProfessional ? cartItemEntries : []);

  const totalItems = cartItems.reduce((a, [, q]) => a + q, 0);

  const resolveItem = useCallback((itemKey, qty) => {
    const meta = cartMetadata[itemKey] || {};

    // 1. Check if it is a protocol bundle
    if (meta.isProtocol || meta.protocolId || itemKey.includes('-protocol-bundle') || itemKey.endsWith('-bundle')) {
      const protocolName = meta.protocolName || meta.name || 'Clinical Protocol Bundle';
      const bundleTotal = meta.bundleTotal ?? meta.estimatedCost ?? meta.price ?? 0;
      const unitPrice = bundleTotal;
      const lineTotal = unitPrice * qty;
      const duration = meta.protocolDuration || meta.dosage || 'Full Cycle Supply';
      const protocolVariantLabel = duration.toLowerCase().includes('protocol') ? duration : `Protocol · ${duration}`;
      return {
        itemKey,
        qty,
        name: protocolName,
        namePart: protocolName,
        dosagePart: protocolVariantLabel,
        category: 'Protocol',
        unitPrice,
        lineTotal,
        isProtocol: true,
        productId: meta.protocolId || null,
        variantId: null,
        supplierId: meta.supplierId || null,
      };
    }

    // 2. Parse compound identifiers
    let rawProdId = meta.productId;
    let rawVarId = meta.variantId;
    let dosagePart = meta.dosage || null;

    if (itemKey.includes('::')) {
      const parts = itemKey.split('::');
      if (!rawProdId) rawProdId = parts[0];
      if (!rawVarId) rawVarId = parts[1];
    } else if (itemKey.includes('(')) {
      const m = itemKey.match(/(.+) \((.+)\)/);
      if (m) {
        if (!rawProdId) rawProdId = m[1].trim();
        if (!dosagePart) dosagePart = m[2].trim();
      }
    } else if (!rawProdId) {
      rawProdId = itemKey;
    }

    // 3. Match product from Firestore catalog
    const product = (allProducts || []).find(p => 
      p.id === rawProdId || 
      p.slug === rawProdId || 
      p.name?.toLowerCase() === rawProdId?.toLowerCase() ||
      (p.id && meta.productId && p.id === meta.productId)
    );

    // 4. Match specific variant
    let variant = null;
    if (product && Array.isArray(product.variants) && product.variants.length > 0) {
      if (rawVarId) {
        variant = product.variants.find(v => 
          v.id === rawVarId || 
          v.sku === rawVarId || 
          v.id?.toLowerCase() === rawVarId.toLowerCase() ||
          rawVarId.toLowerCase().includes(v.id?.toLowerCase() || '___')
        );
      }
      if (!variant && dosagePart) {
        variant = product.variants.find(v => 
          v.dosage?.toLowerCase() === dosagePart.toLowerCase() || 
          v.strength?.toLowerCase() === dosagePart.toLowerCase() ||
          (v.dosage && dosagePart.toLowerCase().includes(v.dosage.toLowerCase()))
        );
      }
      if (!variant) {
        variant = product.defaultVariant ?? product.variants[0] ?? null;
      }
    }

    // 5. Build clean, human-readable display name and variant label (Category instead of Supplier)
    const cleanProductName = product?.name || meta.productName || meta.name || rawProdId;
    const category = product?.category || meta?.category || 'Peptides';
    let cleanVariantLabel = variant?.dosage || variant?.strength || dosagePart || meta.dosage || null;
    if (!cleanVariantLabel && variant?.format) {
      cleanVariantLabel = variant.format.charAt(0).toUpperCase() + variant.format.slice(1);
    }
    if (category) {
      cleanVariantLabel = cleanVariantLabel ? `${cleanVariantLabel} · ${category}` : category;
    }

    // 6. Price resolution via Data Model 2.0 resolver
    let unitPrice = 0;
    let lineTotal = 0;

    const pricingSource = variant ?? product?.defaultVariant ?? product?.variants?.[0] ?? product ?? meta;
    if (pricingSource) {
      const tierToUse = isProfessional ? pricingTier : 'retail';
      const resolved = resolveVariantPrice(pricingSource, { 
        tier: tierToUse, 
        countryCode: activeRegion 
      });
      
      unitPrice = resolved.perUnit || resolved.unit_price || 0;
      const kitPrice = resolved.kit || 0;
      
      // Fallback if resolved price is 0
      if (unitPrice === 0) {
        unitPrice = pricingSource.priceUSD || 
                    pricingSource.perVialPriceUSD ||
                    pricingSource.price || 
                    pricingSource.unit_price || 
                    pricingSource.perUnit || 
                    pricingSource.cost_1 || 
                    pricingSource.cost_tiers?.cost_1 ||
                    meta.unitPrice ||
                    meta.price || 
                    0;
      }

      if (isProfessional && product?.category !== 'Research Supplies' && kitPrice > 0 && qty >= 10) {
        const kits = Math.floor(qty / 10);
        lineTotal = (kits * kitPrice) + ((qty % 10) * unitPrice);
      } else {
        lineTotal = unitPrice * qty;
      }
    }

    return {
      itemKey,
      qty,
      name: cleanProductName,
      namePart: cleanProductName,
      dosagePart: cleanVariantLabel,
      unitPrice,
      lineTotal,
      isProtocol: false,
      productId: product?.id || rawProdId || null,
      variantId: variant?.id || rawVarId || null,
      supplierId: variant?.supplierId || meta.supplierId || null
    };
  }, [allProducts, cartMetadata, pricingTier, isProfessional, activeRegion]);

  const enrichedCartItems = useMemo(() => cartItems.map(([k, q]) => resolveItem(k, q)), [cartItems, resolveItem]);

  // ── Protocol groups (for Protocol Review in Step 3) ──────────────────
  const protocolGroups = useMemo(() => {
    const groups = {};
    const bundles = cartMetadata.protocolBundles ?? [];
    // 1. Initialize groups from explicit bundles
    bundles.forEach(b => {
      groups[b.id || b.protocolId || 'bundle'] = {
        name: b.name || b.protocolName || 'Protocol Bundle',
        goal: b.goal || null,
        bundleTotal: b.bundleTotal ?? b.estimatedCost ?? 0,
        products: b.products ?? [], 
        patientGuide: b.patientGuide ?? null,
        items: []
      };
    });

    // 2. Assign items to these groups
    cartItems.forEach(([itemKey, qty]) => {
      const meta = cartMetadata[itemKey];
      const pid = meta?.protocolId;
      if (pid && groups[pid]) {
        groups[pid].items.push({ itemKey, qty });
      } else if (meta?.isProtocol || meta?.protocolId || itemKey.includes('-protocol-bundle')) {
        const fallbackId = pid || itemKey;
        if (!groups[fallbackId]) {
          groups[fallbackId] = { 
            name: meta?.protocolName || meta?.name || 'Protocol Bundle', 
            bundleTotal: meta?.bundleTotal ?? meta?.estimatedCost ?? meta?.price ?? 0,
            items: [] 
          };
        }
        groups[fallbackId].items.push({ itemKey, qty });
      }
    });
    return groups;
  }, [cartItems, cartMetadata]);
  const hasProtocols = Object.keys(protocolGroups).length > 0;

  const checkoutTotals = useMemo(() => {
    // 1. Sum individual items EXCLUDING protocol ones
    const individualItems = enrichedCartItems.filter(i => {
      const meta = cartMetadata[i.itemKey];
      return !meta?.isProtocol && !meta?.protocolId && !i.isProtocol;
    });
    let subtotal = individualItems.reduce((a, i) => a + i.lineTotal, 0);

    // 2. Add Bundle Totals from explicit bundles
    const bundles = cartMetadata.protocolBundles ?? [];
    bundles.forEach(b => {
      subtotal += (b.bundleTotal ?? b.estimatedCost ?? 0);
    });

    // 3. Fallback: If there are protocol items in cart that were not part of an explicit bundle array
    if (bundles.length === 0) {
      const protocolItems = enrichedCartItems.filter(i => cartMetadata[i.itemKey]?.isProtocol || i.isProtocol);
      subtotal += protocolItems.reduce((a, i) => a + i.lineTotal, 0);
    }

    const shippingCost = shippingCosts[selectedShipping] ?? 40;
    const total = subtotal + shippingCost;
    const fmt = v => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return { 
      display: `$${fmt(total.toFixed(0))}`, 
      subtotal, 
      shippingCost, 
      subtext: null
    };
  }, [enrichedCartItems, cartMetadata, shippingCosts, selectedShipping]);

  const step1Valid = showLogin 
    ? (formData.email && formData.password)
    : (formData.firstName && formData.lastName && formData.email && 
       (user || formData.phone) &&  // phone optional when already logged-in
       (!formData.isProfessional || formData.clinic) && 
       (user || (formData.password && formData.confirmPassword && formData.password === formData.confirmPassword)));
  const step2Valid = formData.country && formData.address;



  const goNext = () => {
    if (step === 1 && !step1Valid) { setInlineError('Please fill in all required fields.'); return; }
    if (step === 2 && !step2Valid) { setInlineError('Please complete your delivery address and select a country.'); return; }
    setInlineError(null);
    setStep(s => Math.min(s + 1, 3)); scrollReset();
  };
  const goBack = () => { setStep(s => Math.max(s - 1, 1)); scrollReset(); };

  const fastTrackToReview = () => {
    if (step1Valid && step2Valid) {
      setStep(3);
      scrollReset();
      trackEvent('checkout_fast_track', { user_id: user?.uid });
    } else if (step1Valid) {
      setStep(2);
      scrollReset();
    }
  };

  const { submitOrder, generateOrderId: generateNewOrderId } = useOrderSubmit({
    user,
    register,
    updateProfileData,
    activeRegion,
    cartOwnership,
    isProfessional: formData.isProfessional,
    pricingTier,
    pricingRole,
    shippingCosts,
    products
  });

  const generateOrderId = generateNewOrderId; // Keep backward compatibility for other places if used

  const handleSubmit = async e => {
    e.preventDefault();
    const { errors: zodErrors } = await canonicalFormResolver(checkoutCustomerSchema)(
      formData || {},
      {},
      { fields: {} }
    );
    if (zodErrors && Object.keys(zodErrors).length > 0) {
      const firstErr = Object.values(zodErrors)[0]?.message || 'Please complete required customer details.';
      toast.error(firstErr);
      return;
    }
    await submitOrder({
      formData,
      enrichedCartItems,
      cartMetadata,
      protocolGroups,
      checkoutTotals,
      selectedShipping,
      prescriptionFile,
      prescriptionName,
      prescriptionSpecs,
      stateControls: {
        setIsSubmitting,
        setShowLogin,
        setInlineError,
        setOrderId,
        setFinalOrderData,
        setIsDone,
        onComplete: () => {
          clearCart();
        }
      }
    });
  };

  const getPasswordStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length > 6) score += 1;
    if (pwd.length > 10) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score; // 0 to 5
  };

  const downloadPDF = useCallback(async () => {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    // Use final data if available (post-checkout), otherwise current state
    const targetItems = finalOrderData ? finalOrderData.items : enrichedCartItems;
    const targetTotals = finalOrderData ? finalOrderData.totals : checkoutTotals;
    const targetOrderId = finalOrderData ? finalOrderData.orderId : orderId;
    const targetFormData = finalOrderData ? finalOrderData.formData : formData;
    const targetShipping = finalOrderData ? finalOrderData.selectedShipping : selectedShipping;

    // ── Header band ──
    doc.setFillColor(0, 54, 102); doc.rect(0, 0, W, 36, 'F');
    doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(20);
    doc.text('Atlas Health', W/2, 16, { align: 'center' });
    doc.setFontSize(10); doc.setFont('helvetica','normal');
    doc.text('Sample Order Confirmation', W/2, 24, { align: 'center' });
    doc.text(`Order ID: ${targetOrderId}`, W/2, 31, { align: 'center' });

    // ── Customer info ──
    doc.setTextColor(30,41,59); doc.setFontSize(11); doc.setFont('helvetica','bold');
    doc.text('Customer Information', 15, 50);
    doc.setFont('helvetica','normal'); doc.setFontSize(10);
    doc.text(`Name: ${targetFormData.firstName} ${targetFormData.lastName}`, 15, 58);
    doc.text(`Email: ${targetFormData.email}`, 15, 64);
    doc.text(`Phone: ${targetFormData.phone || '—'}`, 15, 70);
    if (targetFormData.clinic) doc.text(`Institution: ${targetFormData.clinic}`, 15, 76);
    doc.text(`Country: ${targetFormData.country?.value || '—'}`, 15, targetFormData.clinic ? 82 : 76);
    doc.text(`Date: ${new Date().toLocaleDateString('en-US', { day:'2-digit', month:'short', year:'numeric' })}`, W-15, 58, { align: 'right' });
    doc.text(`Payment: ${targetFormData.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Credit Card'}`, W-15, 64, { align: 'right' });

    // ── Products table ──
    autoTable(doc, {
      startY: 92,
      head: [['Product','Qty.','Unit Price','Total']],
      body: targetItems.map(i => [i.namePart + (i.dosagePart ? `\n(${i.dosagePart})` : ''), i.qty, `$${i.unitPrice.toFixed(2)}`, `$${i.lineTotal.toFixed(2)}`]),
      theme: 'striped',
      headStyles: { fillColor: [0,54,102], textColor: 255, fontStyle: 'bold', fontSize: 10 },
      bodyStyles: { fontSize: 9, textColor: [30,41,59] },
      columnStyles: { 0: { cellWidth: 90 }, 1: { halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'right', fontStyle: 'bold' } },
      margin: { left: 15, right: 15 },
    });

    let fy = doc.lastAutoTable.finalY + 8;
    const sub = targetItems.reduce((a, i) => a + i.lineTotal, 0);
    const shipping = targetTotals.shippingCost;
    const total = sub + shipping;

    doc.setFont('helvetica','normal'); doc.setFontSize(10);
    doc.text('Subtotal:', W-45, fy, { align: 'right' }); doc.text(`$${sub.toFixed(2)}`, W-15, fy, { align: 'right' });
    fy += 6;
    doc.text(`Shipping (${targetShipping}):`, W-45, fy, { align: 'right' }); doc.text(`$${shipping.toFixed(2)}`, W-15, fy, { align: 'right' });
    fy += 8;
    doc.setFont('helvetica','bold'); doc.setFontSize(12);
    doc.text('Total:', W-45, fy, { align: 'right' }); doc.text(`$${total.toFixed(2)}`, W-15, fy, { align: 'right' });
    fy += 12;
    doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(100,116,139);
    doc.text('*Final price subject to professional review and approval.', W-15, fy, { align: 'right' });

    // ── Weekly Dose Calendar (per protocol group) ──
    const pGroups = Object.entries(protocolGroups);
    if (pGroups.length > 0) {
      fy += 20;
      if (fy > doc.internal.pageSize.getHeight() - 80) { doc.addPage(); fy = 20; }
      doc.setTextColor(0,54,102); doc.setFont('helvetica','bold'); doc.setFontSize(14);
      doc.text('Protocol Clinical Framework', 15, fy);
      fy += 8;

      pGroups.forEach(([id, group]) => {
        const { name, items, patientGuide } = group;
        const totalUnits = items.reduce((a, i) => a + i.qty, 0);
        const weeks = Math.max(1, Math.round(totalUnits / Math.max(1, items.length)));
        // Group Header
        doc.setFillColor(248, 250, 252); doc.rect(15, fy, W-30, 10, 'F');
        doc.setTextColor(30, 41, 59); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
        doc.text(`${name} — ${weeks} Week Research Program`, 20, fy + 6.5);
        fy += 14;

        // Weekly Table
        const rows = Array.from({ length: weeks }, (_, wi) =>
          [String(wi + 1), ...items.map(({ itemKey, qty }) => `${(qty / weeks).toFixed(1)} unit/w`)]
        );
        autoTable(doc, {
          startY: fy,
          head: [['Week', ...items.map(i => i.itemKey.length > 20 ? i.itemKey.slice(0,18)+'…' : i.itemKey)]],
          body: rows,
          theme: 'grid',
          headStyles: { fillColor: [0,112,192], textColor: 255, fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fontSize: 8, textColor: [30,41,59] },
          columnStyles: { 0: { halign: 'center', cellWidth: 15 } },
          margin: { left: 15, right: 15 },
          didDrawPage: (d) => { fy = d.cursor.y; },
        });
        fy = doc.lastAutoTable.finalY + 12;

        // --- Expected Results Chart (PDF Render) ---
        if (patientGuide?.expectedResults) {
          if (fy > doc.internal.pageSize.getHeight() - 70) { doc.addPage(); fy = 20; }
          doc.setTextColor(0, 54, 102); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
          doc.text(`Expected Clinical Outcomes: ${patientGuide.expectedResults.metric}`, 15, fy);
          fy += 6;

          const obs = patientGuide.expectedResults.observations || [];
          const chartW = W - 30;
          const barH = 5;
          const gap = 8;

          obs.forEach((o, idx) => {
            const valMatch = o.match(/([\d.]+)\s*(%|cm|kg|lb)/i);
            const val = valMatch ? parseFloat(valMatch[1]) : 50;
            const label = o.split(':')[0].trim();
            const valueStr = o.split(':').pop().trim();
            const pct = Math.min((val / 100) * chartW, chartW); // Simplified mapping

            doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(71, 85, 105);
            doc.text(label, 15, fy + 4);
            doc.text(valueStr, W - 15, fy + 4, { align: 'right' });
            fy += 6;
            doc.setFillColor(224, 242, 254); doc.rect(15, fy, chartW, barH, 'F');
            doc.setFillColor(0, 112, 192); doc.rect(15, fy, pct, barH, 'F');
            fy += gap;
          });
          fy += 6;
        }

        // --- Safety Notes ---
        if (patientGuide?.safetyNotes) {
          if (fy > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); fy = 20; }
          doc.setFillColor(240, 253, 244); doc.setDrawColor(220, 252, 231);
          doc.rect(15, fy, W-30, 18, 'FD');
          doc.setTextColor(22, 101, 52); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
          doc.text('Clinical Safety & Monitoring', 20, fy + 6);
          doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
          const safetyText = `• Side Effects: Monitor for ${patientGuide.safetyNotes.sideEffects?.join(', ') || 'standard markers'}.\n• Labs: ${patientGuide.safetyNotes.recommendedTests?.join(', ') || 'Routine panel'}.`;
          doc.text(safetyText, 20, fy + 11);
          fy += 24;
        }

        fy += 10;
      });
    }

    // ── Footer ──
    const footY = doc.internal.pageSize.getHeight()-15;
    doc.setDrawColor(226,232,240); doc.line(15, footY-4, W-15, footY-4);
    doc.setFontSize(8); doc.setTextColor(148,163,184);
    doc.text('Atlas Health — Advanced Research Solutions | info@atlashealth-services.com', W/2, footY, { align: 'center' });
    doc.save(`Atlas Health-Order-${targetOrderId}.pdf`);
  }, [orderId, formData, enrichedCartItems, protocolGroups, checkoutTotals, selectedShipping, finalOrderData]);

  // ── Preview Receipt (HTML popup — same format as email) ──────────────
  const previewReceipt = useCallback(() => {
    const targetTotals = finalOrderData ? finalOrderData.totals : checkoutTotals;
    const targetItems = finalOrderData ? finalOrderData.items : enrichedCartItems;
    const targetOrderId = finalOrderData ? finalOrderData.orderId : orderId;
    const targetFormData = finalOrderData ? finalOrderData.formData : formData;
    const targetShipping = finalOrderData ? finalOrderData.selectedShipping : selectedShipping;

    const html = generateReceiptHtml({
      targetOrderId,
      targetFormData,
      targetItems,
      targetTotals,
      targetShipping,
    });

    const win = window.open('', '_blank', 'width=700,height=900,scrollbars=yes');
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  }, [orderId, formData, enrichedCartItems, checkoutTotals, selectedShipping, finalOrderData]);

  // ── Download Receipt as PDF (auto-print dialog → Save as PDF) ────────
  const downloadReceiptPDF = useCallback(() => {
    const targetTotals = finalOrderData ? finalOrderData.totals : checkoutTotals;
    const targetItems = finalOrderData ? finalOrderData.items : enrichedCartItems;
    const targetOrderId = finalOrderData ? finalOrderData.orderId : orderId;
    const targetFormData = finalOrderData ? finalOrderData.formData : formData;
    const targetShipping = finalOrderData ? finalOrderData.selectedShipping : selectedShipping;

    const pdfHtml = generateReceiptHtml({
      targetOrderId,
      targetFormData,
      targetItems,
      targetTotals,
      targetShipping,
    });

    // Use Blob URL to avoid popup blockers and set a proper filename via document.title
    const blob = new Blob([pdfHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const tab = window.open(url, '_blank');
    if (tab) {
      tab.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = `Receipt_${targetOrderId}_Atlas Health.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }, [orderId, formData, enrichedCartItems, checkoutTotals, selectedShipping, finalOrderData]);

  // ── Protocol Activation / Order Confirmation Page ──────────────────────────
  if (isDone) {
    return (
      <CheckoutConfirmationView
        hasProtocols={hasProtocols}
        orderId={orderId}
        formData={formData}
        finalOrderData={finalOrderData}
        enrichedCartItems={enrichedCartItems}
        cartMetadata={cartMetadata}
        protocolGroups={protocolGroups}
        downloadPDF={downloadPDF}
        previewReceipt={previewReceipt}
        downloadReceiptPDF={downloadReceiptPDF}
      />
    );
  }

  // ── Step indicator ────────────────────────────────────────────────────
  const STEPS = ['Identity', 'Logistics', 'Review'];
  const stepDotClass = s => step === s ? 'active' : step > s ? 'done' : 'pending';

  // ── Payment card helper ───────────────────────────────────────────────
  

  // ── Main render ───────────────────────────────────────────────────────
  return (
    <div id="co-overlay" className="co-wrap">
      <div className="co-inner">

        {/* Back link */}
        <div style={{ marginBottom:'2.5rem' }}>
          <button onClick={onBack} style={{ display:'inline-flex', alignItems:'center', gap:'0.5rem', background:'none', border:'none', cursor:'pointer', color:'var(--color-text-secondary)', fontWeight:600, fontSize:'0.9rem' }}>
            <ArrowLeft size={16} /> Return Home
          </button>
        </div>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:'2.5rem' }}>
          <h1 style={{ fontSize:'clamp(1.6rem,4vw,2.5rem)', fontWeight:800, color:'#0f172a', marginBottom:'0.5rem' }}>
            {user && userProfile?.role === 'patient' ? 'Your Order' : 'Sample Order'}
          </h1>
          <p style={{ color:'var(--color-text-secondary)', fontSize:'0.95rem', marginBottom:'2rem' }}>
            {user && userProfile?.role === 'patient'
              ? 'Review your items and confirm delivery details.'
              : 'Complete the form below to receive a professional quotation.'}
          </p>

          {/* Step track */}
          <div className="co-step-track">
            {STEPS.map((label, i) => {
              const s = i + 1;
              return (
                <React.Fragment key={s}>
                  {i > 0 && (
                    <div className={`co-dot-line ${step >= s ? 'done' : 'pending'}`} />
                  )}
                  <div className="co-step-item">
                    <div className={`co-dot ${stepDotClass(s)}`}>
                      {step > s ? <Check size={14} strokeWidth={3} /> : s}
                    </div>
                    <span className="co-dot-label" style={{ color: step === s ? 'var(--primary)' : 'var(--color-text-tertiary)' }}>{label}</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 60/40 grid */}
        <div className="co-grid">

          {/* ── LEFT: Form ──────────────────────────────────────────── */}
          <form id="checkout-form" onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'2rem' }}>

            {/* P1 Fix 1.3 — Inline error / success banners (replaces all toast() calls) */}
            <AnimatePresence>
              {inlineError && (
                <motion.div
                  key="inline-error"
                  initial={{ opacity: 0, y: -12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                    background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.25)',
                    borderRadius: '14px', padding: '1rem 1.1rem', color: '#b91c1c'
                  }}
                >
                  <span style={{ fontSize: '1rem', flexShrink: 0 }}>⚠️</span>
                  <span style={{ flex: 1, fontSize: '0.87rem', lineHeight: 1.5 }}>{inlineError}</span>
                  <button type="button" onClick={() => setInlineError(null)} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#b91c1c', fontSize: '1.1rem', lineHeight: 1, padding: '0 2px', flexShrink: 0
                  }}>×</button>
                </motion.div>
              )}
              {inlineSuccess && (
                <motion.div
                  key="inline-success"
                  initial={{ opacity: 0, y: -12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.25)',
                    borderRadius: '14px', padding: '1rem 1.1rem', color: '#065f46'
                  }}
                >
                  <span style={{ fontSize: '1rem', flexShrink: 0 }}>✅</span>
                  <span style={{ flex: 1, fontSize: '0.87rem', lineHeight: 1.5 }}>{inlineSuccess}</span>
                  <button type="button" onClick={() => setInlineSuccess(null)} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#065f46', fontSize: '1.1rem', lineHeight: 1, padding: '0 2px', flexShrink: 0
                  }}>×</button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {/* STEP 1 */}
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}
                >
                {/* Registered User Welcome */}
                {user && (
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      background: 'linear-gradient(135deg, rgba(0,75,135,0.05) 0%, rgba(14,165,233,0.05) 100%)',
                      border: '1px solid rgba(0,75,135,0.12)',
                      borderRadius: '20px',
                      padding: '1.5rem',
                      marginBottom: '2rem',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ position: 'absolute', right: '-10px', top: '-10px', opacity: 0.05 }}>
                      <UserCheck size={100} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', position: 'relative', zIndex: 1 }}>
                      <div style={{ 
                        width: '50px', height: '50px', borderRadius: '15px', 
                        background: 'var(--primary)', display: 'flex', 
                        alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 8px 16px rgba(0,75,135,0.2)'
                      }}>
                        <UserCheck color="var(--color-bg-surface)" size={24} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>Welcome back</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 850, color: '#0f172a' }}>{formData.firstName || userProfile?.firstName || 'Researcher'}</div>
                      </div>
                      <button 
                        type="button"
                        onClick={fastTrackToReview}
                        style={{
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          color: 'var(--color-bg-surface)', border: 'none', borderRadius: '12px',
                          padding: '0.6rem 1rem', fontSize: '0.85rem', fontWeight: 700,
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                          boxShadow: '0 4px 12px rgba(16,185,129,0.25)',
                          transition: 'transform 0.2s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        <Zap size={14} fill="var(--color-bg-surface)" /> Fast Track
                      </button>
                    </div>
                    <div style={{ 
                      marginTop: '1.25rem', padding: '0.85rem', background: 'rgba(255,255,255,0.5)', 
                      borderRadius: '12px', fontSize: '0.82rem', color: 'var(--color-text-secondary)',
                      display: 'flex', alignItems: 'center', gap: '0.6rem', border: '1px solid rgba(0,0,0,0.03)'
                    }}>
                      <ShieldCheck size={14} color="var(--color-success)" />
                      <span>Shipping and contact details pre-filled from your secure profile.</span>
                    </div>
                  </motion.div>
                )}

                {!user && (
                  <div style={{ 
                    display: 'flex', background: 'var(--color-bg-app)', padding: '0.4rem', 
                    borderRadius: '16px', border: '1.5px solid #e2e8f0', marginBottom: '1.5rem',
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                  }}>
                    <button type="button" onClick={() => setShowLogin(false)} style={{
                      flex: 1, padding: '0.75rem', border: 'none', borderRadius: '12px',
                      fontSize: '0.9rem', fontWeight: 750, cursor: 'pointer',
                      background: !showLogin ? 'var(--color-bg-surface)' : 'transparent',
                      color: !showLogin ? 'var(--primary)' : 'var(--color-text-secondary)',
                      boxShadow: !showLogin ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}>Create Account</button>
                    <button type="button" onClick={() => setShowLogin(true)} style={{
                      flex: 1, padding: '0.75rem', border: 'none', borderRadius: '12px',
                      fontSize: '0.9rem', fontWeight: 750, cursor: 'pointer',
                      background: showLogin ? 'var(--color-bg-surface)' : 'transparent',
                      color: showLogin ? 'var(--primary)' : 'var(--color-text-secondary)',
                      boxShadow: showLogin ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}>Log In</button>
                  </div>
                )}

                {prefillApplied && !showLogin && !user && (
                  <div className="co-section-valid"><Check size={13} /> Pre-filled from your profile — review if needed</div>
                )}

                {!showLogin ? (
                  <>
                    <div style={{ marginBottom: '1.5rem' }}>
                      <button
                        type="button"
                        disabled={loginLoading}
                        onClick={async () => {
                          setLoginLoading(true);
                          try {
                            await loginWithGoogle('/checkout');
                          } catch (err) {
                            console.error('Google auth error:', err);
                          } finally {
                            setLoginLoading(false);
                          }
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.6rem',
                          padding: '0.75rem 1rem',
                          borderRadius: '12px',
                          border: '1.5px solid #e2e8f0',
                          background: 'var(--color-bg-surface)',
                          color: 'var(--color-text-primary)',
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          cursor: loginLoading ? 'not-allowed' : 'pointer',
                          transition: 'all 0.18s',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-text-tertiary)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)'; }}
                      >
                        <svg width="18" height="18" viewBox="0 0 48 48">
                          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 7.9 2.9l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
                          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.8 18.9 12 24 12c3.1 0 5.8 1.1 7.9 2.9l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"/>
                          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.6 5.1C9.5 39.5 16.2 44 24 44z"/>
                          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.6l6.2 5.2C40.9 35.8 44 30.3 44 24c0-1.3-.1-2.6-.4-3.9z"/>
                        </svg>
                        {loginLoading ? 'Connecting…' : 'Quick Register with Google'}
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.25rem 0 0.5rem' }}>
                        <div style={{ flex: 1, height: '1px', background: '#f1f5f9' }} />
                        <span style={{ fontSize: '0.68rem', color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>or fill manually</span>
                        <div style={{ flex: 1, height: '1px', background: '#f1f5f9' }} />
                      </div>
                    </div>

                    {/* P2 Fix 2.2 — Friendly B2C-first order type picker */}
                    <div className="co-field" style={{ marginBottom: '1.5rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.65rem' }}>Who is this order for?</div>
                      <div style={{ display: 'flex', gap: '0.6rem' }}>
                        <button
                          type="button"
                          onClick={() => set({ isProfessional: false })}
                          style={{
                            flex: 1, padding: '0.7rem', borderRadius: '12px',
                            border: `2px solid ${!formData.isProfessional ? 'var(--primary)' : 'var(--color-border)'}`,
                            background: !formData.isProfessional ? 'rgba(0,75,135,0.06)' : 'var(--color-bg-surface)',
                            color: !formData.isProfessional ? 'var(--primary)' : 'var(--color-text-secondary)',
                            fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                            transition: 'all 0.2s', display: 'flex', flexDirection: 'column',
                            alignItems: 'center', gap: '0.2rem'
                          }}
                        >
                          <span style={{ fontSize: '1.2rem' }}>👤</span>
                          Personal Use
                        </button>
                        <button
                          type="button"
                          onClick={() => set({ isProfessional: true })}
                          style={{
                            flex: 1, padding: '0.7rem', borderRadius: '12px',
                            border: `2px solid ${formData.isProfessional ? 'var(--primary)' : 'var(--color-border)'}`,
                            background: formData.isProfessional ? 'rgba(0,75,135,0.06)' : 'var(--color-bg-surface)',
                            color: formData.isProfessional ? 'var(--primary)' : 'var(--color-text-secondary)',
                            fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                            transition: 'all 0.2s', display: 'flex', flexDirection: 'column',
                            alignItems: 'center', gap: '0.2rem'
                          }}
                        >
                          <span style={{ fontSize: '1.2rem' }}>🏥</span>
                          Clinic / Lab
                        </button>
                      </div>
                    </div>

                    {formData.isProfessional && !user && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                          background: 'rgba(52, 152, 219, 0.08)',
                          border: '1px dashed rgba(52, 152, 219, 0.3)',
                          borderRadius: '12px',
                          padding: '1rem',
                          marginBottom: '1.5rem',
                          fontSize: '0.85rem',
                          color: '#2980b9',
                          lineHeight: 1.5
                        }}
                      >
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <Sparkles size={14} /> Professional Advantage
                        </div>
                        Registering your institutional account unlocks <strong>tiered pricing</strong>, 
                        direct access to <strong>Batch CoA documentation</strong>, and <strong>priority logistics</strong> for clinical research.
                      </motion.div>
                    )}

                    <div className="co-name-grid">
                      <div className="co-field">
                        <label className="co-label">First Name *</label>
                        <TextField
                          required
                          value={formData.firstName}
                          onChange={e => set({ firstName: e.target.value })}
                          placeholder="Alexander"
                          autoComplete="given-name" />
                      </div>
                      <div className="co-field">
                        <label className="co-label">Surname *</label>
                        <TextField
                          required
                          value={formData.lastName}
                          onChange={e => set({ lastName: e.target.value })}
                          placeholder="Sterling"
                          autoComplete="family-name" />
                      </div>
                    </div>

                    <div className="co-field">
                      <label className="co-label">Email *</label>
                      <TextField
                        required
                        type="email"
                        value={formData.email}
                        onChange={e => { set({ email: e.target.value }); setInlineError(null); }}
                        placeholder="your@email.com"
                        autoComplete="email" />
                      {/* P1 Fix 2.2 — hint to switch to login if user already exists */}
                      <div style={{ marginTop: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--color-text-tertiary)' }}>Already have an account?</span>
                        <button type="button" onClick={() => { setShowLogin(true); setInlineError(null); }} style={{
                          fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 700,
                          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                          textDecoration: 'underline', textUnderlineOffset: '2px'
                        }}>Sign in →</button>
                      </div>
                    </div>

                    <div className="co-field">
                      <label className="co-label">Phone (WhatsApp Preferred) *</label>
                      <TextField
                        required
                        type="tel"
                        value={formData.phone}
                        onChange={e => set({ phone: e.target.value })}
                        placeholder="+00 123 456 789"
                        autoComplete="tel" />
                    </div>

                    {formData.isProfessional && (
                      <div className="co-field">
                        <label className="co-label">Organization / Clinic *</label>
                        <TextField
                          required
                          value={formData.clinic}
                          onChange={e => set({ clinic: e.target.value })}
                          placeholder="Medical Center / Research Lab"
                          autoComplete="organization" />
                      </div>
                    )}

                    {!user && (
                      <>
                        <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '0.5rem', paddingTop: '1.25rem' }}>
                          <div style={{ fontSize: '0.62rem', letterSpacing: '0.12em', color: 'var(--color-text-tertiary)', textTransform: 'uppercase', marginBottom: '1rem' }}>Create Research Account</div>
                        </div>
                        <div className="co-name-grid">
                          <div className="co-field">
                            <label className="co-label">Create Password *</label>
                            <div style={{ position: 'relative' }}>
                              <TextField
                                required
                                type={showPassword ? "text" : "password"}
                                value={formData.password}
                                onChange={e => set({ password: e.target.value })}
                                placeholder="••••••••"
                                autoComplete="new-password" />
                              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                background: 'none', border: 'none', color: 'var(--color-text-tertiary)', cursor: 'pointer', padding: '4px'
                              }}>
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                              </button>
                            </div>
                            {formData.password && (
                              <div style={{ marginTop: '6px', display: 'flex', gap: '3px' }}>
                                {[1,2,3,4,5].map(lvl => (
                                  <div key={lvl} style={{ 
                                    flex: 1, height: '3px', borderRadius: '2px',
                                    background: lvl <= getPasswordStrength(formData.password) 
                                      ? (getPasswordStrength(formData.password) <= 2 ? 'var(--color-danger)' : getPasswordStrength(formData.password) <= 4 ? '#f59e0b' : '#22c55e') 
                                      : 'var(--color-border)' 
                                  }} />
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="co-field">
                            <label className="co-label">Confirm Password *</label>
                            <TextField
                              required
                              type="password"
                              value={formData.confirmPassword}
                              onChange={e => set({ confirmPassword: e.target.value })}
                              placeholder="••••••••"
                              autoComplete="new-password" />
                          </div>
                        </div>
                        {formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword && (
                          <p style={{ color: 'var(--color-danger)', fontSize: '0.75rem', marginTop: '-0.5rem' }}>Passwords do not match.</p>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '0.5rem 0' }}>
                    <div className="co-field">
                      <label className="co-label">Email Address</label>
                      <TextField
                        required
                        type="email"
                        value={formData.email}
                        onChange={e => set({ email: e.target.value })}
                        placeholder="researcher@email.com" />
                    </div>
                    <div className="co-field">
                      <label className="co-label">Password</label>
                      <div style={{ position: 'relative' }}>
                        <TextField
                          required
                          type={showPassword ? "text" : "password"}
                          value={formData.password}
                          onChange={e => set({ password: e.target.value })}
                          placeholder="••••••••" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                          position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                          background: 'none', border: 'none', color: 'var(--color-text-tertiary)', cursor: 'pointer', padding: '4px'
                        }}>
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    <button type="button" disabled={loginLoading || !formData.email || !formData.password} onClick={handleCheckoutLogin} className="co-btn-next" style={{ width: '100%', marginTop: '0.5rem' }}>
                      {loginLoading ? 'Verifying...' : 'Sign In and Continue'}
                    </button>

                    {/* — OR divider — */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0.25rem 0' }}>
                      <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>or continue with</span>
                      <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
                    </div>

                    {/* Google SSO */}
                    <button
                      type="button"
                      disabled={loginLoading}
                      onClick={async () => {
                        setLoginLoading(true);
                        try {
                          await loginWithGoogle('/checkout');
                          setShowLogin(false);
                        } catch (err) {
                          console.error('Google sign-in error:', err);
                        } finally {
                          setLoginLoading(false);
                        }
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.6rem',
                        padding: '0.7rem 1rem',
                        borderRadius: '10px',
                        border: '1.5px solid #e2e8f0',
                        background: 'var(--color-bg-surface)',
                        color: 'var(--color-text-primary)',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        cursor: loginLoading ? 'not-allowed' : 'pointer',
                        transition: 'all 0.18s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-text-tertiary)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.07)'; }}
                    >
                      {/* Google logo SVG */}
                      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 7.9 2.9l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
                        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.8 18.9 12 24 12c3.1 0 5.8 1.1 7.9 2.9l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"/>
                        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.6 5.1C9.5 39.5 16.2 44 24 44z"/>
                        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.6l6.2 5.2C40.9 35.8 44 30.3 44 24c0-1.3-.1-2.6-.4-3.9z"/>
                      </svg>
                      {loginLoading ? 'Connecting…' : 'Sign in with Google'}
                    </button>
                  </div>
                )}

                {!showLogin && (
                  <div className="co-cta-row">
                    <button type="button" className="co-btn-back" onClick={onBack}>← Home</button>
                    <button type="button" className="co-btn-next" onClick={goNext}>Continue <ChevronRight size={16} /></button>
                  </div>
                )}
                </motion.div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}
                >
                  {step1Valid && <div className="co-section-valid"><Check size={13} /> Identity verified</div>}

                    <ShippingForm formData={formData} set={set} countryOptions={countryOptions} selectStyles={selectStyles} selectedShipping={selectedShipping} setSelectedShipping={setSelectedShipping} shippingCosts={shippingCosts} />

                  <div className="co-cta-row">
                    <button type="button" className="co-btn-back" onClick={goBack}>← Back</button>
                    <button type="button" className="co-btn-next" onClick={goNext}>Continue <ChevronRight size={16} /></button>
                  </div>
                </motion.div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  style={{ display:'flex', flexDirection:'column', gap:'1.5rem' }}
                >
                  {step2Valid && <div className="co-section-valid"><Check size={13} /> Logistics confirmed</div>}

                   {/* ── Protocol Review (Clinical Report Redesign) ── */}
                   {hasProtocols && (
                     <div style={{
                       border: '1px solid #e2e8f0',
                       borderRadius: '20px',
                       overflow: 'hidden',
                       backgroundColor: 'white',
                       boxShadow: '0 20px 40px rgba(0,0,0,0.03)',
                       position: 'relative'
                     }}>
                       <div style={{
                         display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                         padding: '1.25rem 1.5rem',
                         backgroundColor: '#0f172a',
                         color: 'white'
                       }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                           <FileSearch size={18} color="#38bdf8" />
                           <div>
                             <div style={{ fontWeight: 900, fontSize: '0.85rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Clinical Summary Report</div>
                             <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>ID: {orderId || 'PENDING'} • {new Date().toLocaleDateString()}</div>
                           </div>
                         </div>
                         <button 
                           type="button"
                           onClick={downloadPDF}
                           style={{ 
                             backgroundColor: 'rgba(255,255,255,0.1)', 
                             border: '1px solid rgba(255,255,255,0.2)', 
                             borderRadius: '8px', 
                             padding: '0.4rem 0.8rem', 
                             color: 'white', 
                             fontSize: '0.7rem', 
                             fontWeight: 700,
                             display: 'flex',
                             alignItems: 'center',
                             gap: '0.4rem',
                             cursor: 'pointer',
                             transition: 'all 0.2s'
                           }}
                         >
                           <FileDown size={14} /> PDF PREVIEW
                         </button>
                       </div>
                      <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {Object.entries(protocolGroups).map(([id, group]) => {
                          const { name, items, patientGuide } = group;
                          const totalUnits = items.reduce((a, i) => a + i.qty, 0);
                          const weeks = Math.max(1, Math.round(totalUnits / Math.max(1, items.length)));
                          const expectedResults = patientGuide?.expectedResults;

                          return (
                            <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                              <div>
                                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.6rem' }}>
                                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>{name}</span>
                                  <span style={{ fontSize:'0.75rem', backgroundColor:'rgba(0,163,224,0.1)', color:'var(--primary)', padding:'0.25rem 0.6rem', borderRadius:'20px', fontWeight:700 }}>
                                    ~{weeks} week{weeks !== 1 ? 's' : ''} cycle
                                  </span>
                                </div>
                                {/* Timeline bar */}
                                <div style={{ display:'flex', gap:'4px', height:'6px', borderRadius:'4px', overflow:'hidden', background: '#f1f5f9' }}>
                                  {Array.from({ length: weeks }).map((_, wi) => (
                                    <div key={wi} style={{
                                      flex: 1,
                                      backgroundColor: wi < Math.ceil(weeks * 0.5) ? 'var(--primary)' : 'rgba(0,163,224,0.25)',
                                      borderRadius: '2px'
                                    }} />
                                  ))}
                                </div>
                                <div style={{ marginTop:'0.5rem', fontSize:'0.75rem', color:'var(--color-text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                  {items.map((i, idx) => {
                                    const itemResolved = enrichedCartItems.find(e => e.itemKey === i.itemKey);
                                    const displayName = itemResolved?.name || itemResolved?.namePart || i.itemKey;
                                    const displayVariant = itemResolved?.dosagePart ? ` (${itemResolved.dosagePart})` : '';
                                    return (
                                      <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        {displayName}{displayVariant}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Clinical Chart Sync */}
                              {expectedResults && (
                                <div style={{ 
                                  backgroundColor: '#f0f9ff', 
                                  padding: '1rem', 
                                  borderRadius: '12px', 
                                  border: '1px solid #e0f2fe' 
                                }}>
                                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                                    Expected Clinical Outcome
                                  </div>
                                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0c4a6e', marginBottom: '0.75rem' }}>
                                    {expectedResults.metric}
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                    {(expectedResults.observations || []).slice(0, 3).map((obs, i) => {
                                      const valMatch = obs.match(/([\d.]+)\s*(%|cm|kg|lb)/i);
                                      const val = valMatch ? parseFloat(valMatch[1]) : 50; // fallback for viz
                                      const max = 100; // simplified for review
                                      const pct = Math.min(Math.round((val / max) * 100), 100);
                                      return (
                                        <div key={i}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '2px', fontWeight: 600, color: '#0369a1' }}>
                                            <span>{obs.split(' ')[0]} {obs.split(' ')[1]}</span>
                                            <span>{obs.split(':').pop().trim()}</span>
                                          </div>
                                          <div style={{ height: '5px', backgroundColor: '#bae6fd', borderRadius: '10px', overflow: 'hidden' }}>
                                            <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: '10px' }} />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Safety / Admin Sync */}
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                {patientGuide?.safetyNotes && (
                                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '0.75rem', backgroundColor: 'var(--color-success-bg)', borderRadius: '12px', border: '1px solid #dcfce7' }}>
                                    <Shield size={14} color="var(--color-success)" style={{ marginTop: '2px' }} />
                                    <div style={{ fontSize: '0.7rem', color: '#166534', lineHeight: 1.4 }}>
                                      <span style={{ fontWeight: 800 }}>Clinical Safety:</span> Monitor {patientGuide.safetyNotes.sideEffects?.[0] || 'metabolic markers'}.
                                    </div>
                                  </div>
                                )}
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '0.75rem', backgroundColor: '#fff7ed', borderRadius: '12px', border: '1px solid #ffedd5' }}>
                                  <Zap size={14} color="#f59e0b" style={{ marginTop: '2px' }} />
                                  <div style={{ fontSize: '0.7rem', color: '#9a3412', lineHeight: 1.4 }}>
                                    <span style={{ fontWeight: 800 }}>Synergy:</span> Cross-pathway recursive optimization active.
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Prescription Upload Card */}
                  <div style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '20px',
                    padding: '1.5rem',
                    backgroundColor: 'white',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.01)',
                    marginBottom: '1rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                      <Activity size={18} color="var(--primary)" />
                      <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
                        Clinical Prescription Verification (Optional)
                      </span>
                    </div>
                    <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', margin: '0 0 1rem 0', lineHeight: '1.4' }}>
                      Upload your official research prescription to fast-track approval. Supported formats: Images (.png, .jpg) or PDFs.
                    </p>

                    <div style={{
                      border: prescriptionName ? '1px solid #cbd5e1' : '2px dashed #cbd5e1',
                      borderRadius: '12px',
                      padding: '1.25rem',
                      textAlign: 'center',
                      backgroundColor: 'var(--color-bg-app)',
                      cursor: prescriptionName ? 'default' : 'pointer',
                      position: 'relative',
                      transition: 'all 0.2s',
                      boxShadow: prescriptionName ? '0 4px 20px rgba(0,0,0,0.02)' : 'none'
                    }}
                    onClick={() => {
                      if (!prescriptionName) {
                        document.getElementById('checkout-prescription-input').click();
                      }
                    }}
                    >
                      <input 
                        type="file" 
                        id="checkout-prescription-input"
                        accept=".pdf,image/*"
                        onChange={handlePrescriptionUpload}
                        style={{ display: 'none' }}
                      />
                      {isScanningPrescription ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '1rem 0' }}>
                          <div style={{
                            width: '24px', height: '24px',
                            border: '2.5px solid rgba(0, 75, 135, 0.15)',
                            borderTopColor: 'var(--primary)',
                            borderRadius: '50%',
                            animation: 'spin 0.8s linear infinite'
                          }} />
                          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                            Extracting text & matching compounds...
                          </span>
                        </div>
                      ) : prescriptionName ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', textAlign: 'left' }}>
                          {/* File Header */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <CheckCircle2 size={18} color="var(--color-success)" />
                              <span style={{ fontSize: '0.78rem', color: 'var(--color-text-primary)', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>
                                {prescriptionName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                document.getElementById('checkout-prescription-input').click();
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--primary)',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                transition: 'all 0.2s',
                                textDecoration: 'underline'
                              }}
                              onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(0, 75, 135, 0.05)'}
                              onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                            >
                              Change File
                            </button>
                          </div>

                          {prescriptionSpecs && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                              {/* Metadata Grid */}
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: '10px',
                                backgroundColor: 'white',
                                border: '1px solid #e2e8f0',
                                borderRadius: '10px',
                                padding: '10px 14px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.01)'
                              }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  <span style={{ fontSize: '0.62rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.03em' }}>Dose Detected</span>
                                  <strong style={{ color: '#0f172a', fontSize: '0.78rem' }}>{prescriptionSpecs.dosage}</strong>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  <span style={{ fontSize: '0.62rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.03em' }}>Freq Detected</span>
                                  <strong style={{ color: '#0f172a', fontSize: '0.78rem', textTransform: 'capitalize' }}>{prescriptionSpecs.frequency}</strong>
                                </div>
                              </div>

                              {/* Section Title */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '0.2rem' }}>
                                <Sparkles size={14} color="var(--primary)" />
                                <span style={{ fontSize: '0.76rem', color: 'var(--color-text-primary)', fontWeight: 800 }}>
                                  Detected Compounds & Products
                                </span>
                              </div>

                              {/* Matches List */}
                              {prescriptionSpecs.matchedProducts && prescriptionSpecs.matchedProducts.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {prescriptionSpecs.matchedProducts.map(prod => {
                                    const isAlreadyInCart = enrichedCartItems.some(item => 
                                      item.namePart.toLowerCase() === prod.name.toLowerCase()
                                    );

                                    const variants = prod.variants || [];
                                    const selectedVariantId = prescriptionSelectedVariants[prod.id || prod.name];
                                    const activeVar = variants.find(v => (v.variantId || v.id) === selectedVariantId) || variants[0] || prod;

                                    return (
                                      <div 
                                        key={prod.id || prod.name}
                                        style={{
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px',
                                          backgroundColor: 'white',
                                          border: '1px solid #e2e8f0',
                                          borderRadius: '10px',
                                          padding: '10px 12px',
                                          boxShadow: '0 2px 6px rgba(0,0,0,0.01)',
                                          transition: 'all 0.2s'
                                        }}
                                      >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontSize: '0.78rem', fontWeight: 850, color: '#0f172a' }}>
                                              {prod.name}
                                            </span>
                                            {prod.category && (
                                              <span style={{ fontSize: '0.62rem', color: 'var(--color-text-secondary)', marginTop: '2px', fontWeight: 600 }}>
                                                {prod.category}
                                              </span>
                                            )}
                                          </div>

                                          {isAlreadyInCart ? (
                                            <div style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '4px',
                                              color: 'var(--color-success)',
                                              backgroundColor: '#ecfdf5',
                                              border: '1px solid #a7f3d0',
                                              padding: '4px 8px',
                                              borderRadius: '6px',
                                              fontSize: '0.68rem',
                                              fontWeight: 800
                                            }}>
                                              <Check size={12} strokeWidth={3} />
                                              <span>In Order</span>
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const addDose = activeVar.dosage || activeVar.strength || activeVar.size;
                                                updateCart({
                                                  name: prod.name,
                                                  dosage: addDose
                                                }, 1);
                                              }}
                                              style={{
                                                backgroundColor: 'var(--primary)',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                padding: '5px 12px',
                                                fontSize: '0.68rem',
                                                fontWeight: 800,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                                boxShadow: '0 2px 6px rgba(0, 75, 135, 0.15)'
                                              }}
                                              onMouseEnter={(e) => {
                                                e.target.style.backgroundColor = '#003a6a';
                                                e.target.style.transform = 'translateY(-1px)';
                                              }}
                                              onMouseLeave={(e) => {
                                                e.target.style.backgroundColor = 'var(--primary)';
                                                e.target.style.transform = 'none';
                                              }}
                                            >
                                              + Add to Order
                                            </button>
                                          )}
                                        </div>

                                        {!isAlreadyInCart && variants.length > 0 && (
                                          <div style={{ 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            gap: '8px', 
                                            borderTop: '1px solid #f1f5f9', 
                                            paddingTop: '8px', 
                                            marginTop: '2px' 
                                          }}>
                                            <span style={{ fontSize: '0.66rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Select Dosage:</span>
                                            <select
                                              value={selectedVariantId || ''}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setPrescriptionSelectedVariants(prev => ({
                                                  ...prev,
                                                  [prod.id || prod.name]: val
                                                }));
                                              }}
                                              onClick={(e) => e.stopPropagation()}
                                              style={{
                                                fontSize: '0.68rem',
                                                padding: '3px 8px',
                                                borderRadius: '6px',
                                                border: '1px solid #cbd5e1',
                                                backgroundColor: 'white',
                                                color: 'var(--color-text-primary)',
                                                fontWeight: 600,
                                                outline: 'none',
                                                flex: 1,
                                                cursor: 'pointer'
                                              }}
                                            >
                                              {variants.map(v => (
                                                <option key={v.variantId || v.id} value={v.variantId || v.id}>
                                                  {v.dosage || v.strength || v.size || 'Default'} — {v.price} {region === 'EU' ? '€' : '$'}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}

                                  {/* Add All Missing Button */}
                                  {prescriptionSpecs.matchedProducts.some(prod => 
                                    !enrichedCartItems.some(item => item.namePart.toLowerCase() === prod.name.toLowerCase())
                                  ) && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        prescriptionSpecs.matchedProducts.forEach(prod => {
                                          const isAlreadyInCart = enrichedCartItems.some(item => 
                                            item.namePart.toLowerCase() === prod.name.toLowerCase()
                                          );
                                          if (!isAlreadyInCart) {
                                            const variants = prod.variants || [];
                                            const selectedVariantId = prescriptionSelectedVariants[prod.id || prod.name];
                                            const activeVar = variants.find(v => (v.variantId || v.id) === selectedVariantId) || variants[0] || prod;
                                            const addDose = activeVar.dosage || activeVar.strength || activeVar.size;
                                            updateCart({
                                              name: prod.name,
                                              dosage: addDose
                                            }, 1);
                                          }
                                        });
                                      }}
                                      style={{
                                        width: '100%',
                                        background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '9px',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                        marginTop: '6px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px',
                                        boxShadow: '0 4px 14px rgba(14, 165, 233, 0.2)',
                                        transition: 'all 0.2s'
                                      }}
                                      onMouseEnter={(e) => {
                                        e.target.style.transform = 'translateY(-1px)';
                                        e.target.style.boxShadow = '0 6px 18px rgba(14, 165, 233, 0.3)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.target.style.transform = 'none';
                                        e.target.style.boxShadow = '0 4px 14px rgba(14, 165, 233, 0.2)';
                                      }}
                                    >
                                      <Zap size={14} fill="white" color="white" />
                                      Add All Detected Compounds to Order
                                    </button>
                                  )}

                                  {/* Recommended Reconstitution Supplies */}
                                  {(() => {
                                    const accessories = (products || []).filter(p => p && p.name && (
                                      p.name.toLowerCase().includes('water') || 
                                      p.name.toLowerCase().includes('bacteriostatic') || 
                                      p.name.toLowerCase().includes('syringe') || 
                                      p.name.toLowerCase().includes('insulin')
                                    )).slice(0, 2);

                                    if (accessories.length === 0) return null;

                                    return (
                                      <div style={{
                                        borderTop: '1px dashed #cbd5e1',
                                        paddingTop: '0.85rem',
                                        marginTop: '0.65rem'
                                      }}>
                                        <span style={{ 
                                          fontSize: '0.66rem', 
                                          color: 'var(--color-text-secondary)', 
                                          fontWeight: 800, 
                                          textTransform: 'uppercase', 
                                          letterSpacing: '0.03em',
                                          display: 'block',
                                          marginBottom: '6px'
                                        }}>
                                          📦 Reconstitution & Injection Supplies
                                        </span>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                          {accessories.map(acc => {
                                            const isAlreadyInCart = enrichedCartItems.some(item => 
                                              item.namePart.toLowerCase() === acc.name.toLowerCase()
                                            );

                                            return (
                                              <div 
                                                key={acc.id || acc.name}
                                                style={{
                                                  display: 'flex',
                                                  alignItems: 'center',
                                                  justifyContent: 'space-between',
                                                  padding: '6px 10px',
                                                  backgroundColor: 'rgba(0, 75, 135, 0.02)',
                                                  border: '1px solid rgba(0, 75, 135, 0.05)',
                                                  borderRadius: '8px',
                                                  fontSize: '0.7rem'
                                                }}
                                              >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                  <span>{acc.name.toLowerCase().includes('water') ? '💧' : '💉'}</span>
                                                  <span style={{ color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                                                    {acc.name}
                                                  </span>
                                                </div>

                                                {isAlreadyInCart ? (
                                                  <span style={{
                                                    fontSize: '0.64rem',
                                                    color: 'var(--color-success)',
                                                    fontWeight: 800,
                                                    padding: '2px 6px',
                                                    backgroundColor: '#ecfdf5',
                                                    borderRadius: '4px'
                                                  }}>
                                                    ✓ Bundled
                                                  </span>
                                                ) : (
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      updateCart({
                                                        name: acc.name,
                                                        dosage: acc.variants?.[0]?.dosage || acc.variants?.[0]?.size || null
                                                      }, 1);
                                                    }}
                                                    style={{
                                                      backgroundColor: 'white',
                                                      color: 'var(--primary)',
                                                      border: '1px solid var(--primary)',
                                                      borderRadius: '6px',
                                                      padding: '2px 8px',
                                                      fontSize: '0.64rem',
                                                      fontWeight: 800,
                                                      cursor: 'pointer',
                                                      transition: 'all 0.2s'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                      e.target.style.backgroundColor = 'var(--primary)';
                                                      e.target.style.color = 'white';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                      e.target.style.backgroundColor = 'white';
                                                      e.target.style.color = 'var(--primary)';
                                                    }}
                                                  >
                                                    + Bundle
                                                  </button>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              ) : (
                                <div style={{ 
                                  fontSize: '0.7rem', 
                                  color: 'var(--color-text-secondary)', 
                                  fontStyle: 'italic', 
                                  textAlign: 'center', 
                                  padding: '12px', 
                                  backgroundColor: '#f1f5f9', 
                                  borderRadius: '8px', 
                                  border: '1px solid #e2e8f0',
                                  fontWeight: 600
                                }}>
                                  No matching catalog products detected in the document text.
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', padding: '0.5rem 0' }}>
                          <FileSearch size={24} color="var(--color-text-secondary)" />
                          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                            Click to select or drag document here
                          </span>
                          <span style={{ fontSize: '0.68rem', color: 'var(--color-text-tertiary)' }}>
                            PDF, PNG, JPG up to 10MB
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                    <PaymentSection formData={formData} set={set} isProfessional={isProfessional} />

                  <div className="co-cta-row" style={{ marginTop: '2rem' }}>
                    <button type="button" className="co-btn-back" onClick={goBack}>← Back</button>
                    <button type="submit" className="co-btn-next" disabled={isSubmitting} style={{
                      background: 'linear-gradient(135deg, var(--primary) 0%, #0ea5e9 100%)',
                      boxShadow: '0 8px 25px rgba(0, 75, 135, 0.2)'
                    }}>
                      {isSubmitting ? 'Processing…' : <><span>Confirm Request</span><Send size={18} /></>}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* ── RIGHT: Sticky sidebar (desktop) ─────────────────────── */}
          <div className="co-sidebar">
            <div className="co-summary-secure">
              <ShieldCheck size={16} strokeWidth={2} /> Secure &amp; Encrypted Process
            </div>
            <div className="co-summary-card">
              <div className="co-summary-title">Order Summary — {totalItems} item{totalItems !== 1 ? 's' : ''}</div>
              <OrderSummary enrichedCartItems={enrichedCartItems} cartMetadata={cartMetadata} protocolGroups={protocolGroups} checkoutTotals={checkoutTotals} updateCart={updateCart} />
            </div>
          </div>

        </div>{/* end co-grid */}
      </div>{/* end co-inner */}
      {/* ── Mobile: Bottom-sheet summary ──────────────────────────────── */}
      {!isDone && (
        <div className="co-mobile-sheet">
          <button type="button" className="co-sheet-toggle" onClick={() => setMobileSummaryOpen(o => !o)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-success)' }} />
              <span>Order Summary — {checkoutTotals.display}</span>
            </div>
            <motion.div animate={{ rotate: mobileSummaryOpen ? 180 : 0 }}>
              <ChevronDown size={18} />
            </motion.div>
          </button>
          <AnimatePresence>
            {mobileSummaryOpen && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="co-sheet-body"
              >
                <OrderSummary enrichedCartItems={enrichedCartItems} cartMetadata={cartMetadata} protocolGroups={protocolGroups} checkoutTotals={checkoutTotals} updateCart={updateCart} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {/* ── Mobile: Floating Action Bar (glassmorphism) ───────────────── */}
      <div className="co-fab">
        {!isDone ? (
          <>
            <div className="co-fab-progress">
              <div className="co-fab-progress-bar" style={{ width: `${(step / 3) * 100}%` }} />
            </div>
            <div className="co-fab-inner">
              {step > 1 && (
                <button type="button" className="co-fab-back" onClick={goBack} aria-label="Go back">
                  <ArrowLeft size={22} />
                </button>
              )}
              {step < 3 ? (
                <button type="button" className="co-fab-btn" onClick={goNext}>
                  Continue <ChevronRight size={18} />
                </button>
              ) : (
                <button type="submit" form="checkout-form" className="co-fab-btn" disabled={isSubmitting}>
                  {isSubmitting ? 'Processing…' : <><span>Confirm Request</span><Send size={18} /></>}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="co-fab-inner">
            <button type="button" className="co-fab-btn" onClick={() => { window.location.href = '/patient/orders'; }} style={{ background: 'var(--color-text-primary)' }}>
              <span>View My Orders</span>
              <ArrowLeft size={18} strokeWidth={2.5} style={{ transform: 'rotate(180deg)' }} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}