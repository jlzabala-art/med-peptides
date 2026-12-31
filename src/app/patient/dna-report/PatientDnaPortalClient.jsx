'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import dynamic from 'next/dynamic';
import {
  Download,
  Share2,
  ChevronDown,
  ShieldCheck,
  MessageSquare,
  Utensils,
  Pill,
  Calendar,
  ShoppingBag,
  Search,
  Globe,
  HelpCircle,
  User,
  Users,
  Dna,
  LogIn,
  LogOut,
  Lock,
  X,
  FileText,
  QrCode,
  Sparkles,
  Sun,
  Camera,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { useAuth } from '@/context/AuthContext';
import { getRoleHome } from '@/utils/roleHome';
import { filterAdminDirectoryGroups } from '@/constants/publicAdminDirectory';
import { useDnaGroceryList, useOfflineClinicalProfile } from '@/hooks/useDnaGroceryList';
import {
  SUPPORTED_DNA_LANGUAGES,
  isRtlLanguage,
  tDna,
} from '@/utils/genomics/dnaPortalI18n';
import { AR_DAY_NAME_MAP, translateFoodNameAr } from '@/data/genomics/i18n/arClinicalCatalog';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';

// Chapter 1 & compact discoverability strip kept statically bundled for instant First Contentful Paint
import DnaReportRoadmap from '@/components/patient/dna/DnaReportRoadmap';
import DnaPrioritiesSection from '@/components/patient/dna/DnaPrioritiesSection';
import DnaNutritionScannerStrip from '@/components/patient/dna/DnaNutritionScannerStrip';
import DnaLivingTodayHub from '@/components/patient/dna/DnaLivingTodayHub';

function DnaChapterSkeleton() {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '8px',
        padding: '20px',
        minHeight: '240px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ width: '35%', height: '14px', borderRadius: '4px', backgroundColor: '#f1f3f4' }} />
      <div style={{ width: '60%', height: '20px', borderRadius: '4px', backgroundColor: '#e8eaed' }} />
      <div style={{ width: '100%', height: '90px', borderRadius: '6px', backgroundColor: '#f8f9fa' }} />
    </div>
  );
}

