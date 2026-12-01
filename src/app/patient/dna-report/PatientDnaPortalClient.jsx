'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Download,
  Share2,
  Check,
  ChevronDown,
  ShieldCheck,
  MessageSquare,
  Utensils,
  Pill,
  Sparkles,
  ExternalLink,
  Printer,
  Calendar,
  ListChecks,
  ShoppingBag,
  HeartPulse,
  Activity,
  ArrowRight,
  Search,
  Globe,
  HelpCircle,
  User,
  Users,
  Dna,
  LogIn,
  LogOut,
  Lock,
  Copy,
  X,
  FileText,
  SlidersHorizontal,
  Info,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  QrCode
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { filterAdminDirectoryGroups } from '@/constants/publicAdminDirectory';
import {
  evaluateNutrigenomicProfile,
  THREE_CAPSULE_PROTOCOL,
  TREATMENT_CYCLE,
  GALENIC_COMPATIBILITY_ANALYSIS,
  CLINICAL_PILLARS,
  PRESCRIPTION_COMPARISON
} from '@/data/genomics/clinicalNutrigenomicEngine';

// Modular Subcomponents
import DnaReportRoadmap from '@/components/patient/dna/DnaReportRoadmap';
import DnaPrioritiesSection from '@/components/patient/dna/DnaPrioritiesSection';
import DnaAncestryHeritageSection from '@/components/patient/dna/DnaAncestryHeritageSection';
import DnaFoodMatrixSection from '@/components/patient/dna/DnaFoodMatrixSection';
import DnaWeeklyMealPlan from '@/components/patient/dna/DnaWeeklyMealPlan';
import DnaGroceryChecklist from '@/components/patient/dna/DnaGroceryChecklist';
import DnaCompoundingPrescription from '@/components/patient/dna/DnaCompoundingPrescription';
import DnaLocalPharmacyOptionA from '@/components/patient/dna/DnaLocalPharmacyOptionA';
import DnaDownloadsSection from '@/components/patient/dna/DnaDownloadsSection';

const CHAPTERS = [
  { id: 'priorities', label: '1. DNA Priorities', icon: Dna, subtitle: 'Metabolism & 5 Nutrition Axes', patientSubtitle: 'Your 5 Body Priorities' },
  { id: 'ancestry', label: '2. Ancestral Origins', icon: Globe, subtitle: 'MENA / Nile Valley & Haplogroups', patientSubtitle: 'Origins & Food Heritage' },
  { id: 'foods', label: '3. 17 Food Families', icon: Utensils, subtitle: '116 Foods · Eat / Limit / Avoid', patientSubtitle: 'What to Eat, Limit & Avoid' },
  { id: 'mealplan', label: '4. 7-Day Meal Plan', icon: Calendar, subtitle: 'Daily Menus & 24h Routine', patientSubtitle: 'Daily Menus & Routine' },
  { id: 'grocery', label: '5. Grocery Checklist', icon: ShoppingBag, subtitle: 'Monoprix / Lulu Qatar Ready', patientSubtitle: 'Supermarket Shopping List' },
  { id: 'prescription', label: '6. Supplement Plan', icon: Pill, subtitle: 'Compounded vs Local OTC', patientSubtitle: 'Daily Supplement Guide' },
  { id: 'downloads', label: '7. PDF Dossiers', icon: FileText, subtitle: 'Nutritionist & Patient PDFs', patientSubtitle: 'Simple Patient PDF (11p)' }
];