// Lazy-loaded Chapters 2-7 + Heavy Modals/Drawers (reduces initial mobile JS bundle)
const DnaAncestryHeritageSection = dynamic(
  () => import('@/components/patient/dna/DnaAncestryHeritageSection'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaFoodMatrixSection = dynamic(
  () => import('@/components/patient/dna/DnaFoodMatrixSection'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaWeeklyMealPlan = dynamic(
  () => import('@/components/patient/dna/DnaWeeklyMealPlan'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaGroceryChecklist = dynamic(
  () => import('@/components/patient/dna/DnaGroceryChecklist'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaCompoundingPrescription = dynamic(
  () => import('@/components/patient/dna/DnaCompoundingPrescription'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaLocalPharmacyOptionA = dynamic(
  () => import('@/components/patient/dna/DnaLocalPharmacyOptionA'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaDownloadsSection = dynamic(
  () => import('@/components/patient/dna/DnaDownloadsSection'),
  { loading: () => <DnaChapterSkeleton /> }
);
const DnaQrModal = dynamic(() => import('@/components/patient/dna/DnaQrModal'), { ssr: false });
const DnaLoginModal = dynamic(() => import('@/components/patient/dna/DnaLoginModal'), { ssr: false });
const DnaHelpDrawer = dynamic(() => import('@/components/patient/dna/DnaHelpDrawer'), { ssr: false });
const DnaAtlasAiDrawer = dynamic(() => import('@/components/patient/dna/DnaAtlasAiDrawer'), { ssr: false });
const DnaWaiterCardModal = dynamic(() => import('@/components/patient/dna/DnaWaiterCardModal'), { ssr: false });
const DnaMobileShortcutModal = dynamic(() => import('@/components/patient/dna/DnaMobileShortcutModal'), { ssr: false });

const CHAPTERS = [
  { id: 'priorities', label: '1. DNA Priorities', icon: Dna, subtitle: 'Metabolism & 5 Nutrition Axes', patientSubtitle: 'Your 5 Body Priorities' },
  { id: 'ancestry', label: '2. Ancestral Origins', icon: Globe, subtitle: 'Evolutionary Heritage & Haplogroups', patientSubtitle: 'Origins & Food Heritage' },
  { id: 'foods', label: '3. 17 Food Families', icon: Utensils, subtitle: '116 Foods · Eat / Limit / Avoid', patientSubtitle: 'What to Eat, Limit & Avoid' },
  { id: 'mealplan', label: '4. 7-Day Meal Plan', icon: Calendar, subtitle: 'Daily Menus & 24h Routine', patientSubtitle: 'Daily Menus & Routine' },
  { id: 'grocery', label: '5. Grocery Checklist', icon: ShoppingBag, subtitle: 'Regional Supermarket Ready', patientSubtitle: 'Supermarket Shopping List' },
  { id: 'prescription', label: '6. Supplement Plan', icon: Pill, subtitle: 'Compounded vs Local OTC', patientSubtitle: 'Daily Supplement Guide' },
  { id: 'downloads', label: '7. PDF Dossiers', icon: FileText, subtitle: 'Nutritionist & Patient PDFs', patientSubtitle: 'Patient Precision PDF (16p)' }
];

const PATIENT_SPACES = [
  { id: 'today', defaultChapter: 'priorities', icon: Sun, en: 'Today', es: 'Hoy', ar: 'اليوم' },
  { id: 'eat', defaultChapter: 'mealplan', icon: Utensils, en: 'Eat & Shop', es: 'Comer y Comprar', ar: 'الأكل والتسوق' },
  { id: 'dna', defaultChapter: 'ancestry', icon: Dna, en: 'My DNA', es: 'Mi ADN', ar: 'تقريري الجيني' },
];

function chapterToPatientSpace(chapterId) {
  if (chapterId === 'mealplan' || chapterId === 'foods' || chapterId === 'grocery') return 'eat';
  if (chapterId === 'ancestry' || chapterId === 'prescription' || chapterId === 'downloads') return 'dna';
  return 'today';
}

const TRAFFIC_COLORS = {
  GREEN: { dot: '#1e8e3e', bg: '#e6f4ea', color: '#137333', border: '#ceead6', key: 'eatFreely' },
  AMBER: { dot: '#f29900', bg: '#fef7e0', color: '#b06000', border: '#fde293', key: 'normalPortion' },
  RED: { dot: '#ea4335', bg: '#fce8e6', color: '#c5221f', border: '#fad2cf', key: 'avoid' },
};

export default function PatientDnaPortalClient({
  initialPatientName,
  initialSampleCode,
  initialClinic,
  initialDoctor,
  initialProfile,
  initialLanguage = 'en',
  initialCanAccessNutritionist = false,
  initialNutritionistToken = null,
  initialArabicTranslation = null,
  initialCopilotUrl = '',
}) {
  const sampleCode = initialSampleCode || initialProfile?.patient?.sampleCode || '24G-QA-90421';
  const baseClinicalProfile = useOfflineClinicalProfile(sampleCode, initialProfile);

  const [anthropometrics, setAnthropometrics] = useState(
    () => initialProfile?.nutrigenOverview24g?.anthropometrics || null
  );
  const [bloodLabs, setBloodLabs] = useState({});
  const [liveRawSnps, setLiveRawSnps] = useState(null);

  const { userProfile: dnaAuthProfile } = useAuth() || {};
  const { role: dnaAuthRole } = useRoleAccess() || {};
  const roleHome = getRoleHome(dnaAuthProfile || (dnaAuthRole ? { role: dnaAuthRole } : { role: 'patient' }));

  useEffect(() => {
    if (!sampleCode || typeof window === 'undefined') return;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedAnthro = window.localStorage.getItem(`atlas_dna_anthro_${sampleCode}`);
        if (savedAnthro) {
          const parsed = JSON.parse(savedAnthro);
          if (parsed && typeof parsed === 'object') setAnthropometrics(parsed);
        }
        const savedLabs = window.localStorage.getItem(`atlas_dna_bloodlabs_${sampleCode}`);
        if (savedLabs) {
          const parsed = JSON.parse(savedLabs);
          if (parsed && typeof parsed === 'object') setBloodLabs(parsed);
        }
      } catch { /* ignore localStorage parse errors */ }
    });

    fetch(`/api/genomics/patient-state?sampleCode=${encodeURIComponent(sampleCode)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.ok || !json?.state) return;
        if (json.state.anthropometrics) setAnthropometrics(json.state.anthropometrics);
        if (json.state.bloodLabs && typeof json.state.bloodLabs === 'object') {
          setBloodLabs((prev) => ({ ...prev, ...json.state.bloodLabs }));
        }
        if (json.state.rawGsa24Snps && typeof json.state.rawGsa24Snps === 'object') {
          setLiveRawSnps((prev) => prev || json.state.rawGsa24Snps);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [sampleCode]);

  const clinicalProfile = useMemo(() => {
    if (!liveRawSnps && !anthropometrics) return baseClinicalProfile;
    try {
      return evaluateNutrigenomicProfile({
        patientName: initialPatientName || baseClinicalProfile?.patient?.name,
        sampleCode,
        clinic: initialClinic || baseClinicalProfile?.patient?.clinic,
        doctor: initialDoctor || baseClinicalProfile?.patient?.doctor,
        genotypes: baseClinicalProfile?.genotypesEvaluated,
        nativeTraits: baseClinicalProfile?.nutrigenOverview24g?.nativeTraitsEvaluated,
        rawGsa24Snps: liveRawSnps || undefined,
        anthropometrics: anthropometrics || undefined,
        ancestry: baseClinicalProfile?.ancestralMetabolicProfile,
      });
    } catch {
      return baseClinicalProfile;
    }
  }, [baseClinicalProfile, liveRawSnps, anthropometrics, initialPatientName, sampleCode, initialClinic, initialDoctor]);

  const handleSaveAnthropometrics = (nextAnthro) => {
    setAnthropometrics(nextAnthro);
    if (typeof window !== 'undefined' && sampleCode) {
      try {
        window.localStorage.setItem(`atlas_dna_anthro_${sampleCode}`, JSON.stringify(nextAnthro));
      } catch { /* ignore */ }
    }
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, anthropometrics: nextAnthro }),
      }).catch(() => {});
    }
  };

  const handleSaveBloodLabs = (nextLabs) => {
    setBloodLabs(nextLabs);
    if (typeof window !== 'undefined' && sampleCode) {
      try {
        window.localStorage.setItem(`atlas_dna_bloodlabs_${sampleCode}`, JSON.stringify(nextLabs));
      } catch { /* ignore */ }
    }
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, bloodLabs: nextLabs }),
      }).catch(() => {});
    }
  };

  const handleRawSnpsLoaded = (snpsMap) => {
    setLiveRawSnps(snpsMap);
  };

  const patientName = initialPatientName || clinicalProfile?.patient?.name || 'Patient';
  const clinic = initialClinic || clinicalProfile?.patient?.clinic || 'Atlas Health Services';
  const currentDoctor = initialDoctor || clinicalProfile?.patient?.doctor || 'Attending Specialist';

  const [activeChapter, setActiveChapter] = useState('priorities');
  const [prescriptionModality, setPrescriptionModality] = useState('modalityB');
  const [selectedLanguage, setSelectedLanguage] = useState(
    SUPPORTED_DNA_LANGUAGES.includes(initialLanguage) ? initialLanguage : 'en'
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // Audience Mode (Patient locked vs authorized Nutritionist)
  const router = useRouter();
  const { is } = useRoleAccess();
  const isAdminUser = is('admin');
  const [canAccessNutritionist, setCanAccessNutritionist] = useState(Boolean(initialCanAccessNutritionist));
  const [nutritionistToken, setNutritionistToken] = useState(initialNutritionistToken || null);
  const [audienceMode, setAudienceMode] = useState(initialCanAccessNutritionist ? 'nutritionist' : 'patient');
  const isNutritionistView = (canAccessNutritionist || isAdminUser) && audienceMode === 'nutritionist';

  // Bilingual dynamic Arabic translation cache (loaded automatically when Arabic is selected)
  const [arData, setArData] = useState(initialArabicTranslation);
  const [isTranslatingAr, setIsTranslatingAr] = useState(false);

  // Unified synchronized grocery list across Chapters 3 & 5 + AI Drawer
  const {
    checkedItems: checkedGroceryMap,
    isItemChecked: isGroceryItemChecked,
    toggleItem: toggleGroceryItem,
    resetList: resetGroceryChecklist,
    checkedCount: groceryCheckedCount,
  } = useDnaGroceryList(sampleCode);

  // Deep-link sync between Omnibox food selection and Chapter 3 search
  const [externalFoodQuery, setExternalFoodQuery] = useState('');

  // Today weekday helper (hydration-safe, resolved in useEffect)
  const [todayWeekday, setTodayWeekday] = useState(null);

  // Overlay & UI states
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [isWaiterCardOpen, setIsWaiterCardOpen] = useState(false);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState('');
  const [aiScanMode, setAiScanMode] = useState('auto');
  const [aiInitialAction, setAiInitialAction] = useState('');
  const [aiLaunchSeq, setAiLaunchSeq] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const openAtlasScanner = ({ mode = 'auto', prompt = '', action = '' } = {}) => {
    setAiScanMode(mode);
    setAiInitialPrompt(prompt);
    setAiInitialAction(action);
    setAiLaunchSeq((n) => n + 1);
    setIsAiDrawerOpen(true);
  };
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isHelpDrawerOpen, setIsHelpDrawerOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginRole, setLoginRole] = useState('doctor');
  const [showRoadmap, setShowRoadmap] = useState(true);
  const [urlHydrated, setUrlHydrated] = useState(false);

  const searchContainerRef = useRef(null);
  const mobilePillBarRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const userMenuRef = useRef(null);
  const langMenuRef = useRef(null);

  const isAr = selectedLanguage === 'ar';
  const isRtl = isRtlLanguage(selectedLanguage);

  // Hydrate URL deep-link params (?chapter=...&modality=...&lang=...) and today's weekday

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const jsDay = new Date().getDay();
      setTodayWeekday(jsDay === 0 ? 7 : jsDay);

      const params = new URLSearchParams(window.location.search);
      const urlChapter = params.get('chapter');
      const urlModality = params.get('modality');
      const urlLang = params.get('lang');
      if (urlChapter && CHAPTERS.some((c) => c.id === urlChapter)) {
        setActiveChapter(urlChapter);
      }
      if (urlModality === 'modalityA' || urlModality === 'modalityB') {
        setPrescriptionModality(urlModality);
      }
      if (urlLang && SUPPORTED_DNA_LANGUAGES.includes(urlLang)) {
        setSelectedLanguage(urlLang);
      }
      if (params.get('openScanner') === '1') {
        setIsAiDrawerOpen(true);
      }
      setUrlHydrated(true);
    });

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Keep URL query params synchronized without triggering full Next navigation

  useEffect(() => {
    if (!urlHydrated || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('chapter', activeChapter);
      url.searchParams.set('modality', prescriptionModality);
      url.searchParams.set('lang', selectedLanguage);
      safeReplaceState(`${url.pathname}?${url.searchParams.toString()}`);
    } catch {
      // Ignore history restrictions
    }
  }, [activeChapter, prescriptionModality, selectedLanguage, urlHydrated]);

  const arUpgradeAttemptedRef = useRef(false);

  // Fetch & cache Arabic v2 clinical translation dynamically when user switches to Arabic

  useEffect(() => {
    const needsArFetch =
      !arData || arData?.version !== 'v2' || !Array.isArray(arData?.capsules);
    if (selectedLanguage !== 'ar' || !needsArFetch || !sampleCode || arUpgradeAttemptedRef.current) return;
    arUpgradeAttemptedRef.current = true;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setIsTranslatingAr(true);
        return fetch('/api/genomics/translate-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleCode, patientName, clinic, doctor: currentDoctor }),
        });
      })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok && json?.arData) {
          setArData(json.arData);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsTranslatingAr(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedLanguage, arData, sampleCode, patientName, clinic, currentDoctor]);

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

  // Omnibox Search Indexing across Chapters, 5 Priorities, and all 116 Catalog Foods (with instant traffic-light status!)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2) {
      return { chapters: CHAPTERS, axes: [], foods: [] };
    }

    const matchingChapters = CHAPTERS.filter((ch) => {
      const lbl = tDna(selectedLanguage, `chapter_${ch.id}`, ch.label).toLowerCase();
      const sub = tDna(selectedLanguage, `subtitle_${ch.id}`, ch.subtitle).toLowerCase();
      return (
        lbl.includes(q) ||
        sub.includes(q) ||
        ch.label.toLowerCase().includes(q) ||
        ch.subtitle.toLowerCase().includes(q)
      );
    });

    const matchingAxes = (clinicalProfile?.fiveClinicalAxes || [])
      .filter((ax) => {
        const arAx = isAr ? arData?.axes?.find((a) => a.id === ax.id) : null;
        return (
          (ax.titleEn && ax.titleEn.toLowerCase().includes(q)) ||
          (arAx?.titleAr && arAx.titleAr.toLowerCase().includes(q)) ||
          (ax.clinicalFindingEn && ax.clinicalFindingEn.toLowerCase().includes(q)) ||
          (isNutritionistView && ax.keyGenes && ax.keyGenes.toLowerCase().includes(q))
        );
      })
      .map((ax) => ({
        id: ax.id,
        title: (isAr && arData?.axes?.find((a) => a.id === ax.id)?.titleAr) || ax.titleEn,
        genes: ax.keyGenes,
        riskLevel: ax.riskLevel,
      }));

    const matchingFoods = (clinicalProfile?.masterFoodCatalog || [])
      .filter((f) => {
        const arName = translateFoodNameAr(f.nameEn).toLowerCase();
        return (
          (f.nameEn && f.nameEn.toLowerCase().includes(q)) ||
          (f.nameEs && f.nameEs.toLowerCase().includes(q)) ||
          arName.includes(q) ||
          (f.fagronSubfamily && f.fagronSubfamily.toLowerCase().includes(q))
        );
      })
      .slice(0, 8)
      .map((f) => ({
        id: f.id,
        nameEn: f.nameEn,
        displayName:
          selectedLanguage === 'ar'
            ? translateFoodNameAr(f.nameEn)
            : selectedLanguage === 'es'
              ? f.nameEs || f.nameEn
              : f.nameEn,
        category: f.fagronSubfamily,
        trafficLight: f.trafficLight || 'GREEN',
        portionRuleEn: f.portionRuleEn || '',
      }));

    return {
      chapters: matchingChapters.slice(0, 7),
      axes: matchingAxes.slice(0, 4),
      foods: matchingFoods,
    };
  }, [searchQuery, clinicalProfile, isNutritionistView, selectedLanguage, isAr, arData]);

  const adminDirectoryGroups = useMemo(
    () => (isAdminUser ? filterAdminDirectoryGroups(searchQuery) : []),
    [isAdminUser, searchQuery]
  );

  const hasSearchResults =
    searchResults.chapters.length > 0 ||
    searchResults.axes.length > 0 ||
    searchResults.foods.length > 0 ||
    adminDirectoryGroups.length > 0;

  const activePatientSpace = chapterToPatientSpace(activeChapter);

  const scrollToSectionAnchor = (anchorId) => {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
  };

  const handleSelectPatientSpace = (spaceId) => {
    const target = PATIENT_SPACES.find((s) => s.id === spaceId);
    if (!target) return;
    setActiveChapter(target.defaultChapter);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectChapter = (chapterId) => {
    setActiveChapter(chapterId);
    if (!isNutritionistView && (chapterId === 'foods' || chapterId === 'grocery' || chapterId === 'prescription' || chapterId === 'downloads')) {
      scrollToSectionAnchor(`dna-sec-${chapterId}`);
      return;
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Auto-center active mobile chapter pill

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

  // Global keyboard shortcuts & click outside handlers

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
        setIsAiDrawerOpen(false);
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

  // Official PDF download URLs (include active &lang=en|es|ar and live anthropometrics if set)
  const anthroQs =
    anthropometrics && anthropometrics.age && anthropometrics.heightCm && anthropometrics.weightKg
      ? `&age=${encodeURIComponent(anthropometrics.age)}&sex=${encodeURIComponent(anthropometrics.sex || 'male')}&height=${encodeURIComponent(anthropometrics.heightCm)}&weight=${encodeURIComponent(anthropometrics.weightKg)}${anthropometrics.goalWeightKg ? `&goalWeight=${encodeURIComponent(anthropometrics.goalWeightKg)}` : ''}&activity=${encodeURIComponent(anthropometrics.activityLevel || 'light')}`
      : '';
  const pdfDownloadUrl = `/api/reports/24genomics-patient-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&modality=${prescriptionModality}&audience=nutritionist&includeOriginal=true&lang=${selectedLanguage}${anthroQs}`;
  const pdfDownloadUrlLight = `/api/reports/24genomics-patient-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&modality=${prescriptionModality}&audience=patient&includeOriginal=false&full=false&lang=${selectedLanguage}${anthroQs}`;
  // Default to unified Suite V3 (dynamic USDA matrix + 5-point visual scale)
  const mealPlanPdfUrl = `/api/reports/24genomics-mealplan-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&audience=nutritionist&version=v3&plan=B&lang=${selectedLanguage}${anthroQs}`;
  const mealPlanPdfUrlLight = `/api/reports/24genomics-mealplan-pdf?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&clinic=${encodeURIComponent(clinic)}&doctor=${encodeURIComponent(currentDoctor)}&audience=patient&version=v3&plan=A&lang=${selectedLanguage}${anthroQs}`;

  // Canonical QR URLs (Patient QR omits nutritionist tokens; Arabic uses dedicated /ar route)
  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://www.atlashealth-services.com';
  const patientPortalUrl =
    selectedLanguage === 'ar'
      ? `${baseOrigin}/patient/dna-report/ar?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}`
      : `${baseOrigin}/patient/dna-report?patient=${encodeURIComponent(patientName)}&sample=${encodeURIComponent(sampleCode)}&lang=${selectedLanguage}`;
  const nutritionistPortalUrl =
    canAccessNutritionist && nutritionistToken
      ? `${patientPortalUrl}&view=nutritionist&nt=${encodeURIComponent(nutritionistToken)}`
      : null;

  const handleShareClick = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(patientPortalUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleWhatsAppShare = (lang = 'en') => {
    if (typeof window === 'undefined') return;
    const text =
      lang === 'ar'
        ? `مرحباً ${patientName}، إليك تقريرك الشخصي للتغذية الجينية: ${patientPortalUrl}`
        : lang === 'es'
          ? `Hola ${patientName}, aquí tienes tu Guía Genómica Personalizada: ${patientPortalUrl}`
          : `Hello ${patientName}, here is your Personalized DNA & Nutrition Guide: ${patientPortalUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleChefWhatsAppShare = () => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;
    const lightPdfFullUrl = `${origin}${mealPlanPdfUrlLight}`;
    const text =
      selectedLanguage === 'ar'
        ? `*قائمة الوجبات الشخصية وقواعد المطبخ لـ ${patientName}*\n\n1. ترتيب الطبق (1-2-3): خضار ورقية أولاً -> بروتين ثانياً -> كربوهيدرات معقدة أخيراً.\n2. الدهون: زيت الزيتون البكر أو زيت الأفوكادو أو السمن الصافي فقط.\n3. الألبان والدقيق: تجنب حليب البقر والدقيق الأبيض المكرر.\n\nدليل PDF الكامل:\n${lightPdfFullUrl}`
        : `*7-Day Personalized Menu & Kitchen Guide for ${patientName}*\n\n*3 Kitchen Rules for Every Meal:*\n1. *1-2-3 Plate Order:* Leafy greens/vegetables first -> protein second -> complex carbs last.\n2. *Cooking Oils:* Use Extra Virgin Olive Oil (EVOO), Avocado Oil, or Clarified Ghee (avoid seed oils).\n3. *Dairy & Flour:* Avoid A1 cow dairy & refined white flour.\n\n*Download Printable Menu & 17-Family Food List (PDF):*\n${lightPdfFullUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  // Today Snapshot summary (derived dynamically from weekday + profile)
  const todayPlan = useMemo(() => {
    const days = clinicalProfile?.sevenDayMealPlan || [];
    if (!days.length) return null;
    const found = todayWeekday ? days.find((d) => d.day === todayWeekday) : days[0];
    return found || days[0];
  }, [clinicalProfile, todayWeekday]);

  const todayPlanAr =
    isAr && todayPlan ? arData?.sevenDayMealPlan?.find((d) => d.day === todayPlan.day) : null;

  const renderSearchDropdownContent = () => {
    const closeAllSearch = () => {
      setIsSearchOpen(false);
      setIsMobileSearchOpen(false);
      setSearchQuery('');
    };

    const buildSearchAiPrompt = (q) => {
      const trimmed = q.trim();
      if (selectedLanguage === 'ar') return `هل هذا الطعام أو المنتج مناسب لتقريري الجيني: ${trimmed}`;
      if (selectedLanguage === 'es') return `Analiza si puedo comer o tomar esto según mi ADN: ${trimmed}`;
      return `Analyze whether "${trimmed}" fits my DNA report and explain any triggers or swaps.`;
    };

    if (!hasSearchResults) {
      const cleanQ = searchQuery.trim();
      return (
        <div style={{ padding: '14px 16px', fontSize: '0.76rem', color: '#5f6368', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <div>
            {tDna(selectedLanguage, 'noMatches', 'No matches found for')} &quot;<strong>{searchQuery}</strong>&quot;
          </div>
          {cleanQ && (
            <button
              type="button"
              onClick={() => {
                openAtlasScanner({
                  mode: 'text_ingredients',
                  prompt: buildSearchAiPrompt(cleanQ),
                });
                closeAllSearch();
              }}
              className="gcp-btn-primary"
              style={{ minHeight: '40px', padding: '6px 14px', fontSize: '0.75rem', fontWeight: 600 }}
            >
              <Sparkles size={14} />
              <span>
                {tDna(selectedLanguage, 'analyzeWithAiCta', 'Not in base table? Check with Atlas AI')}
              </span>
            </button>
          )}
        </div>
      );
    }

    return (
      <>
        {/* Food Items Matches — INSTANT Traffic Light Answers ("Can I Eat This?") */}
        {searchResults.foods.length > 0 && (
          <div style={{ marginBottom: '6px' }}>
            <div style={{ padding: '4px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {tDna(selectedLanguage, 'foodsMatchTitle', 'Can I Eat This? (Traffic-Light Guide)')}
            </div>
            {searchResults.foods.map((food) => {
              const badge = TRAFFIC_COLORS[food.trafficLight] || TRAFFIC_COLORS.GREEN;
              return (
                <div
                  key={food.id || food.nameEn}
                  onClick={() => {
                    setExternalFoodQuery(food.nameEn);
                    handleSelectChapter('foods');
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
                    minHeight: '44px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#202124' }}>{food.displayName}</div>
                    {food.portionRuleEn && (
                      <div style={{ fontSize: '0.68rem', color: '#5f6368', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {food.portionRuleEn}
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      backgroundColor: badge.bg,
                      color: badge.color,
                      border: `1px solid ${badge.border}`,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: badge.dot }} />
                    <span>{tDna(selectedLanguage, badge.key, food.trafficLight)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Chapter Matches */}
        {searchResults.chapters.length > 0 && (
          <div style={{ marginBottom: '6px', borderTop: searchResults.foods.length > 0 ? '1px solid #f1f3f4' : 'none', paddingTop: searchResults.foods.length > 0 ? '6px' : 0 }}>
            <div style={{ padding: '4px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {tDna(selectedLanguage, 'reportIndexTitle', 'This Report Index (7 Chapters)')}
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
                    minHeight: '40px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ChapterIcon size={14} color="#5f6368" />
                    <span style={{ fontWeight: 600 }}>{tDna(selectedLanguage, `chapter_${ch.id}`, ch.label)}</span>
                  </div>
                  <span style={{ fontSize: '0.66rem', color: '#5f6368' }}>
                    {tDna(selectedLanguage, `subtitle_${ch.id}`, ch.patientSubtitle || ch.subtitle)}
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
              {tDna(selectedLanguage, 'genesMatchTitle', 'Genes & Body Priorities')}
            </div>
            {searchResults.axes.map((ax, idx) => (
              <div
                key={ax.id || idx}
                onClick={() => {
                  handleSelectChapter('priorities');
                  closeAllSearch();
                }}
                style={{
                  padding: '9px 14px',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  color: '#202124',
                  minHeight: '40px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <div style={{ fontWeight: 600, color: '#1a73e8' }}>{ax.title}</div>
                {isNutritionistView && ax.genes && (
                  <div className="dna-bidi-ltr" style={{ fontSize: '0.68rem', color: '#5f6368', marginTop: '2px' }}>
                    {ax.genes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ADMIN ONLY: Master Public Screens Directory */}
        {isAdminUser && adminDirectoryGroups.length > 0 && (
          <div style={{ borderTop: '1px solid #dadce0', marginTop: '6px', padding: '8px 12px 4px', backgroundColor: '#f8fafc' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              <ShieldCheck size={12} />
              <span>{tDna(selectedLanguage, 'adminDirTitle', 'Public Screens & Catalogs Directory (Admin Only)')}</span>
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
                        textAlign: 'start',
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

        {searchQuery.trim().length >= 3 && searchResults.foods.length === 0 && (
          <div style={{ borderTop: '1px solid #e8eaed', padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: '#5f6368' }}>
              {tDna(selectedLanguage, 'analyzeWithAiCta', 'Not in base table? Check with Atlas AI')}
            </span>
            <button
              type="button"
              onClick={() => {
                openAtlasScanner({
                  mode: 'text_ingredients',
                  prompt: buildSearchAiPrompt(searchQuery),
                });
                closeAllSearch();
              }}
              className="gcp-btn-secondary"
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.72rem', fontWeight: 600 }}
            >
              <Sparkles size={13} />
              <span>{tDna(selectedLanguage, 'mobileScanAiLabel', 'Scan · AI')}</span>
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={selectedLanguage}
      className="dna-rtl-root"
      style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      {/* ── Unified 56px Google Cloud Console Top Navigation Bar ── */}
      <header
        style={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #dadce0',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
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
            gap: '0.6rem',
          }}
        >
          {/* Left / Inline Start: Brand + Mobile Compact Specimen Chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 auto' }}>
            <a
              href={roleHome.href}
              title={selectedLanguage === 'es' ? `Ir a ${roleHome.labelEs}` : `Go to ${roleHome.labelEn}`}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'inherit' }}
            >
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
                      flexShrink: 0,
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
            </a>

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
                overflow: 'hidden',
              }}
            >
              <span className="dna-mobile-patient-name" style={{ fontSize: '0.76rem', fontWeight: 600, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {patientName}
              </span>
              <span className="dna-bidi-ltr" style={{ flexShrink: 0 }}>
                <CopyableId value={sampleCode} displayValue={`#${sampleCode}`} />
              </span>
            </div>
          </div>

          {/* Center: Google Cloud Omnibox Global Search Bar (Nutritionist / Admin Desktop >= 900px) */}
          {isNutritionistView && (
            <div
              ref={searchContainerRef}
              className="dna-desktop-search"
              style={{
                position: 'relative',
                flex: '1 1 240px',
                maxWidth: '420px',
                minWidth: '160px',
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
                transition: 'all 0.15s ease',
              }}
            >
              <Search size={15} color="#5f6368" style={{ flexShrink: 0 }} />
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
                placeholder={tDna(selectedLanguage, 'searchPlaceholder', 'Search food, gene, meal or nutrient...')}
                style={{
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: '0.78rem',
                  color: '#202124',
                  width: '100%',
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
                    fontWeight: 600,
                  }}
                  className="dna-hide-mobile dna-bidi-ltr"
                >
                  ⌘K
                </kbd>
              )}
            </div>

            {isSearchOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  insetInlineStart: 0,
                  insetInlineEnd: 0,
                  width: '100%',
                  maxWidth: 'calc(100vw - 24px)',
                  backgroundColor: '#ffffff',
                  borderRadius: '10px',
                  border: '1px solid #dadce0',
                  boxShadow: '0 8px 24px rgba(60,64,67,0.20)',
                  zIndex: 90,
                  maxHeight: '72vh',
                  overflowY: 'auto',
                  padding: '8px 0',
                }}
              >
                {renderSearchDropdownContent()}
              </div>
            )}
            </div>
          )}

          {/* Right / Inline End: Search Trigger (Mobile), Language, Audience Mode, Atlas AI, QR, Export, Account */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen((prev) => !prev)}
              className="dna-mobile-search-trigger dna-touch-btn"
              aria-label="Search foods or report"
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                border: '1px solid #dadce0',
                backgroundColor: isMobileSearchOpen ? '#e8f0fe' : '#ffffff',
                color: isMobileSearchOpen ? '#1a73e8' : '#5f6368',
                cursor: 'pointer',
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
                  cursor: 'pointer',
                }}
                title="Select language"
              >
                <Globe size={14} color="#5f6368" />
                <span className="dna-bidi-ltr">{selectedLanguage.toUpperCase()}</span>
                <ChevronDown size={12} color="#5f6368" />
              </button>

              {isLangMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    insetInlineEnd: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '6px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 12px rgba(60,64,67,0.15)',
                    zIndex: 90,
                    width: '148px',
                    maxWidth: 'calc(100vw - 24px)',
                    padding: '4px 0',
                  }}
                >
                  {[
                    { id: 'en', label: 'EN · English' },
                    { id: 'ar', label: 'AR · العربية' },
                    { id: 'es', label: 'ES · Español' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedLanguage(opt.id);
                        setIsLangMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        minHeight: '40px',
                        textAlign: 'start',
                        padding: '8px 12px',
                        border: 'none',
                        backgroundColor: selectedLanguage === opt.id ? '#f1f3f4' : 'transparent',
                        fontSize: '0.76rem',
                        fontWeight: selectedLanguage === opt.id ? 700 : 500,
                        color: '#202124',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Staff Toggle (Patient | Nutritionist) */}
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
                  gap: '2px',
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
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tDna(selectedLanguage, 'patientMode', 'Patient')}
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
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tDna(selectedLanguage, 'nutritionistMode', 'Nutritionist')}
                </button>
              </div>
            )}

            {/* Desktop Atlas AI Trigger (Rule #57 monochrome idle) */}
            <button
              type="button"
              className="dna-hide-mobile gcp-btn-secondary"
              onClick={() => openAtlasScanner({ mode: 'auto' })}
              style={{
                fontSize: '0.74rem',
                padding: '5px 10px',
                minHeight: '32px',
              }}
            >
              <Sparkles size={14} />
              <span>{tDna(selectedLanguage, 'mobileScanAiLabel', 'Scan · AI')}</span>
            </button>

            {/* Desktop QR Button (Nutritionist / Admin only — patients keep clean TopBar) */}
            {(isNutritionistView || canAccessNutritionist || isAdminUser) && (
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
                  cursor: 'pointer',
                }}
                title="View & Share Portal QR Codes"
              >
                <QrCode size={14} color="#5f6368" />
                <span>QR</span>
              </button>
            )}

            {/* Desktop Primary CTA: Export Dossier */}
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
                  whiteSpace: 'nowrap',
                }}
              >
                <Download size={14} />
                <span>{tDna(selectedLanguage, 'exportDossier', 'Export Dossier')}</span>
                <ChevronDown size={12} />
              </button>

              {isExportMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    insetInlineEnd: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 16px rgba(60,64,67,0.18)',
                    zIndex: 90,
                    width: '260px',
                    padding: '6px 0',
                  }}
                >
                  <div style={{ padding: '6px 14px', fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {isNutritionistView ? 'Nutritionist & Patient PDFs' : 'Patient PDF (11p)'}
                  </div>
                  {isNutritionistView && (
                    <>
                      <a
                        href={mealPlanPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsExportMenuOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', fontSize: '0.76rem', color: '#202124', textDecoration: 'none' }}
                      >
                        <Utensils size={14} color="#1a73e8" />
                        <span>Nutritionist Meal Dossier (PDF)</span>
                      </a>
                      <a
                        href={pdfDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsExportMenuOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', fontSize: '0.76rem', color: '#202124', textDecoration: 'none' }}
                      >
                        <Pill size={14} color="#1a73e8" />
                        <span>Formulation &amp; SNPs (PDF)</span>
                      </a>
                      <div style={{ borderTop: '1px solid #dadce0', margin: '4px 0' }} />
                    </>
                  )}
                  <a
                    href={mealPlanPdfUrlLight}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsExportMenuOpen(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', fontSize: '0.76rem', color: '#202124', textDecoration: 'none' }}
                  >
                    <Download size={14} color="#1a73e8" />
                    <span>{tDna(selectedLanguage, 'subtitle_downloads', 'Simple Patient PDF (11p)')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      handleShareClick();
                      setIsExportMenuOpen(false);
                    }}
                    style={{ width: '100%', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', border: 'none', backgroundColor: 'transparent', fontSize: '0.76rem', color: '#202124', cursor: 'pointer' }}
                  >
                    <Share2 size={14} color="#5f6368" />
                    <span>{copiedLink ? tDna(selectedLanguage, 'linkCopied', 'Link Copied!') : tDna(selectedLanguage, 'copyLink', 'Copy Secure Link')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleWhatsAppShare(selectedLanguage);
                      setIsExportMenuOpen(false);
                    }}
                    style={{ width: '100%', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', border: 'none', backgroundColor: 'transparent', fontSize: '0.76rem', color: '#202124', cursor: 'pointer' }}
                  >
                    <MessageSquare size={14} color="#5f6368" />
                    <span>{tDna(selectedLanguage, 'shareWhatsApp', 'Share on WhatsApp')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Help Trigger */}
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
                cursor: 'pointer',
              }}
              title="Nutrition Support & FAQ"
            >
              <HelpCircle size={16} />
            </button>

            {/* GCP User Profile & Account Popover */}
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
                  padding: '3px 6px',
                  borderRadius: '999px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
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
                    fontSize: '0.78rem',
                  }}
                >
                  {patientInitials}
                </div>
                <ChevronDown size={12} color="#5f6368" />
              </button>

              {isUserMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    insetInlineEnd: 0,
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    border: '1px solid #dadce0',
                    boxShadow: '0 4px 16px rgba(60,64,67,0.18)',
                    zIndex: 90,
                    width: '286px',
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: '80dvh',
                    overflowY: 'auto',
                    padding: '12px',
                  }}
                >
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
                        fontSize: '0.90rem',
                        flexShrink: 0,
                      }}
                    >
                      {patientInitials}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124' }}>{patientName}</div>
                      <div className="dna-bidi-ltr" style={{ fontSize: '0.68rem', color: '#5f6368' }}>ID: {sampleCode}</div>
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '8px 10px', fontSize: '0.70rem', color: '#475569', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#137333', fontWeight: 600, marginBottom: '2px' }}>
                      <ShieldCheck size={12} />
                      <span>{tDna(selectedLanguage, 'verifiedSession', 'Verified Session (90 days)')}</span>
                    </div>
                    <div><strong>Clinic:</strong> {clinic}</div>
                    <div><strong>Specialist:</strong> {currentDoctor}</div>
                  </div>

                  {/* Mobile-Only Quick Utilities */}
                  <div className="dna-mobile-only-block" style={{ marginBottom: '8px' }}>
                    {(canAccessNutritionist || isAdminUser) && (
                      <div style={{ marginBottom: '8px' }}>
                        <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
                          {tDna(selectedLanguage, 'audienceMode', 'Audience View Mode')}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px', padding: '3px', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', borderRadius: '6px' }}>
                          <button
                            type="button"
                            onClick={() => { setAudienceMode('patient'); setIsUserMenuOpen(false); }}
                            style={{ minHeight: '38px', borderRadius: '4px', border: 'none', backgroundColor: audienceMode === 'patient' ? '#ffffff' : 'transparent', color: audienceMode === 'patient' ? '#1a73e8' : '#5f6368', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            {tDna(selectedLanguage, 'patientMode', 'Patient')}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setAudienceMode('nutritionist'); setIsUserMenuOpen(false); }}
                            style={{ minHeight: '38px', borderRadius: '4px', border: 'none', backgroundColor: audienceMode === 'nutritionist' ? '#ffffff' : 'transparent', color: audienceMode === 'nutritionist' ? '#1a73e8' : '#5f6368', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            {tDna(selectedLanguage, 'nutritionistMode', 'Nutritionist')}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => { setIsUserMenuOpen(false); setIsQrModalOpen(true); }}
                      style={{ width: '100%', minHeight: '44px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.78rem', fontWeight: 500, color: '#202124', cursor: 'pointer' }}
                    >
                      <QrCode size={15} color="#5f6368" />
                      <span>{tDna(selectedLanguage, 'viewQr', 'View & Share Portal QR Codes')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setIsUserMenuOpen(false); setIsHelpDrawerOpen(true); }}
                      style={{ width: '100%', minHeight: '44px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.78rem', fontWeight: 500, color: '#202124', cursor: 'pointer' }}
                    >
                      <HelpCircle size={15} color="#5f6368" />
                      <span>{tDna(selectedLanguage, 'conciergeFaq', 'Nutrition Concierge & FAQ')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { handleShareClick(); setIsUserMenuOpen(false); }}
                      style={{ width: '100%', minHeight: '44px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.78rem', fontWeight: 500, color: '#202124', cursor: 'pointer' }}
                    >
                      <Share2 size={15} color="#5f6368" />
                      <span>{copiedLink ? tDna(selectedLanguage, 'linkCopied', 'Link Copied!') : tDna(selectedLanguage, 'copyLink', 'Copy Secure Link')}</span>
                    </button>

                    <div style={{ borderTop: '1px solid #dadce0', margin: '6px 0' }} />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setLoginRole('doctor');
                      setIsLoginModalOpen(true);
                    }}
                    style={{ width: '100%', minHeight: '40px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.74rem', fontWeight: 600, color: '#1a73e8', cursor: 'pointer' }}
                  >
                    <Lock size={14} />
                    <span>{tDna(selectedLanguage, 'signInSpecialist', 'Nutritionist / Specialist Sign In')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setLoginRole('patient');
                      setIsLoginModalOpen(true);
                    }}
                    style={{ width: '100%', minHeight: '40px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.74rem', fontWeight: 500, color: '#3c4043', cursor: 'pointer' }}
                  >
                    <LogIn size={14} />
                    <span>{tDna(selectedLanguage, 'patientPortal', 'Patient Account Portal')}</span>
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
                    style={{ width: '100%', minHeight: '40px', textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 8px', borderRadius: '4px', border: 'none', backgroundColor: 'transparent', fontSize: '0.74rem', fontWeight: 500, color: '#d93025', cursor: 'pointer' }}
                  >
                    <LogOut size={14} />
                    <span>{tDna(selectedLanguage, 'signOut', 'Lock Session / Sign Out')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Full-Width Omnibox Sheet (< 900px) */}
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
              padding: '10px 12px 14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f1f3f4', borderRadius: '8px', border: '1px solid #1a73e8', padding: '6px 10px', gap: '8px', marginBottom: '8px' }}>
              <Search size={16} color="#5f6368" style={{ flexShrink: 0 }} />
              <input
                ref={mobileSearchInputRef}
                id="gcp-omnibox-search-mobile"
                className="dna-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tDna(selectedLanguage, 'searchPlaceholder', 'Search food, gene, meal or nutrient...')}
                style={{ border: 'none', outline: 'none', backgroundColor: 'transparent', fontSize: '16px', color: '#202124', width: '100%' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px', minWidth: '32px', minHeight: '32px', color: '#5f6368' }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {renderSearchDropdownContent()}
          </div>
        )}
      </header>

      {/* ── Mobile Horizontal Pill Bar (3 Fluid Spaces for Patients · 7 Clinical Chapters for Nutritionists) ── */}
      <div ref={mobilePillBarRef} className="dna-mobile-pill-bar">
        {!isNutritionistView
          ? PATIENT_SPACES.map((sp) => {
              const isActive = activePatientSpace === sp.id;
              const SpaceIcon = sp.icon;
              const label = sp[selectedLanguage] || sp.en;
              return (
                <button
                  key={sp.id}
                  type="button"
                  data-active-chapter={isActive ? 'true' : 'false'}
                  onClick={() => handleSelectPatientSpace(sp.id)}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '6px 10px',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: isActive ? 700 : 500,
                    border: '1px solid',
                    borderColor: isActive ? '#1a73e8' : '#e8eaed',
                    backgroundColor: isActive ? '#e8f0fe' : '#f8f9fa',
                    color: isActive ? '#1a73e8' : '#3c4043',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  <SpaceIcon size={14} />
                  <span>{label}</span>
                  {sp.id === 'eat' && groceryCheckedCount > 0 && (
                    <span style={{ fontSize: '0.64rem', fontWeight: 800, backgroundColor: '#137333', color: '#ffffff', borderRadius: '999px', padding: '1px 5px', lineHeight: 1.2 }}>
                      {groceryCheckedCount}
                    </span>
                  )}
                </button>
              );
            })
          : CHAPTERS.map((ch) => {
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
                    scrollSnapAlign: 'center',
                  }}
                >
                  <ChapterIcon size={14} />
                  <span>{tDna(selectedLanguage, `chapter_${ch.id}`, ch.label)}</span>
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
          backAction={{
            label: selectedLanguage === 'es' ? roleHome.labelEs : roleHome.labelEn,
            onClick: () => router.push(roleHome.href),
          }}
          navTitle={
            !isNutritionistView
              ? selectedLanguage === 'es'
                ? 'Tu Día ADN'
                : isAr
                  ? 'مساحاتك اليومية'
                  : 'Your DNA Spaces'
              : tDna(selectedLanguage, 'reportChaptersTitle', 'Report Chapters')
          }
          navItems={
            !isNutritionistView
              ? PATIENT_SPACES.map((sp) => ({
                  id: sp.id,
                  label: sp[selectedLanguage] || sp.en,
                  icon: sp.icon,
                }))
              : CHAPTERS.map((ch) => ({
                  id: ch.id,
                  label: tDna(selectedLanguage, `chapter_${ch.id}`, ch.label),
                  icon: ch.icon,
                }))
          }
          activeNavId={!isNutritionistView ? activePatientSpace : activeChapter}
          onSelectNav={!isNutritionistView ? handleSelectPatientSpace : handleSelectChapter}
          secondaryNavTitle={tDna(selectedLanguage, 'quickActions', 'Quick Actions')}
          secondaryNavItems={[
            {
              id: 'ask-atlas-ai',
              label: isAr ? 'اسأل مساعد Atlas AI' : selectedLanguage === 'es' ? 'Abrir Chat Atlas AI' : 'Ask Atlas DNA AI',
              icon: Sparkles,
              onClick: () => {
                setAiInitialPrompt('');
                setIsAiDrawerOpen(true);
              },
            },
            {
              id: 'waiter-card',
              label: isAr ? 'بطاقة النادل' : selectedLanguage === 'es' ? 'Tarjeta Camarero' : 'Waiter Card',
              icon: ShieldCheck,
              onClick: () => setIsWaiterCardOpen(true),
            },
            {
              id: 'share-chef',
              label: tDna(selectedLanguage, 'shareChef', 'Share Menu with Chef'),
              icon: MessageSquare,
              onClick: handleChefWhatsAppShare,
            },
            ...(isNutritionistView
              ? [
                  {
                    id: 'create-rx',
                    label: tDna(selectedLanguage, 'createRx', 'Create Rx / Plan'),
                    icon: Pill,
                    href: `/rx/intake?patient=${encodeURIComponent(patientName)}&dna=${encodeURIComponent(sampleCode)}`,
                  },
                ]
              : []),
            ...(canAccessNutritionist || isAdminUser
              ? [
                  { id: 'doctors-portal', label: isAr ? 'بوابة الأطباء' : 'Doctors Portal', icon: Users, href: '/dr' },
                  { id: 'patients-portal', label: isAr ? 'بوابة المرضى' : 'Patients Portal', icon: User, href: '/patient' },
                ]
              : []),
          ]}
          extraRailContent={
            <div style={{ margin: '10px 16px 4px', paddingTop: '10px', borderTop: '1px solid #e8eaed' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.62rem', fontWeight: 700, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '1px 6px', borderRadius: '4px', letterSpacing: '0.03em' }}>
                  {isAr ? 'معتمد CE-IVD' : 'CE-IVD CERTIFIED'}
                </span>
                <StatusBadge status="active" customLabel={isAr ? 'نشط' : selectedLanguage === 'es' ? 'Activo' : 'Active'} />
              </div>
              <div style={{ fontSize: '0.72rem', color: '#5f6368', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{isAr ? 'العينة:' : selectedLanguage === 'es' ? 'Muestra:' : 'Specimen:'}</span>
                <bdi dir="ltr" className="dna-bidi-ltr">
                  <CopyableId value={sampleCode} displayValue={sampleCode} />
                </bdi>
              </div>
              <div style={{ fontSize: '0.70rem', color: '#5f6368', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div><strong style={{ color: '#3c4043' }}>{isAr ? 'العيادة:' : selectedLanguage === 'es' ? 'Clínica:' : 'Clinic:'}</strong> {clinic}</div>
                <div><strong style={{ color: '#3c4043' }}>{isAr ? 'الأخصائي:' : selectedLanguage === 'es' ? 'Especialista:' : 'Specialist:'}</strong> {currentDoctor}</div>
              </div>
            </div>
          }
          collapseLabel={isAr ? 'طي القائمة' : selectedLanguage === 'es' ? 'Contraer' : 'Collapse'}
          expandLabel={isAr ? 'توسيع' : selectedLanguage === 'es' ? 'Expandir' : 'Expand'}
        >
          {/* ── Main Content Canvas ── */}
          <main className="dna-console-main">
            {isAr && isTranslatingAr && (
              <div style={{ marginBottom: '10px', padding: '7px 12px', borderRadius: '6px', backgroundColor: '#e8f0fe', border: '1px solid #d2e3fc', color: '#1a73e8', fontSize: '0.76rem', fontWeight: 600 }}>
                جاري ترجمة الملاحظات السريرية الدقيقة إلى العربية...
              </div>
            )}

            {/* ══ PATIENT VIEW: 3 FLUID CONTINUOUS SPACES (No 7-screen maze!) ══ */}
            {!isNutritionistView ? (
              <>
                {/* SPACE 1: HOY (Living Today Hero + Auto-Scan Bar + Inline Verdict + Daily Rhythm) */}
                {activePatientSpace === 'today' && (
                  <DnaLivingTodayHub
                    sampleCode={sampleCode}
                    patientName={patientName}
                    language={selectedLanguage}
                    todayPlan={todayPlan}
                    todayPlanAr={todayPlanAr}
                    arData={arData}
                    clinicalProfile={clinicalProfile}
                    checkedGroceryItems={Object.keys(checkedGroceryMap || {}).filter((k) => checkedGroceryMap[k])}
                    groceryCheckedCount={groceryCheckedCount}
                    onAddGroceryItem={toggleGroceryItem}
                    isGroceryItemChecked={isGroceryItemChecked}
                    onOpenFullChat={(opts) => openAtlasScanner(opts || { mode: 'auto' })}
                    onOpenWaiterCard={() => setIsWaiterCardOpen(true)}
                    onInstallShortcut={() => setIsShortcutModalOpen(true)}
                    onNavigateSpace={handleSelectPatientSpace}
                    onShareChef={handleChefWhatsAppShare}
                  />
                )}

                {/* SPACE 2: COMER Y COMPRAR (Meal Plan + 116 Foods + Synchronized Grocery in 1 Flow) */}
                {activePatientSpace === 'eat' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '8px',
                        padding: '10px 14px',
                        backgroundColor: '#ffffff',
                        border: '1px solid #e8eaed',
                        borderRadius: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {[
                          { id: 'dna-sec-mealplan', icon: Calendar, en: '7-Day Menu', es: 'Menú 7 días', ar: 'خطة 7 أيام' },
                          { id: 'dna-sec-foods', icon: Utensils, en: '116 Foods', es: 'Alimentos (116)', ar: 'الأغذية (116)' },
                          { id: 'dna-sec-grocery', icon: ShoppingBag, en: `Grocery (${groceryCheckedCount})`, es: `Compra (${groceryCheckedCount})`, ar: `التسوق (${groceryCheckedCount})` },
                        ].map((anchor) => {
                          const AnchorIcon = anchor.icon;
                          return (
                            <button
                              key={anchor.id}
                              type="button"
                              onClick={() => scrollToSectionAnchor(anchor.id)}
                              className="gcp-btn-secondary"
                              style={{ minHeight: '36px', padding: '5px 11px', borderRadius: '999px', fontSize: '0.76rem' }}
                            >
                              <AnchorIcon size={13} />
                              <span>{anchor[selectedLanguage] || anchor.en}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => openAtlasScanner({ mode: 'auto', action: 'eat_now' })}
                        className="gcp-btn-primary"
                        style={{ minHeight: '36px', padding: '5px 12px', borderRadius: '999px', fontSize: '0.75rem' }}
                      >
                        <Sparkles size={13} />
                        <span>{selectedLanguage === 'es' ? '¿Qué como ahora?' : isAr ? 'ماذا آكل الآن؟' : 'What to eat now?'}</span>
                      </button>
                    </div>

                    <section id="dna-sec-mealplan" style={{ scrollMarginTop: '115px' }}>
                      <DnaWeeklyMealPlan
                        clinicalProfile={clinicalProfile}
                        onShareChefWhatsApp={handleChefWhatsAppShare}
                        language={selectedLanguage}
                        arData={arData}
                        clinic={clinic}
                        sampleCode={sampleCode}
                        patientName={patientName}
                        onAddGroceryItem={toggleGroceryItem}
                        isGroceryItemChecked={isGroceryItemChecked}
                      />
                    </section>

                    <section id="dna-sec-foods" style={{ scrollMarginTop: '115px' }}>
                      <DnaFoodMatrixSection
                        key={`foods-patient-${externalFoodQuery || 'default'}`}
                        clinicalProfile={clinicalProfile}
                        initialViewMode="fagron_matrix"
                        externalSearchQuery={externalFoodQuery}
                        language={selectedLanguage}
                        isGroceryItemChecked={isGroceryItemChecked}
                        onToggleGroceryItem={toggleGroceryItem}
                        onResetGroceryList={resetGroceryChecklist}
                        groceryCheckedCount={groceryCheckedCount}
                        onAnalyzeWithAi={(q) =>
                          openAtlasScanner({
                            mode: 'text_ingredients',
                            prompt:
                              selectedLanguage === 'ar'
                                ? `هل هذا الطعام أو المنتج مناسب لتقريري الجيني: ${q}`
                                : selectedLanguage === 'es'
                                  ? `Analiza si puedo comer o tomar esto según mi ADN: ${q}`
                                  : `Analyze whether "${q}" fits my DNA report and explain any triggers or swaps.`,
                          })
                        }
                      />
                    </section>

                    <section id="dna-sec-grocery" style={{ scrollMarginTop: '115px' }}>
                      <DnaGroceryChecklist
                        supermarketGroceryList={clinicalProfile?.supermarketGroceryList || []}
                        isItemChecked={isGroceryItemChecked}
                        onToggleItem={toggleGroceryItem}
                        onResetList={resetGroceryChecklist}
                        checkedCount={groceryCheckedCount}
                        clinic={clinic}
                        primaryRegion={clinicalProfile?.ancestralMetabolicProfile?.primaryRegion}
                        language={selectedLanguage}
                      />
                    </section>

                    {groceryCheckedCount > 0 && (
                      <div
                        style={{
                          position: 'sticky',
                          bottom: '76px',
                          display: 'flex',
                          justifyContent: 'flex-end',
                          pointerEvents: 'none',
                          zIndex: 25,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => scrollToSectionAnchor('dna-sec-grocery')}
                          style={{
                            pointerEvents: 'auto',
                            minHeight: '42px',
                            padding: '8px 14px',
                            borderRadius: '999px',
                            border: '1px solid #a8dab5',
                            backgroundColor: '#137333',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '7px',
                            boxShadow: '0 4px 14px rgba(19, 115, 51, 0.28)',
                            cursor: 'pointer',
                          }}
                        >
                          <ShoppingBag size={14} />
                          <span>
                            {selectedLanguage === 'es'
                              ? `Mi lista (${groceryCheckedCount})`
                              : isAr
                                ? `قائمتي (${groceryCheckedCount})`
                                : `My Bag (${groceryCheckedCount})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* SPACE 3: MI ADN (Continuous Visual Story: Priorities -> Ancestry -> Supplements -> PDFs) */}
                {activePatientSpace === 'dna' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                        padding: '10px 14px',
                        backgroundColor: '#ffffff',
                        border: '1px solid #e8eaed',
                        borderRadius: '12px',
                      }}
                    >
                      {[
                        { id: 'dna-sec-priorities', icon: Dna, en: '5 Body Priorities', es: '5 Prioridades ADN', ar: 'أولوياتك الـ 5' },
                        { id: 'dna-sec-ancestry', icon: Globe, en: 'Ancestral Origins', es: 'Orígenes', ar: 'الأصول' },
                        { id: 'dna-sec-prescription', icon: Pill, en: 'Supplements', es: 'Suplementos', ar: 'المكملات' },
                        { id: 'dna-sec-downloads', icon: FileText, en: 'PDF Dossiers', es: 'Descargar PDF', ar: 'ملفات PDF' },
                      ].map((anchor) => {
                        const AnchorIcon = anchor.icon;
                        return (
                          <button
                            key={anchor.id}
                            type="button"
                            onClick={() => scrollToSectionAnchor(anchor.id)}
                            className="gcp-btn-secondary"
                            style={{ minHeight: '36px', padding: '5px 11px', borderRadius: '999px', fontSize: '0.76rem' }}
                          >
                            <AnchorIcon size={13} />
                            <span>{anchor[selectedLanguage] || anchor.en}</span>
                          </button>
                        );
                      })}
                    </div>

                    <section id="dna-sec-priorities" style={{ scrollMarginTop: '115px' }}>
                      <DnaPrioritiesSection
                        clinicalProfile={clinicalProfile}
                        patientName={patientName}
                        sampleCode={sampleCode}
                        audienceMode="patient"
                        language={selectedLanguage}
                        arData={arData}
                        anthropometrics={anthropometrics}
                        onSaveAnthropometrics={handleSaveAnthropometrics}
                        bloodLabs={bloodLabs}
                        onSaveBloodLabs={handleSaveBloodLabs}
                        onRawSnpsLoaded={handleRawSnpsLoaded}
                      />
                    </section>

                    <section id="dna-sec-ancestry" style={{ scrollMarginTop: '115px' }}>
                      <DnaAncestryHeritageSection
                        clinicalProfile={clinicalProfile}
                        language={selectedLanguage}
                        arData={arData}
                      />
                    </section>

                    <section id="dna-sec-prescription" style={{ scrollMarginTop: '115px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '0.9rem',
                        }}
                      >
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '4px 10px', borderRadius: '999px' }}>
                          {prescriptionModality === 'modalityB'
                            ? selectedLanguage === 'es'
                              ? 'Plan Recomendado · 3 Cápsulas Diarias'
                              : isAr
                                ? 'الخطة الموصى بها · 3 كبسولات يومياً'
                                : 'Recommended Daily Plan · 3 Capsules'
                            : selectedLanguage === 'es'
                              ? 'Alternativa · Compra en Farmacia Local'
                              : isAr
                                ? 'البديل · الشراء من الصيدلية المحلية'
                                : 'Alternative · Local Retail Pharmacy'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPrescriptionModality((prev) => (prev === 'modalityB' ? 'modalityA' : 'modalityB'))
                          }
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#1a73e8',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            padding: '4px 2px',
                          }}
                        >
                          {prescriptionModality === 'modalityB'
                            ? selectedLanguage === 'es'
                              ? '¿Prefieres comprarlo en farmacia local?'
                              : isAr
                                ? 'هل تفضل الشراء من صيدلية محلية؟'
                                : 'Prefer local pharmacy OTC options?'
                            : selectedLanguage === 'es'
                              ? 'Volver al plan recomendado (3 cápsulas)'
                              : isAr
                                ? 'العودة إلى الخطة الموصى بها (3 كبسولات)'
                                : 'Back to recommended 3-capsule plan'}
                        </button>
                      </div>

                      {prescriptionModality === 'modalityB' ? (
                        <DnaCompoundingPrescription
                          clinicalProfile={clinicalProfile}
                          threeCapsuleProtocol={clinicalProfile?.threeCapsuleProtocol}
                          treatmentCycle={clinicalProfile?.treatmentCycle}
                          language={selectedLanguage}
                          arData={arData}
                        />
                      ) : (
                        <DnaLocalPharmacyOptionA
                          clinicalProfile={clinicalProfile}
                          clinic={clinic}
                          primaryRegion={clinicalProfile?.ancestralMetabolicProfile?.primaryRegion}
                          language={selectedLanguage}
                        />
                      )}
                    </section>

                    <section id="dna-sec-downloads" style={{ scrollMarginTop: '115px' }}>
                      <DnaDownloadsSection
                        mealPlanPdfUrl={mealPlanPdfUrl}
                        pdfDownloadUrl={pdfDownloadUrl}
                        mealPlanPdfUrlLight={mealPlanPdfUrlLight}
                        pdfDownloadUrlLight={pdfDownloadUrlLight}
                        audienceMode="patient"
                        language={selectedLanguage}
                      />
                    </section>
                  </div>
                )}
              </>
            ) : (
              <>
            {/* ══ NUTRITIONIST CLINICAL VIEW: FULL 7-CHAPTER CONSOLE ══ */}
            {/* Today's Precision Quick Card */}
            {activeChapter === 'priorities' && todayPlan && (
              <div
                className="dna-section-card"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #dadce0',
                  borderInlineStart: '4px solid #1a73e8',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
                }}
              >
                <div style={{ minWidth: '200px', flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '1px 7px', borderRadius: '999px' }}>
                      {tDna(selectedLanguage, 'todayBadge', 'Today')} · {isAr ? AR_DAY_NAME_MAP[todayPlan.dayName] || todayPlan.dayName : todayPlan.dayName}
                    </span>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
                      {tDna(selectedLanguage, 'todayQuickTitle', "Today's Precision Snapshot")}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124', marginTop: '4px' }}>
                    {todayPlanAr?.themeAr || todayPlan.themeEn}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => handleSelectChapter('mealplan')}
                    className="gcp-btn-secondary"
                    style={{ fontSize: '0.76rem', minHeight: '40px', padding: '6px 12px' }}
                  >
                    <Calendar size={14} />
                    <span>{tDna(selectedLanguage, 'todayMenuCta', "Today's Menu")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.innerWidth < 900) {
                        setIsMobileSearchOpen(true);
                      } else {
                        const input = document.getElementById('gcp-omnibox-search');
                        input?.focus();
                        setIsSearchOpen(true);
                      }
                    }}
                    className="gcp-btn-secondary"
                    style={{ fontSize: '0.76rem', minHeight: '40px', padding: '6px 12px' }}
                  >
                    <Search size={14} />
                    <span>{tDna(selectedLanguage, 'canIEatCta', 'Can I eat this?')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAtlasScanner({ mode: 'auto' })}
                    className="gcp-btn-secondary"
                    style={{ fontSize: '0.76rem', minHeight: '40px', padding: '6px 12px' }}
                  >
                    <Sparkles size={14} />
                    <span>{tDna(selectedLanguage, 'mobileScanAiLabel', 'Scan · AI')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* High-Discoverability Multimodal Nutrition Scanner Strip (Chapter 1) */}
            {activeChapter === 'priorities' && (
              <DnaNutritionScannerStrip
                language={selectedLanguage}
                onLaunchScanner={(mode, opts) => openAtlasScanner({ mode, action: opts?.action || '' })}
                onOpenWaiterCard={() => setIsWaiterCardOpen(true)}
                onInstallShortcut={() => setIsShortcutModalOpen(true)}
              />
            )}

            {/* Executive Roadmap (Chapter 1 only) */}
            {activeChapter === 'priorities' && showRoadmap && (
              <DnaReportRoadmap
                onSelectSection={(sec) => {
                  if (sec === 'priorities') handleSelectChapter('priorities');
                  if (sec === 'mealplan') handleSelectChapter('mealplan');
                  if (sec === 'prescription') handleSelectChapter('prescription');
                }}
                onSetFoodViewMode={() => handleSelectChapter('foods')}
                onDismiss={() => setShowRoadmap(false)}
                language={selectedLanguage}
              />
            )}

            {/* Chapter 1: DNA Priorities & Plate Sequencing */}
            {activeChapter === 'priorities' && (
              <DnaPrioritiesSection
                clinicalProfile={clinicalProfile}
                patientName={patientName}
                sampleCode={sampleCode}
                audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
                language={selectedLanguage}
                arData={arData}
                anthropometrics={anthropometrics}
                onSaveAnthropometrics={handleSaveAnthropometrics}
                bloodLabs={bloodLabs}
                onSaveBloodLabs={handleSaveBloodLabs}
                onRawSnpsLoaded={handleRawSnpsLoaded}
              />
            )}

            {/* Chapter 2: Ancestral Origins & Metabolic Heritage */}
            {activeChapter === 'ancestry' && (
              <DnaAncestryHeritageSection
                clinicalProfile={clinicalProfile}
                language={selectedLanguage}
                arData={arData}
              />
            )}

            {/* Chapter 3: Complete Food List & 17-Family Matrix */}
            {activeChapter === 'foods' && (
              <>
                <DnaNutritionScannerStrip
                  language={selectedLanguage}
                  compact
                  onLaunchScanner={(mode, opts) => openAtlasScanner({ mode, action: opts?.action || '' })}
                />
                <DnaFoodMatrixSection
                  key={`foods-${externalFoodQuery || 'default'}`}
                  clinicalProfile={clinicalProfile}
                  initialViewMode="fagron_matrix"
                  externalSearchQuery={externalFoodQuery}
                  language={selectedLanguage}
                  isGroceryItemChecked={isGroceryItemChecked}
                  onToggleGroceryItem={toggleGroceryItem}
                  onResetGroceryList={resetGroceryChecklist}
                  groceryCheckedCount={groceryCheckedCount}
                  onAnalyzeWithAi={(q) =>
                    openAtlasScanner({
                      mode: 'text_ingredients',
                      prompt:
                        selectedLanguage === 'ar'
                          ? `هل هذا الطعام أو المنتج مناسب لتقريري الجيني: ${q}`
                          : selectedLanguage === 'es'
                            ? `Analiza si puedo comer o tomar esto según mi ADN: ${q}`
                            : `Analyze whether "${q}" fits my DNA report and explain any triggers or swaps.`,
                    })
                  }
                />
              </>
            )}

            {/* Chapter 4: 7-Day Precision Meal Plan & 24h Routine */}
            {activeChapter === 'mealplan' && (
              <>
                <DnaNutritionScannerStrip
                  language={selectedLanguage}
                  compact
                  onLaunchScanner={(mode, opts) => openAtlasScanner({ mode, action: opts?.action || '' })}
                />
                <DnaWeeklyMealPlan
                  clinicalProfile={clinicalProfile}
                  onShareChefWhatsApp={handleChefWhatsAppShare}
                  language={selectedLanguage}
                  arData={arData}
                  clinic={clinic}
                  sampleCode={sampleCode}
                  patientName={patientName}
                  onAddGroceryItem={toggleGroceryItem}
                  isGroceryItemChecked={isGroceryItemChecked}
                />
              </>
            )}

            {/* Chapter 5: Supermarket Grocery Checklist */}
            {activeChapter === 'grocery' && (
              <>
                <DnaNutritionScannerStrip
                  language={selectedLanguage}
                  compact
                  onLaunchScanner={(mode, opts) => openAtlasScanner({ mode, action: opts?.action || '' })}
                />
                <DnaGroceryChecklist
                  supermarketGroceryList={clinicalProfile?.supermarketGroceryList || []}
                  isItemChecked={isGroceryItemChecked}
                  onToggleItem={toggleGroceryItem}
                  onResetList={resetGroceryChecklist}
                  checkedCount={groceryCheckedCount}
                  clinic={clinic}
                  primaryRegion={clinicalProfile?.ancestralMetabolicProfile?.primaryRegion}
                  language={selectedLanguage}
                />
              </>
            )}

            {/* Chapter 6: Pharmacy Prescription (Compounded vs Local OTC) */}
            {activeChapter === 'prescription' && (
              <div>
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
                    flexWrap: 'wrap',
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
                      cursor: 'pointer',
                    }}
                  >
                    <Pill size={14} style={{ flexShrink: 0 }} />
                    <span>
                      {tDna(selectedLanguage, 'optionBShort', 'Option B: 3-Capsule')}
                      <span className="dna-hide-mobile"> {tDna(selectedLanguage, 'recommendedTag', 'Compounded (Recommended)')}</span>
                    </span>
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
                      cursor: 'pointer',
                    }}
                  >
                    <ShoppingBag size={14} style={{ flexShrink: 0 }} />
                    <span>{tDna(selectedLanguage, 'optionAShort', 'Option A: Local Retail OTC')}</span>
                  </button>
                </div>

                {prescriptionModality === 'modalityB' ? (
                  <DnaCompoundingPrescription
                    clinicalProfile={clinicalProfile}
                    threeCapsuleProtocol={clinicalProfile?.threeCapsuleProtocol}
                    treatmentCycle={clinicalProfile?.treatmentCycle}
                    language={selectedLanguage}
                    arData={arData}
                  />
                ) : (
                  <DnaLocalPharmacyOptionA
                    clinicalProfile={clinicalProfile}
                    clinic={clinic}
                    primaryRegion={clinicalProfile?.ancestralMetabolicProfile?.primaryRegion}
                    language={selectedLanguage}
                  />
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
                audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
                language={selectedLanguage}
              />
            )}
              </>
            )}
          </main>
        </AtlasLeftRailLayout>
      </div>

      {/* ── Dynamically Loaded Overlays (Zero bundle cost until opened) ── */}
      {isLoginModalOpen && (
        <DnaLoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          initialRole={loginRole}
          sampleCode={sampleCode}
          language={selectedLanguage}
          onNutritionistAuthenticated={(token) => {
            setNutritionistToken(token);
            setCanAccessNutritionist(true);
            setAudienceMode('nutritionist');
          }}
        />
      )}

      {isHelpDrawerOpen && (
        <DnaHelpDrawer
          isOpen={isHelpDrawerOpen}
          onClose={() => setIsHelpDrawerOpen(false)}
          clinic={clinic}
          doctor={currentDoctor}
          language={selectedLanguage}
          onWhatsAppShare={handleWhatsAppShare}
        />
      )}

      {isQrModalOpen && (
        <DnaQrModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          patientName={patientName}
          sampleCode={sampleCode}
          patientPortalUrl={patientPortalUrl}
          copilotUrl={initialCopilotUrl}
          canAccessNutritionist={canAccessNutritionist}
          nutritionistPortalUrl={nutritionistPortalUrl}
          language={selectedLanguage}
        />
      )}

      {isAiDrawerOpen && (
        <DnaAtlasAiDrawer
          key={`dna-ai-${aiLaunchSeq}`}
          isOpen={isAiDrawerOpen}
          onClose={() => setIsAiDrawerOpen(false)}
          sampleCode={sampleCode}
          patientName={patientName}
          language={selectedLanguage}
          audienceMode={isNutritionistView ? 'nutritionist' : 'patient'}
          activeChapter={activeChapter}
          nutritionistToken={nutritionistToken}
          onSelectChapter={handleSelectChapter}
          onAddGroceryItem={toggleGroceryItem}
          isGroceryItemChecked={isGroceryItemChecked}
          checkedGroceryItems={Object.keys(checkedGroceryMap || {}).filter((k) => checkedGroceryMap[k])}
          initialPrompt={aiInitialPrompt}
          initialScanMode={aiScanMode}
          initialAction={aiInitialAction}
          shareCopilotUrl={initialCopilotUrl}
        />
      )}

      {isWaiterCardOpen && (
        <DnaWaiterCardModal
          isOpen={isWaiterCardOpen}
          onClose={() => setIsWaiterCardOpen(false)}
          initialLanguage={selectedLanguage}
        />
      )}

      {isShortcutModalOpen && (
        <DnaMobileShortcutModal
          isOpen={isShortcutModalOpen}
          onClose={() => setIsShortcutModalOpen(false)}
          directScannerUrl={initialCopilotUrl || `${patientPortalUrl}&openScanner=1`}
          deferredInstallPrompt={deferredInstallPrompt}
          onTriggerNativeInstall={async () => {
            if (!deferredInstallPrompt) return;
            try {
              deferredInstallPrompt.prompt();
              await deferredInstallPrompt.userChoice;
              setDeferredInstallPrompt(null);
              setIsShortcutModalOpen(false);
            } catch { /* ignore */ }
          }}
          language={selectedLanguage}
        />
      )}

      {/* ── Mobile Sticky Bottom Dock (3-Button App Dock for Patients · Clinical Bar for Nutritionists, iOS Safe Area) ── */}
      <div className="dna-mobile-bottom-bar">
        {!isNutritionistView ? (
          <>
            <button
              type="button"
              onClick={() => handleSelectPatientSpace('today')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '9px 8px',
                backgroundColor: activePatientSpace === 'today' ? '#e8f0fe' : '#ffffff',
                color: activePatientSpace === 'today' ? '#1a73e8' : '#5f6368',
                borderRadius: '999px',
                border: activePatientSpace === 'today' ? '1px solid #c5d9f8' : '1px solid #e8eaed',
                fontWeight: activePatientSpace === 'today' ? 700 : 600,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              <Sun size={15} />
              <span>{selectedLanguage === 'es' ? 'Hoy' : isAr ? 'اليوم' : 'Today'}</span>
            </button>

            <button
              type="button"
              onClick={() => openAtlasScanner({ mode: 'auto' })}
              style={{
                flex: 1.25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '10px 10px',
                backgroundColor: '#1a73e8',
                color: '#ffffff',
                borderRadius: '999px',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.79rem',
                boxShadow: '0 3px 10px rgba(26, 115, 232, 0.28)',
                cursor: 'pointer',
              }}
            >
              <Camera size={16} />
              <span>{selectedLanguage === 'es' ? 'Escanear' : isAr ? 'مسح' : 'Scan'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPatientSpace('eat')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '9px 8px',
                backgroundColor: activePatientSpace === 'eat' ? '#e6f4ea' : '#ffffff',
                color: activePatientSpace === 'eat' ? '#137333' : '#5f6368',
                borderRadius: '999px',
                border: activePatientSpace === 'eat' ? '1px solid #ceead6' : '1px solid #e8eaed',
                fontWeight: activePatientSpace === 'eat' ? 700 : 600,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              <Utensils size={15} />
              <span>{selectedLanguage === 'es' ? 'Comer' : isAr ? 'الأكل' : 'Eat'}</span>
              {groceryCheckedCount > 0 && (
                <span style={{ fontSize: '0.64rem', fontWeight: 800, backgroundColor: '#137333', color: '#ffffff', borderRadius: '999px', padding: '1px 5px' }}>
                  {groceryCheckedCount}
                </span>
              )}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => openAtlasScanner({ mode: 'auto' })}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '10px 8px',
                backgroundColor: '#f8f9fa',
                color: '#1a73e8',
                borderRadius: '4px',
                border: '1px solid #dadce0',
                fontWeight: 600,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} />
              <span>{tDna(selectedLanguage, 'mobileScanAiLabel', 'Scan · AI')}</span>
            </button>

            <button
              type="button"
              onClick={handleChefWhatsAppShare}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '10px 8px',
                backgroundColor: '#ffffff',
                color: '#3c4043',
                borderRadius: '4px',
                border: '1px solid #dadce0',
                fontWeight: 500,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              <MessageSquare size={14} />
              <span>{isAr ? 'الشيف' : 'Chef'}</span>
            </button>

            <a
              href={isNutritionistView ? mealPlanPdfUrl : mealPlanPdfUrlLight}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1.15,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '10px 8px',
                backgroundColor: '#1a73e8',
                color: '#ffffff',
                borderRadius: '4px',
                fontWeight: 600,
                fontSize: '0.76rem',
                textDecoration: 'none',
                textAlign: 'center',
              }}
            >
              <Download size={14} />
              <span>{isNutritionistView ? tDna(selectedLanguage, 'nutritionistPdf', 'Nutritionist PDF') : 'Patient PDF (11p)'}</span>
            </a>
          </>
        )}
      </div>

      {/* ── Responsive & RTL CSS Rules ── */}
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
          gap: 8px;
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
          .dna-search-input {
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