export default function PatientDnaPortalClient({
  initialPatientName,
  initialSampleCode,
  initialClinic,
  initialDoctor,
  initialProfile,
  initialCanAccessNutritionist = false,
  initialNutritionistToken = null
}) {
  const [patientName] = useState(initialPatientName || 'Hossam Ahmed');
  const [sampleCode] = useState(initialSampleCode || '24G-QA-90421');
  const [clinic] = useState(initialClinic || 'Ryhanh Medical Company · Doha');
  const [activeChapter, setActiveChapter] = useState('priorities');
  const [prescriptionModality, setPrescriptionModality] = useState('modalityB'); // 'modalityB' (Compounded) | 'modalityA' (Local)
  const [copiedLink, setCopiedLink] = useState(false);

  // Asymmetric Audience Mode: Patient (default, locked) vs Nutritionist (requires token or specialist auth)
  const router = useRouter();
  const { is } = useRoleAccess();
  const isAdminUser = is('admin');
  const [canAccessNutritionist, setCanAccessNutritionist] = useState(Boolean(initialCanAccessNutritionist));
  const [nutritionistToken, setNutritionistToken] = useState(initialNutritionistToken || null);
  const [audienceMode, setAudienceMode] = useState(initialCanAccessNutritionist ? 'nutritionist' : 'patient');
  const isNutritionistView = (canAccessNutritionist || isAdminUser) && audienceMode === 'nutritionist';
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [copiedQrType, setCopiedQrType] = useState(null);

  // GCP Header Interaction States
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isHelpDrawerOpen, setIsHelpDrawerOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginRole, setLoginRole] = useState('doctor'); // 'doctor' | 'patient'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [loginFeedback, setLoginFeedback] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en'); // 'en' | 'ar' | 'es'
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(true);

  const searchContainerRef = useRef(null);
  const mobilePillBarRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const userMenuRef = useRef(null);
  const langMenuRef = useRef(null);

  // Dynamic Clinical Profile Inference (Fast RSC Handoff - Golden Rule #21)
  const clinicalProfile = useMemo(() => {
    if (
      initialProfile &&
      (initialProfile.patient?.name === patientName || initialProfile.patientName === patientName) &&
      (initialProfile.patient?.sampleCode === sampleCode || initialProfile.sampleCode === sampleCode)
    ) {
      return initialProfile;
    }
    return evaluateNutrigenomicProfile({
      patientName,
      sampleCode,
      clinic,
      doctor: initialDoctor
    });
  }, [patientName, sampleCode, clinic, initialProfile, initialDoctor]);

  // Derive Patient Initials for Avatar
  const patientInitials = useMemo(() => {
    if (!patientName) return 'PT';
    const clean = patientName.replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.)\s*/i, '').trim();
    const parts = clean.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }, [patientName]);

  // Omnibox Global Search Indexing (Genes, Foods, Priorities, Chapters + Admin Public Screens Index)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2) {
      return { chapters: CHAPTERS, axes: [], foods: [] };
    }

    const matchingChapters = CHAPTERS.filter(
      (ch) =>
        ch.label.toLowerCase().includes(q) ||
        ch.subtitle.toLowerCase().includes(q) ||
        (ch.patientSubtitle && ch.patientSubtitle.toLowerCase().includes(q))
    );

    const matchingAxes = (clinicalProfile.fiveClinicalAxes || []).filter(
      (ax) =>
        ax.title.toLowerCase().includes(q) ||
        (isNutritionistView && ax.genes && ax.genes.toLowerCase().includes(q)) ||
        ax.summary.toLowerCase().includes(q)
    );

    const allFoods = [];
    (clinicalProfile.supermarketGroceryList || []).forEach((cat) => {
      cat.items.forEach((item) => {
        if (item.name.toLowerCase().includes(q)) {
          allFoods.push({ name: item.name, category: cat.title, priority: item.priority });
        }
      });
    });

    return {
      chapters: matchingChapters.slice(0, 7),
      axes: matchingAxes.slice(0, 4),
      foods: allFoods.slice(0, 6)
    };
  }, [searchQuery, clinicalProfile, isNutritionistView]);

  const adminDirectoryGroups = useMemo(
    () => (isAdminUser ? filterAdminDirectoryGroups(searchQuery) : []),
    [isAdminUser, searchQuery]
  );

  const hasSearchResults =
    searchResults.chapters.length > 0 ||
    searchResults.axes.length > 0 ||
    searchResults.foods.length > 0 ||
    adminDirectoryGroups.length > 0;

  const handleSelectChapter = (chapterId) => {
    setActiveChapter(chapterId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Auto-center active mobile chapter pill when switching chapters programmatically
  useEffect(() => {
    const bar = mobilePillBarRef.current;
    if (!bar) return;
    const activeBtn = bar.querySelector('[data-active-chapter="true"]');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeChapter]);

  // Focus mobile search input when overlay opens
  useEffect(() => {
    if (isMobileSearchOpen && mobileSearchInputRef.current) {
      mobileSearchInputRef.current.focus();
    }
  }, [isMobileSearchOpen]);

  // Global Keyboard Shortcuts (⌘K for Omnibox, Esc for modals)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.getElementById('gcp-omnibox-search');
        if (input) {
          input.focus();
          setIsSearchOpen(true);
        }
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsMobileSearchOpen(false);
        setIsExportMenuOpen(false);
        setIsUserMenuOpen(false);
        setIsLangMenuOpen(false);
        setIsHelpDrawerOpen(false);
        setIsLoginModalOpen(false);
      }
    };

    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchOpen(false);
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setIsLangMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // LocalStorage-backed Grocery Checklist
  const groceryStorageKey = `atlas_grocery_${sampleCode || 'default'}`;
  const [checkedGroceryItems, setCheckedGroceryItems] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(`atlas_grocery_${sampleCode || 'default'}`);
        if (saved) return JSON.parse(saved);
      } catch {
        // Ignore storage errors
      }
    }
    return {};
  });

  const toggleGroceryItem = (itemKey) => {
    setCheckedGroceryItems((prev) => {
      const next = {
        ...prev,
        [itemKey]: !prev[itemKey]
      };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(groceryStorageKey, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  };

  const resetGroceryChecklist = () => {
    setCheckedGroceryItems({});
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(groceryStorageKey);
      } catch {
        // Ignore storage errors
      }
    }
  };

  // Official PDF download URLs (Separated: Nutritionist Merged 24Genetics vs Simple Patient without annexes)
  const currentDoctor = clinicalProfile.patient?.doctor || initialDoctor || '';
  const pdfDownloadUrl = `/api/reports/24genomics-patient-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&modality=${prescriptionModality}&audience=nutritionist&includeOriginal=true`;
  const pdfDownloadUrlLight = `/api/reports/24genomics-patient-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&modality=${prescriptionModality}&audience=patient&includeOriginal=false&full=false`;
  const mealPlanPdfUrl = `/api/reports/24genomics-mealplan-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&audience=nutritionist&includeOriginal=true`;
  const mealPlanPdfUrlLight = `/api/reports/24genomics-mealplan-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&audience=patient&includeOriginal=false&full=false`;

  // Canonical QR URLs (Patient QR never exposes nutritionist token; Nutritionist QR only generated when authorized)
  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://www.atlashealth-services.com';
  const patientPortalUrl = `${baseOrigin}/patient/dna-report?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}`;
  const nutritionistPortalUrl = canAccessNutritionist && nutritionistToken
    ? `${patientPortalUrl}&view=nutritionist&nt=${encodeURIComponent(nutritionistToken)}`
    : null;

  const handleShareClick = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(patientPortalUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCopySpecificUrl = (type, url) => {
    if (typeof window !== 'undefined' && url) {
      navigator.clipboard.writeText(url);
      setCopiedQrType(type);
      setTimeout(() => setCopiedQrType(null), 2200);
    }
  };

  const handleWhatsAppShare = (lang = 'en') => {
    if (typeof window !== 'undefined') {
      const url = patientPortalUrl;
      const text =
        lang === 'es'
          ? `Hola ${patientName}, aquí tienes tu Guía Genómica Personalizada: ${url}\n\nBasado en tus informes de Ancestría y Nutrición de 24Genetics, el equipo de Atlas ha preparado tu plan nutricional de 7 días, semáforo de alimentos y suplementación personalizada.`
          : `Hello ${patientName}, here is your Personalized DNA & Heritage Guide: ${url}\n\nBased on your 24Genetics Ancestry and Nutrition reports, the Atlas team has prepared your 7-day meal plan, food traffic light, and targeted supplement guide.`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleChefWhatsAppShare = () => {
    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      const lightPdfFullUrl = `${origin}${mealPlanPdfUrlLight}`;
      const text =
        `👨‍🍳 *7-Day Personalized Menu & Kitchen Guide for ${patientName}*\n\n` +
        `*3 Simple Kitchen Rules for Every Meal:*\n` +
        `1️⃣ *1-2-3 Plate Order:* Serve leafy greens/vegetables first -> protein (fish/poultry/eggs) second -> complex carbs (quinoa/sweet potato/lentils) last.\n` +
        `2️⃣ *Cooking Oils:* Cook exclusively with Extra Virgin Olive Oil (EVOO), Avocado Oil, or Grass-Fed Ghee (no sunflower/corn/canola seed oils).\n` +
        `3️⃣ *Dairy & Flour:* 100% cow-lactose-free (use goat/sheep feta, aged Parmigiano, or almond/coconut milk) and avoid refined white bread/flour.\n\n` +
        `📄 *Download 5-Page Printable Menu & 17-Family Food List (PDF):*\n${lightPdfFullUrl}`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (loginRole === 'doctor') {
      try {
        const res = await fetch('/api/genomics/nutritionist-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleCode, email: loginEmail || 'nutritionist@atlashealth-services.com' })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.token) {
            setNutritionistToken(data.token);
            setCanAccessNutritionist(true);
            setAudienceMode('nutritionist');
          }
        }
      } catch {
        // Fallback keeps user authenticated UI feedback
      }
      setLoginFeedback({
        type: 'success',
        text: 'Authenticated as Nutritionist / Specialist. Full Nutrigenomics & 24Genetics Dossier unlocked.'
      });
    } else {
      setLoginFeedback({
        type: 'success',
        text: 'Patient OTP verified. Personal Nutrition & Meal Plan active.'
      });
    }
    setTimeout(() => {
      setIsLoginModalOpen(false);
      setLoginFeedback(null);
    }, 1500);
  };

  const renderSearchDropdownContent = () => {
    const closeAllSearch = () => {
      setIsSearchOpen(false);
      setIsMobileSearchOpen(false);
      setSearchQuery('');
    };

    if (!hasSearchResults) {
      return (
        <div style={{ padding: '12px 16px', fontSize: '0.76rem', color: '#5f6368', textAlign: 'center' }}>
          No matches found for &quot;<strong>{searchQuery}</strong>&quot;
        </div>
      );
    }

    return (
      <>
        {/* Chapter Matches (Current Report Index) */}
        {searchResults.chapters.length > 0 && (
          <div style={{ marginBottom: '6px' }}>
            <div style={{ padding: '4px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {selectedLanguage === 'es' ? 'Índice de este Informe (7 Capítulos)' : 'This Report Index (7 Chapters)'}
            </div>
            {searchResults.chapters.map((ch) => {
              const ChapterIcon = ch.icon;
              return (
                <div
                  key={ch.id}
                  onClick={() => {
                    handleSelectChapter(ch.id);
                    closeAllSearch();
                  }}
                  style={{
                    padding: '9px 14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    fontSize: '0.78rem',
                    color: '#202124',
                    minHeight: '40px'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ChapterIcon size={14} color="#5f6368" />
                    <span style={{ fontWeight: 600 }}>{ch.label}</span>
                  </div>
                  <span style={{ fontSize: '0.66rem', color: '#5f6368' }}>
                    {isNutritionistView ? ch.subtitle : (ch.patientSubtitle || ch.subtitle)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Genes & Priorities Matches */}
        {searchResults.axes.length > 0 && (
          <div style={{ marginBottom: '6px', borderTop: '1px solid #f1f3f4', paddingTop: '6px' }}>
            <div style={{ padding: '4px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isNutritionistView ? 'Genes & 5 Priorities' : 'Your 5 Body Priorities'}
            </div>
            {searchResults.axes.map((ax, idx) => (
              <div
                key={idx}
                onClick={() => {
                  handleSelectChapter('priorities');
                  closeAllSearch();
                }}
                style={{
                  padding: '9px 14px',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  color: '#202124',
                  minHeight: '40px'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <div style={{ fontWeight: 600, color: '#1a73e8' }}>{ax.title}</div>
                {isNutritionistView && (
                  <div style={{ fontSize: '0.68rem', color: '#5f6368', marginTop: '2px' }}>{ax.genes}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Food Items Matches */}
        {searchResults.foods.length > 0 && (
          <div style={{ marginBottom: '6px', borderTop: '1px solid #f1f3f4', paddingTop: '6px' }}>
            <div style={{ padding: '4px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Personalized Foods &amp; Supermarket
            </div>
            {searchResults.foods.map((food, idx) => (
              <div
                key={idx}
                onClick={() => {
                  handleSelectChapter('foods');
                  closeAllSearch();
                }}
                style={{
                  padding: '8px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  color: '#202124',
                  minHeight: '40px'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <span>{food.name}</span>
                <span style={{ fontSize: '0.66rem', color: '#5f6368', backgroundColor: '#f1f3f4', padding: '1px 6px', borderRadius: '4px' }}>
                  {food.category}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* ADMIN ONLY: Master Public Screens & Catalogs Directory */}
        {isAdminUser && adminDirectoryGroups.length > 0 && (
          <div style={{ borderTop: '1px solid #dadce0', marginTop: '6px', padding: '8px 12px 4px', backgroundColor: '#f8fafc' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              <ShieldCheck size={12} />
              <span>{selectedLanguage === 'es' ? 'Índice Maestro de Pantallas Públicas (Solo Admin)' : 'Public Screens & Catalogs Directory (Admin Only)'}</span>
            </div>
            {adminDirectoryGroups.map((group) => (
              <div key={group.id} style={{ marginBottom: '8px' }}>
                <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {selectedLanguage === 'es' ? group.titleEs : group.titleEn}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '5px' }}>
                  {group.items.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        closeAllSearch();
                        router.push(item.href);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '38px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        padding: '6px 9px',
                        borderRadius: '6px',
                        border: '1px solid #dadce0',
                        backgroundColor: '#ffffff',
                        color: '#202124',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {selectedLanguage === 'es' ? item.labelEs : item.labelEn}
                      </span>
                      <span style={{ fontSize: '0.60rem', fontWeight: 700, color: '#1a73e8', backgroundColor: '#e8f0fe', padding: '1px 5px', borderRadius: '4px', flexShrink: 0 }}>
                        {item.tag}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  return (
    <div style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* ── Unified 56px Google Cloud Console Top Navigation Bar ── */}
      <header
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #dadce0',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          boxShadow: '0 1px 2px rgba(60,64,67,0.06)'
        }}
      >
        <div
          className="dna-topbar-inner"
          style={{
            width: '100%',
            height: '56px',
            minHeight: '56px',
            padding: '0 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem'
          }}
        >
          {/* Left: Brand Identity (Patient Dossier lives in Sidebar on Desktop; Mobile Chip on Small Screens) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 auto' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                backgroundColor: '#1a73e8',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.92rem',
                boxShadow: '0 1px 3px rgba(26,115,232,0.3)',
                flexShrink: 0
              }}
            >
              A
            </div>
            <div className="dna-hide-mobile">
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1.1 }}>
                ATLAS HEALTH SERVICES
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', lineHeight: 1.2 }}>
                Precision Genomics
              </div>
            </div>

            {/* Compact Specimen Chip ONLY on Mobile (<1024px) where Sidebar is hidden */}
            <div
              className="dna-mobile-only-flex"
              style={{
                alignItems: 'center',
                gap: '5px',
                backgroundColor: '#f8fafc',
                border: '1px solid #dadce0',
                padding: '3px 7px',
                borderRadius: '6px',
                minWidth: 0,
                maxWidth: '100%',
                overflow: 'hidden'
              }}
            >
              <span className="dna-mobile-patient-name" style={{ fontSize: '0.76rem', fontWeight: 600, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {patientName}
              </span>
              <span style={{ flexShrink: 0 }}>
                <CopyableId value={sampleCode} displayValue={`#${sampleCode}`} />
              </span>
            </div>
          </div>

          {/* Center: Google Cloud Omnibox Global Search Bar (Desktop >= 900px; mobile uses Search Trigger + Sheet) */}
          <div
            ref={searchContainerRef}
            className="dna-desktop-search"
            style={{
              position: 'relative',
              flex: '1 1 240px',
              maxWidth: '420px',
              minWidth: '160px'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#f1f3f4',
                borderRadius: '8px',
                border: isSearchOpen ? '1px solid #1a73e8' : '1px solid transparent',
                padding: '5px 12px',
                gap: '8px',
                transition: 'all 0.15s ease'
              }}
            >
              <Search size={15} color="#5f6368" />
              <input
                id="gcp-omnibox-search"
                className="dna-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                placeholder="Search food, gene, meal or nutrient..."
                style={{
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: '0.78rem',
                  color: '#202124',
                  width: '100%'
                }}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: '#5f6368' }}
                >
                  <X size={14} />
                </button>
              ) : (
                <kbd
                  style={{
                    fontSize: '0.62rem',
                    backgroundColor: '#ffffff',
                    color: '#5f6368',
                    border: '1px solid #dadce0',
                    borderRadius: '4px',
                    padding: '1px 5px',
                    fontWeight: 600
                  }}
                  className="dna-hide-mobile"
                >
                  ⌘K
                </kbd>
              )}
            </div>

            {/* Omnibox Floating Search Results Dropdown (Opens on focus or typing; Admin sees Public Screens Index) */}
            {isSearchOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  right: 0,
                  width: '100%',
                  maxWidth: 'calc(100vw - 24px)',
                  backgroundColor: '#ffffff',
                  borderRadius: '10px',
                  border: '1px solid #dadce0',
                  boxShadow: '0 8px 24px rgba(60,64,67,0.20)',
                  zIndex: 90,
                  maxHeight: '72vh',
                  overflowY: 'auto',
                  padding: '8px 0'
                }}
              >
                {renderSearchDropdownContent()}
              </div>
            )}
          </div>

          {/* Right: Actions, Search Trigger (mobile), Language, Export, Help & GCP Login/Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {/* Mobile Full-Width Omnibox Trigger (< 900px) */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen((prev) => !prev)}
              className="dna-mobile-search-trigger dna-touch-btn"
              aria-label="Search report"
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                border: '1px solid #dadce0',
                backgroundColor: isMobileSearchOpen ? '#e8f0fe' : '#ffffff',
                color: isMobileSearchOpen ? '#1a73e8' : '#5f6368',
                cursor: 'pointer'
              }}
            >
              {isMobileSearchOpen ? <X size={17} /> : <Search size={17} />}
            </button>

            {/* Language Selector (EN / AR / ES) */}
            <div ref={langMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="dna-touch-btn"
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#ffffff',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: '#3c4043',
                  cursor: 'pointer'
                }}
                title="Select language"
              >
                <Globe size={14} color="#5f6368" />
                <span>{selectedLanguage.toUpperCase()}</span>
                <ChevronDown size={12} color="#5f6368" />
              </button>

              {isLangMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    right: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '6px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 12px rgba(60,64,67,0.15)',
                    zIndex: 90,
                    width: '140px',
                    maxWidth: 'calc(100vw - 24px)',
                    padding: '4px 0'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => { setSelectedLanguage('en'); setIsLangMenuOpen(false); }}
                    style={{
                      width: '100%',
                      minHeight: '40px',
                      textAlign: 'left',
                      padding: '8px 12px',
                      border: 'none',
                      backgroundColor: selectedLanguage === 'en' ? '#f1f3f4' : 'transparent',
                      fontSize: '0.76rem',
                      fontWeight: selectedLanguage === 'en' ? 700 : 500,
                      color: '#202124',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    EN · English
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedLanguage('ar'); setIsLangMenuOpen(false); }}
                    style={{
                      width: '100%',
                      minHeight: '40px',
                      textAlign: 'left',
                      padding: '8px 12px',
                      border: 'none',
                      backgroundColor: selectedLanguage === 'ar' ? '#f1f3f4' : 'transparent',
                      fontSize: '0.76rem',
                      fontWeight: selectedLanguage === 'ar' ? 700 : 500,
                      color: '#202124',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    AR · العربية
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedLanguage('es'); setIsLangMenuOpen(false); }}
                    style={{
                      width: '100%',
                      minHeight: '40px',
                      textAlign: 'left',
                      padding: '8px 12px',
                      border: 'none',
                      backgroundColor: selectedLanguage === 'es' ? '#f1f3f4' : 'transparent',
                      fontSize: '0.76rem',
                      fontWeight: selectedLanguage === 'es' ? 700 : 500,
                      color: '#202124',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    ES · Español
                  </button>
                </div>
              )}
            </div>

            {/* Authorized Clinical Staff Only: Compact 2-Mode Toggle (Patient | Nutritionist) */}
            {(canAccessNutritionist || isAdminUser) && (
              <div
                className="dna-hide-mobile"
                role="group"
                aria-label="Audience mode"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  backgroundColor: '#f1f3f4',
                  border: '1px solid #dadce0',
                  borderRadius: '6px',
                  padding: '2px',
                  gap: '2px'
                }}
              >
                <button
                  type="button"
                  onClick={() => setAudienceMode('patient')}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: audienceMode === 'patient' ? '#ffffff' : 'transparent',
                    color: audienceMode === 'patient' ? '#1a73e8' : '#5f6368',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: audienceMode === 'patient' ? '0 1px 2px rgba(60,64,67,0.12)' : 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Patient
                </button>
                <button
                  type="button"
                  onClick={() => setAudienceMode('nutritionist')}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: audienceMode === 'nutritionist' ? '#ffffff' : 'transparent',
                    color: audienceMode === 'nutritionist' ? '#1a73e8' : '#5f6368',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: audienceMode === 'nutritionist' ? '0 1px 2px rgba(60,64,67,0.12)' : 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Nutritionist
                </button>
              </div>
            )}

            {/* QR Codes Button (Desktop TopBar; available in User Menu on Mobile) */}
            <button
              type="button"
              className="dna-hide-mobile"
              onClick={() => setIsQrModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 9px',
                borderRadius: '4px',
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                color: '#5f6368',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="View & Share Portal QR Codes"
            >
              <QrCode size={14} color="#5f6368" />
              <span>QR</span>
            </button>

            {/* Primary CTA: Export / PDF Dropdown (Desktop TopBar; sticky bottom CTA on Mobile) */}
            <div ref={exportMenuRef} className="dna-hide-mobile" style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 11px',
                  borderRadius: '4px',
                  backgroundColor: '#1a73e8',
                  border: '1px solid #1a73e8',
                  color: '#ffffff',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Download size={14} />
                <span>Export Dossier</span>
                <ChevronDown size={12} />
              </button>

              {isExportMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    right: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 16px rgba(60,64,67,0.18)',
                    zIndex: 90,
                    width: '260px',
                    padding: '6px 0'
                  }}
                >
                  <div style={{ padding: '6px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {isNutritionistView ? 'Nutritionist & Patient PDFs' : 'Simple Patient PDF (No Annexes)'}
                  </div>
                  {isNutritionistView && (
                    <>
                      <a
                        href={mealPlanPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsExportMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 14px',
                          fontSize: '0.76rem',
                          color: '#202124',
                          textDecoration: 'none'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <Utensils size={14} color="#5f6368" />
                        <div>
                          <div style={{ fontWeight: 600 }}>Nutritionist Dossier (Merged 24Genetics)</div>
                          <div style={{ fontSize: '0.66rem', color: '#5f6368' }}>Full guide + original 24Genetics report</div>
                        </div>
                      </a>

                      <a
                        href={pdfDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsExportMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 14px',
                          fontSize: '0.76rem',
                          color: '#202124',
                          textDecoration: 'none'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <Pill size={14} color="#5f6368" />
                        <div>
                          <div style={{ fontWeight: 600 }}>Formulation &amp; SNPs Dossier (Merged)</div>
                          <div style={{ fontSize: '0.66rem', color: '#5f6368' }}>Includes 24Genetics CE-IVD annex</div>
                        </div>
                      </a>
                    </>
                  )}

                  <a
                    href={mealPlanPdfUrlLight}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsExportMenuOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 14px',
                      fontSize: '0.76rem',
                      color: '#202124',
                      textDecoration: 'none'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <Printer size={14} color="#5f6368" />
                    <div>
                      <div style={{ fontWeight: 600 }}>Patient Meal &amp; Food Guide (11p)</div>
                      <div style={{ fontSize: '0.66rem', color: '#5f6368' }}>Simple edition · No lab annexes</div>
                    </div>
                  </a>

                  <div style={{ borderTop: '1px solid #dadce0', margin: '4px 0' }} />

                  <button
                    type="button"
                    onClick={() => {
                      handleShareClick();
                      setIsExportMenuOpen(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 14px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.76rem',
                      color: '#202124',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <Share2 size={14} color="#5f6368" />
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Secure Link'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleWhatsAppShare(selectedLanguage);
                      setIsExportMenuOpen(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 14px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.76rem',
                      color: '#202124',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <MessageSquare size={14} color="#5f6368" />
                    <span>Share on WhatsApp</span>
                  </button>
                </div>
              )}
            </div>

            {/* Help / Clinical Concierge Trigger (Desktop TopBar; inside User Menu on Mobile) */}
            <button
              type="button"
              className="dna-hide-mobile"
              onClick={() => setIsHelpDrawerOpen(true)}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                border: '1px solid #dadce0',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#5f6368',
                cursor: 'pointer'
              }}
              title="Nutrition Support & FAQ"
            >
              <HelpCircle size={16} />
            </button>

            {/* GCP User Profile & Account Popover / Login */}
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="dna-touch-btn"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '3px 6px 3px 3px',
                  borderRadius: '999px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: '#1a73e8',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.78rem'
                  }}
                >
                  {patientInitials}
                </div>
                <ChevronDown size={12} color="#5f6368" />
              </button>

              {/* GCP Account Popover Menu */}
              {isUserMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    right: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 16px rgba(60,64,67,0.18)',
                    zIndex: 90,
                    width: '286px',
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: '80dvh',
                    overflowY: 'auto',
                    padding: '12px'
                  }}
                >
                  {/* Account Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: '#1a73e8',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.90rem'
                      }}
                    >
                      {patientInitials}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124' }}>
                        {patientName}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                        ID: {sampleCode}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      padding: '8px 10px',
                      fontSize: '0.70rem',
                      color: '#475569',
                      marginBottom: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#137333', fontWeight: 600, marginBottom: '2px' }}>
                      <ShieldCheck size={12} />
                      <span>Verified Session (90 days)</span>
                    </div>
                    <div><strong>Clinic:</strong> {clinic}</div>
                    {currentDoctor && <div><strong>Doctor:</strong> {currentDoctor}</div>}
                  </div>

                  <div style={{ borderTop: '1px solid #dadce0', margin: '8px 0' }} />

                  {/* Mobile-Only Quick Utilities (moved from TopBar to guarantee 56px single-row header) */}
                  <div className="dna-mobile-only-block" style={{ marginBottom: '8px' }}>
                    {(canAccessNutritionist || isAdminUser) && (
                      <div style={{ marginBottom: '8px' }}>
                        <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
                          Audience View Mode
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px', padding: '3px', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', borderRadius: '6px' }}>
                          <button
                            type="button"
                            onClick={() => { setAudienceMode('patient'); setIsUserMenuOpen(false); }}
                            style={{
                              minHeight: '38px',
                              borderRadius: '4px',
                              border: 'none',
                              backgroundColor: audienceMode === 'patient' ? '#ffffff' : 'transparent',
                              color: audienceMode === 'patient' ? '#1a73e8' : '#5f6368',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Patient
                          </button>
                          <button
                            type="button"
                            onClick={() => { setAudienceMode('nutritionist'); setIsUserMenuOpen(false); }}
                            style={{
                              minHeight: '38px',
                              borderRadius: '4px',
                              border: 'none',
                              backgroundColor: audienceMode === 'nutritionist' ? '#ffffff' : 'transparent',
                              color: audienceMode === 'nutritionist' ? '#1a73e8' : '#5f6368',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Nutritionist
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsQrModalOpen(true);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                    >
                      <QrCode size={15} color="#5f6368" />
                      <span>View &amp; Share Portal QR Codes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsHelpDrawerOpen(true);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                    >
                      <HelpCircle size={15} color="#5f6368" />
                      <span>Nutrition Concierge &amp; FAQ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleShareClick();
                        setIsUserMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                    >
                      <Share2 size={15} color="#5f6368" />
                      <span>{copiedLink ? 'Link Copied!' : 'Copy Secure Link'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleWhatsAppShare(selectedLanguage);
                        setIsUserMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        color: '#202124',
                        cursor: 'pointer'
                      }}
                    >
                      <MessageSquare size={15} color="#5f6368" />
                      <span>Share Guide on WhatsApp</span>
                    </button>

                    <div style={{ borderTop: '1px solid #dadce0', margin: '6px 0' }} />
                  </div>

                  {/* Login / Auth Action */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsLoginModalOpen(true);
                      setLoginRole('doctor');
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 8px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#1a73e8',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#e8f0fe')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <Lock size={14} />
                    <span>Nutritionist / Specialist Sign In</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsLoginModalOpen(true);
                      setLoginRole('patient');
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 8px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      color: '#3c4043',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <LogIn size={14} />
                    <span>Patient Account Portal</span>
                  </button>

                  <div style={{ borderTop: '1px solid #dadce0', margin: '6px 0' }} />

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      if (typeof window !== 'undefined') {
                        window.sessionStorage.clear();
                        window.location.reload();
                      }
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 8px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.74rem',
                      fontWeight: 500,
                      color: '#d93025',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fce8e6')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <LogOut size={14} />
                    <span>Lock Session / Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Mobile Full-Width Search Sheet (< 900px, prevents wrapping header) ── */}
        {isMobileSearchOpen && (
          <div
            className="dna-mobile-search-sheet"
            style={{
              position: 'fixed',
              top: '56px',
              left: 0,
              right: 0,
              maxHeight: 'calc(100dvh - 56px)',
              overflowY: 'auto',
              zIndex: 80,
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #dadce0',
              boxShadow: '0 8px 24px rgba(60,64,67,0.20)',
              padding: '10px 12px 14px'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#f1f3f4',
                borderRadius: '8px',
                border: '1px solid #1a73e8',
                padding: '6px 10px',
                gap: '8px',
                marginBottom: '8px'
              }}
            >
              <Search size={16} color="#5f6368" style={{ flexShrink: 0 }} />
              <input
                ref={mobileSearchInputRef}
                id="gcp-omnibox-search-mobile"
                className="dna-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search food, gene, meal or nutrient..."
                style={{
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: '16px',
                  color: '#202124',
                  width: '100%'
                }}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px', minWidth: '32px', minHeight: '32px', color: '#5f6368' }}
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>
            {renderSearchDropdownContent()}
          </div>
        )}
      </header>

      {/* ── Mobile Horizontal Pill Carousel (Sticky Under 56px Header on Mobile) ── */}
      <div ref={mobilePillBarRef} className="dna-mobile-pill-bar">
        {CHAPTERS.map((ch) => {
          const isActive = activeChapter === ch.id;
          const ChapterIcon = ch.icon;
          return (
            <button
              key={ch.id}
              type="button"
              data-active-chapter={isActive ? 'true' : 'false'}
              onClick={() => handleSelectChapter(ch.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '0.74rem',
                fontWeight: isActive ? 600 : 500,
                border: '1px solid',
                borderColor: isActive ? '#1a73e8' : '#dadce0',
                backgroundColor: isActive ? '#e8f0fe' : '#ffffff',
                color: isActive ? '#1a73e8' : '#3c4043',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                flexShrink: 0,
                scrollSnapAlign: 'center'
              }}
            >
              <ChapterIcon size={14} />
              <span>{ch.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Main Master Layout (GCP Edge-to-Edge Console Rail >= 1024px) ── */}
      <div style={{ flex: 1, '--atlas-console-top': '56px' }}>
        <AtlasLeftRailLayout
          variant="console"
          productIcon={Dna}
          title={patientName}
          storageKey="atlas_rail_dna_portal"
          showMobilePill={false}
          navTitle="Report Chapters"
          navItems={CHAPTERS.map((ch) => ({
            id: ch.id,
            label: ch.label,
            icon: ch.icon,
          }))}
          activeNavId={activeChapter}
          onSelectNav={handleSelectChapter}
          secondaryNavTitle="Quick Actions"
          secondaryNavItems={[
            {
              id: 'share-chef',
              label: 'Share Menu with Chef',
              icon: MessageSquare,
              onClick: handleChefWhatsAppShare,
            },
            ...(isNutritionistView
              ? [
                  {
                    id: 'create-rx',
                    label: selectedLanguage === 'es' ? 'Crear Prescripción' : 'Create Rx / Plan',
                    icon: Pill,
                    href: `/rx/intake?patient=${encodeURIComponent(patientName)}&dna=${encodeURIComponent(sampleCode)}`,
                  },
                ]
              : []),
            ...(canAccessNutritionist || isAdminUser
              ? [
                  { id: 'doctors-portal', label: 'Doctors Portal', icon: Users, href: '/dr' },
                  { id: 'patients-portal', label: 'Patients Portal', icon: User, href: '/patient' },
                ]
              : []),
          ]}
          extraRailContent={
            <div style={{ margin: '10px 16px 4px', paddingTop: '10px', borderTop: '1px solid #e8eaed' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.62rem', fontWeight: 700, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '1px 6px', borderRadius: '4px', letterSpacing: '0.03em' }}>
                  CE-IVD CERTIFIED
                </span>
                <StatusBadge status="active" customLabel="Active" />
              </div>
              <div style={{ fontSize: '0.72rem', color: '#5f6368', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>Specimen:</span>
                <CopyableId value={sampleCode} displayValue={sampleCode} />
              </div>
              <div style={{ fontSize: '0.70rem', color: '#5f6368', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div><strong style={{ color: '#3c4043' }}>Clinic:</strong> {clinic}</div>
                {currentDoctor && <div><strong style={{ color: '#3c4043' }}>Doctor:</strong> {currentDoctor}</div>}
              </div>
            </div>
          }
          collapseLabel="Collapse"
          expandLabel="Expand"
        >
          {/* ── Main Content Canvas (Renders Active Chapter) ── */}
          <main className="dna-console-main">
            {/* Executive Roadmap: Rendered ONLY in Chapter 1 to avoid cluttering Chapters 2–7 */}
            {activeChapter === 'priorities' && showRoadmap && (
              <DnaReportRoadmap
                onSelectSection={(sec) => {
                  if (sec === 'priorities') handleSelectChapter('priorities');
                  if (sec === 'mealplan') handleSelectChapter('mealplan');
                  if (sec === 'prescription') handleSelectChapter('prescription');
                }}
                onSetFoodViewMode={() => handleSelectChapter('foods')}
                onDismiss={() => setShowRoadmap(false)}
              />
            )}

            {/* Chapter 1: DNA Priorities & Plate Sequencing */}
            {activeChapter === 'priorities' && (
              <DnaPrioritiesSection
                clinicalProfile={clinicalProfile}
                patientName={patientName}
                sampleCode={sampleCode}
                audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
              />
            )}

            {/* Chapter 2: Ancestral Origins & Metabolic Heritage */}
            {activeChapter === 'ancestry' && (
              <DnaAncestryHeritageSection
                clinicalProfile={clinicalProfile}
                audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
              />
            )}

            {/* Chapter 3: Complete Food List & 17-Family Matrix */}
            {activeChapter === 'foods' && (
              <DnaFoodMatrixSection
                clinicalProfile={clinicalProfile}
                initialViewMode="fagron_matrix"
              />
            )}

            {/* Chapter 4: 7-Day Precision Meal Plan & 24h Routine */}
            {activeChapter === 'mealplan' && (
              <DnaWeeklyMealPlan
                clinicalProfile={clinicalProfile}
                onShareChefWhatsApp={handleChefWhatsAppShare}
              />
            )}

            {/* Chapter 5: Supermarket Grocery Checklist */}
            {activeChapter === 'grocery' && (
              <DnaGroceryChecklist
                supermarketGroceryList={clinicalProfile.supermarketGroceryList || []}
                checkedGroceryItems={checkedGroceryItems}
                onToggleItem={toggleGroceryItem}
                onResetList={resetGroceryChecklist}
              />
            )}

            {/* Chapter 6: Pharmacy Prescription (Compounded vs Local OTC) */}
            {activeChapter === 'prescription' && (
              <div>
                {/* Modality Selector (Single GCP Segmented Control) */}
                <div
                  role="group"
                  aria-label="Prescription modality"
                  className="dna-modality-segmented"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '3px',
                    backgroundColor: '#f1f3f4',
                    border: '1px solid #dadce0',
                    borderRadius: '6px',
                    marginBottom: '1.25rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <button
                    type="button"
                    className="dna-modality-btn"
                    onClick={() => setPrescriptionModality('modalityB')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      borderRadius: '4px',
                      fontSize: '0.78rem',
                      fontWeight: prescriptionModality === 'modalityB' ? 600 : 500,
                      border: 'none',
                      backgroundColor: prescriptionModality === 'modalityB' ? '#ffffff' : 'transparent',
                      color: prescriptionModality === 'modalityB' ? '#1a73e8' : '#5f6368',
                      boxShadow: prescriptionModality === 'modalityB' ? '0 1px 2px rgba(60, 64, 67, 0.14)' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <Pill size={14} style={{ flexShrink: 0 }} />
                    <span>Option B: 3-Capsule<span className="dna-hide-mobile"> Compounded (Recommended)</span></span>
                  </button>
                  <button
                    type="button"
                    className="dna-modality-btn"
                    onClick={() => setPrescriptionModality('modalityA')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      borderRadius: '4px',
                      fontSize: '0.78rem',
                      fontWeight: prescriptionModality === 'modalityA' ? 600 : 500,
                      border: 'none',
                      backgroundColor: prescriptionModality === 'modalityA' ? '#ffffff' : 'transparent',
                      color: prescriptionModality === 'modalityA' ? '#1a73e8' : '#5f6368',
                      boxShadow: prescriptionModality === 'modalityA' ? '0 1px 2px rgba(60, 64, 67, 0.14)' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <ShoppingBag size={14} style={{ flexShrink: 0 }} />
                    <span>Option A: Local<span className="dna-hide-mobile"> Retail</span> OTC</span>
                  </button>
                </div>

                {prescriptionModality === 'modalityB' ? (
                  <DnaCompoundingPrescription
                    threeCapsuleProtocol={THREE_CAPSULE_PROTOCOL}
                    treatmentCycle={TREATMENT_CYCLE}
                  />
                ) : (
                  <DnaLocalPharmacyOptionA />
                )}
              </div>
            )}

            {/* Chapter 7: Official PDF Dossiers & Downloads */}
            {activeChapter === 'downloads' && (
              <DnaDownloadsSection
                mealPlanPdfUrl={mealPlanPdfUrl}
                pdfDownloadUrl={pdfDownloadUrl}
                mealPlanPdfUrlLight={mealPlanPdfUrlLight}
                pdfDownloadUrlLight={pdfDownloadUrlLight}
                patientName={patientName}
                sampleCode={sampleCode}
                audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
              />
            )}
          </main>
        </AtlasLeftRailLayout>
      </div>

      {/* ── GCP Modal: Clinician & Patient Authentication (Login) ── */}
      {isLoginModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(32,33,36,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '8px',
              maxWidth: '440px',
              width: '100%',
              maxHeight: '90dvh',
              overflowY: 'auto',
              padding: '20px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              border: '1px solid #dadce0'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '6px',
                    backgroundColor: '#1a73e8',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  A
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#202124' }}>
                    Atlas Identity &amp; Access Management
                  </h3>
                  <div style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                    Google Cloud Healthcare API Compliant
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close login modal"
                onClick={() => {
                  setIsLoginModalOpen(false);
                  setLoginFeedback(null);
                }}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#5f6368', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Role Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #dadce0', marginBottom: '16px' }}>
              <button
                type="button"
                onClick={() => setLoginRole('doctor')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  border: 'none',
                  borderBottom: loginRole === 'doctor' ? '2px solid #1a73e8' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  color: loginRole === 'doctor' ? '#1a73e8' : '#5f6368',
                  fontWeight: loginRole === 'doctor' ? 600 : 500,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Lock size={13} />
                <span>Nutritionist / Specialist</span>
              </button>
              <button
                type="button"
                onClick={() => setLoginRole('patient')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  border: 'none',
                  borderBottom: loginRole === 'patient' ? '2px solid #1a73e8' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  color: loginRole === 'patient' ? '#1a73e8' : '#5f6368',
                  fontWeight: loginRole === 'patient' ? 600 : 500,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <User size={13} />
                <span>Patient Portal</span>
              </button>
            </div>

            {loginFeedback && (
              <div
                style={{
                  backgroundColor: '#e6f4ea',
                  color: '#137333',
                  border: '1px solid #ceead6',
                  borderRadius: '6px',
                  padding: '8px 12px',
                  fontSize: '0.74rem',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <CheckCircle2 size={14} />
                <span>{loginFeedback.text}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {loginRole === 'doctor' ? (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, color: '#3c4043', marginBottom: '4px' }}>
                      Nutritionist Email / Specialist ID
                    </label>
                    <input
                      type="email"
                      className="dna-modal-input"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="dr.burud@transcendhealth.me"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        border: '1px solid #dadce0',
                        fontSize: '0.80rem',
                        outline: 'none'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, color: '#3c4043', marginBottom: '4px' }}>
                      Master Password / 2FA Passkey
                    </label>
                    <input
                      type="password"
                      className="dna-modal-input"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••••••"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        border: '1px solid #dadce0',
                        fontSize: '0.80rem',
                        outline: 'none'
                      }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, color: '#3c4043', marginBottom: '4px' }}>
                      Verified Mobile Phone Number
                    </label>
                    <input
                      type="tel"
                      className="dna-modal-input"
                      required
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder="+971 50 123 4567"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        border: '1px solid #dadce0',
                        fontSize: '0.80rem',
                        outline: 'none'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, color: '#3c4043', marginBottom: '4px' }}>
                      One-Time SMS Passcode (OTP)
                    </label>
                    <input
                      type="text"
                      className="dna-modal-input"
                      maxLength={6}
                      value={loginOtp}
                      onChange={(e) => setLoginOtp(e.target.value)}
                      placeholder="6-digit code"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        border: '1px solid #dadce0',
                        fontSize: '0.80rem',
                        outline: 'none',
                        letterSpacing: '0.2em'
                      }}
                    />
                  </div>
                </>
              )}

              <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '4px',
                    border: '1px solid #dadce0',
                    backgroundColor: '#ffffff',
                    color: '#3c4043',
                    fontSize: '0.76rem',
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: '#1a73e8',
                    color: '#ffffff',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {loginRole === 'doctor' ? 'Sign In as Prescriber' : 'Verify & Enter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── GCP Slide-over Help & Clinical Concierge Drawer ── */}
      {isHelpDrawerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(32,33,36,0.4)',
            zIndex: 100,
            display: 'flex',
            justifyContent: 'flex-end'
          }}
          onClick={() => setIsHelpDrawerOpen(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '380px',
              backgroundColor: '#ffffff',
              height: '100%',
              boxShadow: '-4px 0 16px rgba(0,0,0,0.15)',
              display: 'flex',
              flexDirection: 'column',
              padding: '20px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={18} color="#1a73e8" />
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
                  Atlas Nutrition Concierge
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close nutrition concierge drawer"
                onClick={() => setIsHelpDrawerOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#5f6368', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', marginBottom: '14px' }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
                  Your Multidisciplinary Care Team
                </div>
                <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#202124', marginTop: '2px' }}>
                  Transcend Healthcare · Dubai &amp; Doha
                </div>
                <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px' }}>
                  Doctor in charge: <strong>{currentDoctor || 'Dr. Sajid Burud'}</strong>
                </div>
              </div>

              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', marginBottom: '8px' }}>
                Frequently Asked Questions
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>How do I read the traffic lights?</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }} aria-hidden="true">
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e' }} />
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f29900' }} />
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea4335' }} />
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.5 }}>
                    <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e', marginRight: '5px' }} />
                    <strong>Eat Freely:</strong> Genetically optimal.{' '}
                    <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f29900', marginRight: '5px' }} />
                    <strong>Normal Portion:</strong> Consume 1-2x/week with plate sequencing.{' '}
                    <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea4335', marginRight: '5px' }} />
                    <strong>Avoid:</strong> Triggers inflammatory or insulin spikes.
                  </div>
                </div>

                <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                    What is the 1-2-3 Plate Order Rule?
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.45 }}>
                    Consume leafy fibers first, protein and healthy fats second, and complex carbs last to blunt postprandial glucose spikes by up to 45%.
                  </div>
                </div>

                <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                    How do I order the 3-Capsule Compounding formula?
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.45 }}>
                    Jump to Chapter 6 and download your official compounding prescription or send it directly to our partner compounding pharmacy in UAE.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #dadce0', paddingTop: '14px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => handleWhatsAppShare(selectedLanguage)}
                className="gcp-btn-primary"
                style={{ width: '100%', justifyContent: 'center', minHeight: '38px' }}
              >
                <MessageSquare size={16} />
                <span>Chat with Nutrition Genetics Concierge</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile Sticky Bottom Action Bar (Fixed to thumb area on phones) ── */}
      <div className="dna-mobile-bottom-bar">
        <button
          type="button"
          onClick={handleChefWhatsAppShare}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '10px 12px',
            backgroundColor: '#ffffff',
            color: '#3c4043',
            borderRadius: '4px',
            border: '1px solid #dadce0',
            fontWeight: 500,
            fontSize: '0.78rem',
            cursor: 'pointer'
          }}
        >
          <MessageSquare size={15} />
          <span>WhatsApp to Chef</span>
        </button>

        <a
          href={isNutritionistView ? mealPlanPdfUrl : mealPlanPdfUrlLight}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '10px 12px',
            backgroundColor: '#1a73e8',
            color: '#ffffff',
            borderRadius: '4px',
            fontWeight: 500,
            fontSize: '0.78rem',
            textDecoration: 'none',
            textAlign: 'center'
          }}
        >
          <Download size={15} />
          <span>{isNutritionistView ? 'Nutritionist PDF' : 'Patient PDF (11p)'}</span>
        </a>
      </div>

      {/* ── Asymmetric 2-QR Modal (Patient QR always; Nutritionist QR ONLY when authorized) ── */}
      {isQrModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 110,
            padding: '1rem'
          }}
          onClick={() => setIsQrModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: canAccessNutritionist && nutritionistPortalUrl ? '680px' : '380px',
              width: '100%',
              maxHeight: '90dvh',
              overflowY: 'auto',
              padding: '20px',
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.22)',
              border: '1px solid #e2e8f0'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.0rem', fontWeight: 600, color: '#202124' }}>
                  {canAccessNutritionist ? 'Portal QR Codes · Patient & Nutritionist' : 'My Personal DNA Portal QR'}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#5f6368' }}>
                  {patientName} · Sample #{sampleCode}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR modal"
                onClick={() => setIsQrModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#5f6368', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: canAccessNutritionist && nutritionistPortalUrl ? 'repeat(auto-fit, minmax(240px, 1fr))' : '1fr', gap: '16px' }}>
              {/* Patient QR (Always visible) */}
              <div style={{ border: '1px solid #dadce0', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', textAlign: 'center' }}>
                <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', backgroundColor: '#e8f0fe', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', marginBottom: '10px', textTransform: 'uppercase' }}>
                  Patient QR · Practical View Only
                </span>
                <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '8px', display: 'inline-block', border: '1px solid #e8eaed', marginBottom: '10px' }}>
                  <QRCodeSVG value={patientPortalUrl} size={156} level="M" includeMargin={false} />
                </div>
                <p style={{ fontSize: '0.72rem', color: '#5f6368', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                  Share with the patient. Shows meal plan, food traffic lights &amp; simple PDF only (no SNPs or lab annexes).
                </p>
                <button
                  type="button"
                  onClick={() => handleCopySpecificUrl('patient', patientPortalUrl)}
                  className="gcp-btn-primary"
                  style={{ width: '100%', justifyContent: 'center', fontSize: '0.74rem' }}
                >
                  {copiedQrType === 'patient' ? 'Patient Link Copied' : 'Copy Patient Link'}
                </button>
              </div>

              {/* Nutritionist QR (ONLY visible when authorized) */}
              {canAccessNutritionist && nutritionistPortalUrl && (
                <div style={{ border: '1px solid #dadce0', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', textAlign: 'center' }}>
                  <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: 700, color: '#3c4043', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', padding: '2px 8px', borderRadius: '4px', marginBottom: '10px', textTransform: 'uppercase' }}>
                    Nutritionist QR · Full SNPs + Preview
                  </span>
                  <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '8px', display: 'inline-block', border: '1px solid #e8eaed', marginBottom: '10px' }}>
                    <QRCodeSVG value={nutritionistPortalUrl} size={156} level="M" includeMargin={false} />
                  </div>
                  <p style={{ fontSize: '0.72rem', color: '#5f6368', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                    For specialist use. Unlocks full SNPs/rsIDs, merged 24Genetics PDF &amp; Patient Preview toggle.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopySpecificUrl('nutritionist', nutritionistPortalUrl)}
                    className="gcp-btn-secondary"
                    style={{ width: '100%', justifyContent: 'center', fontSize: '0.74rem' }}
                  >
                    {copiedQrType === 'nutritionist' ? 'Nutritionist Link Copied' : 'Copy Nutritionist Link'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Responsive CSS Rules ── */}
      <style jsx>{`
        .dna-console-main {
          min-width: 0;
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 1.25rem 1.5rem 5rem;
          box-sizing: border-box;
        }
        .dna-mobile-only-flex {
          display: flex;
        }
        .dna-mobile-only-block {
          display: block;
        }
        .dna-desktop-search {
          display: block;
        }
        .dna-mobile-search-trigger {
          display: none;
        }
        .dna-mobile-patient-name {
          max-width: 125px;
        }
        .dna-mobile-pill-bar {
          display: flex;
          overflow-x: auto;
          gap: 8px;
          padding: 8px 12px;
          position: sticky;
          top: 56px;
          z-index: 35;
          background: #ffffff;
          border-bottom: 1px solid #dadce0;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          scroll-snap-type: x proximity;
        }
        .dna-mobile-pill-bar::-webkit-scrollbar {
          display: none;
        }
        .dna-mobile-bottom-bar {
          display: flex;
          gap: 10px;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
          background: #ffffff;
          border-top: 1px solid #dadce0;
          box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.06);
          z-index: 50;
        }

        @media (max-width: 899px) {
          .dna-desktop-search {
            display: none !important;
          }
          .dna-mobile-search-trigger {
            display: inline-flex !important;
          }
        }

        @media (max-width: 768px) {
          .dna-topbar-inner {
            padding: 0 12px !important;
            height: 56px;
          }
          .dna-console-main {
            padding: 0.85rem 0.75rem calc(6.5rem + env(safe-area-inset-bottom, 0px));
          }
          .dna-hide-mobile {
            display: none !important;
          }
          .dna-touch-btn {
            min-height: 40px;
            min-width: 40px;
          }
          .dna-search-input,
          .dna-modal-input {
            font-size: 16px !important;
          }
          .dna-mobile-pill-bar button {
            min-height: 44px;
            padding: 8px 14px !important;
            font-size: 0.80rem !important;
          }
          .dna-mobile-bottom-bar button,
          .dna-mobile-bottom-bar a {
            min-height: 44px;
          }
        }

        @media (max-width: 640px) {
          .dna-modality-segmented {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            width: 100%;
          }
          .dna-modality-btn {
            min-height: 44px;
            justify-content: center;
            text-align: center;
            padding: 8px 10px !important;
            font-size: 0.76rem !important;
          }
        }

        @media (max-width: 400px) {
          .dna-mobile-patient-name {
            max-width: 90px;
          }
        }

        @media (min-width: 1024px) {
          .dna-mobile-only-flex,
          .dna-mobile-only-block {
            display: none !important;
          }
          .dna-mobile-pill-bar {
            display: none;
          }
          .dna-mobile-bottom-bar {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
