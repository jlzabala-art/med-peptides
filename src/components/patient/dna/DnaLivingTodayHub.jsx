'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Mic,
  MicOff,
  Send,
  Barcode,
  Zap,
  Utensils,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Circle,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  MessageSquare,
  X,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Flame,
  Pill,
  ChevronDown,
  ChevronUp,
  Link2,
  Loader2,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import DnaNutritionVerdictCard from '@/components/patient/dna/DnaNutritionVerdictCard';

const COPY = {
  en: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    windowMorning: 'Morning fuel · Protein + EVOO',
    windowMidday: 'Main meal window · 1-2-3 plate order',
    windowSnack: 'Afternoon bridge · Craving-proof window',
    windowEvening: 'Light evening reset · Low-starch window',
    nowMealBadge: 'RIGHT NOW',
    slotLabels: { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner', supplements: 'Supplements' },
    done: 'Done',
    markDone: 'Mark eaten',
    swap: 'Swap',
    swapping: 'Finding swaps...',
    undoSwap: 'Original',
    pickSwap: 'Pick a 100% GREEN replacement:',
    askPlaceholder: 'Ask about any food, paste a menu, or tap camera...',
    cameraTitle: 'Auto-Scan Photo (Label · Dish · Menu · Fridge)',
    galleryTitle: 'Upload photo',
    barcodeTitle: 'Scan / Enter Barcode',
    voiceTitle: 'Voice input',
    chipEatNow: 'What should I eat NOW?',
    chipRestaurant: 'Dining out',
    chipInstall: 'Add to phone',
    diningTitle: 'Restaurant Toolkit',
    diningMenuPhoto: 'Snap menu photo',
    diningMenuUrlPlaceholder: 'Paste restaurant QR / menu link...',
    diningMenuGo: 'Analyze menu',
    diningWaiterCard: 'Show Waiter Card (EN/ES/AR)',
    barcodePlaceholder: 'Enter barcode (e.g. 3017620422003)...',
    barcodeScanBtn: 'Check',
    analyzingSteps: [
      'Detecting food, label or menu...',
      'Cross-checking your 116-food DNA matrix...',
      'Preparing your verdict & swaps...',
    ],
    listen: 'Listen',
    stopAudio: 'Stop',
    continueChat: 'Continue in chat',
    waiterCard: 'Waiter Card',
    todayRoutine: "Today's Rhythm",
    streakSuffix: 'd streak',
    adherenceLabel: '7-day score',
    supplementsPreview: "Today's supplements",
    openFullPlan: 'Weekly plan & grocery',
    openMyDna: 'My DNA & PDFs',
    inlineError: 'Could not analyze right now. Try again.',
    barcodeNotFound: 'Barcode not found — try snapping a photo of the ingredients instead.',
    photoReady: 'Photo attached · Tap Send or add a note',
  },
  es: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    windowMorning: 'Arranque metabólico · Proteína + AOVE',
    windowMidday: 'Comida principal · Orden 1-2-3 del plato',
    windowSnack: 'Merienda inteligente · Control de antojos',
    windowEvening: 'Cena ligera · Regeneración nocturna',
    nowMealBadge: 'AHORA TOCA',
    slotLabels: { breakfast: 'Desayuno', lunch: 'Comida', snack: 'Merienda', dinner: 'Cena', supplements: 'Suplementos' },
    done: 'Hecho',
    markDone: 'Ya lo comí',
    swap: 'Cambiar',
    swapping: 'Buscando...',
    undoSwap: 'Original',
    pickSwap: 'Elige una alternativa 100% VERDE:',
    askPlaceholder: 'Pregunta por cualquier alimento o pulsa la cámara...',
    cameraTitle: 'Foto Auto-Detección (Etiqueta · Plato · Carta · Nevera)',
    galleryTitle: 'Subir foto',
    barcodeTitle: 'Código de barras',
    voiceTitle: 'Dictar por voz',
    chipEatNow: '¿Qué como AHORA?',
    chipRestaurant: 'Estoy en un restaurante',
    chipInstall: 'Fijar en mi móvil',
    diningTitle: 'Modo Restaurante',
    diningMenuPhoto: 'Foto de la carta',
    diningMenuUrlPlaceholder: 'Pega el enlace QR o web de la carta...',
    diningMenuGo: 'Analizar carta',
    diningWaiterCard: 'Enseñar Tarjeta al Camarero',
    barcodePlaceholder: 'Código EAN (ej. 3017620422003)...',
    barcodeScanBtn: 'Ver',
    analyzingSteps: [
      'Detectando alimento, etiqueta o carta...',
      'Cruzando con tus 116 alimentos ADN...',
      'Preparando veredicto y alternativas...',
    ],
    listen: 'Escuchar',
    stopAudio: 'Parar',
    continueChat: 'Seguir en chat',
    waiterCard: 'Tarjeta Camarero',
    todayRoutine: 'Tu ritmo de hoy',
    streakSuffix: 'd racha',
    adherenceLabel: 'Adherencia 7d',
    supplementsPreview: 'Tus suplementos de hoy',
    openFullPlan: 'Plan semanal y compra',
    openMyDna: 'Mi ADN y PDFs',
    inlineError: 'No se pudo analizar ahora. Inténtalo de nuevo.',
    barcodeNotFound: 'Código no encontrado — prueba haciendo una foto a los ingredientes.',
    photoReady: 'Foto lista · Pulsa Enviar o añade una nota',
  },
  ar: {
    morning: 'صباح الخير',
    afternoon: 'مساء الخير',
    evening: 'مساء النور',
    windowMorning: 'طاقة الصباح · بروتين وزيت زيتون',
    windowMidday: 'الوجبة الرئيسية · ترتيب الطبق 1-2-3',
    windowSnack: 'وجبة خفيفة ذكية · ضد الرغبة المفاجئة',
    windowEvening: 'عشاء خفيف · راحة وتجديد ليلي',
    nowMealBadge: 'الآن',
    slotLabels: { breakfast: 'الإفطار', lunch: 'الغداء', snack: 'سناك', dinner: 'العشاء', supplements: 'المكملات' },
    done: 'تم',
    markDone: 'تم التناول',
    swap: 'تبديل',
    swapping: 'جاري الاقتراح...',
    undoSwap: 'الأصلي',
    pickSwap: 'اختر بديلاً أخضر 100%:',
    askPlaceholder: 'اسأل عن أي طعام أو اضغط الكاميرا للمسح الفوري...',
    cameraTitle: 'مسح ذكي تلقائي (ملصق · طبق · قائمة · ثلاجة)',
    galleryTitle: 'رفع صورة',
    barcodeTitle: 'الباركود',
    voiceTitle: 'إدخال صوتي',
    chipEatNow: 'ماذا آكل الآن؟',
    chipRestaurant: 'أنا في مطعم',
    chipInstall: 'تثبيت على الهاتف',
    diningTitle: 'أدوات المطعم',
    diningMenuPhoto: 'صورة القائمة',
    diningMenuUrlPlaceholder: 'الصق رابط قائمة المطعم أو QR...',
    diningMenuGo: 'تحليل القائمة',
    diningWaiterCard: 'إظهار بطاقة النادل',
    barcodePlaceholder: 'أدخل الباركود (مثال 3017620422003)...',
    barcodeScanBtn: 'فحص',
    analyzingSteps: [
      'التعرف التلقائي على الطعام أو الملصق...',
      'المطابقة مع 116 غذاءً في تقريرك الجيني...',
      'تجهيز التقييم والبدائل...',
    ],
    listen: 'استمع',
    stopAudio: 'إيقاف',
    continueChat: 'متابعة في المحادثة',
    waiterCard: 'بطاقة النادل',
    todayRoutine: 'إيقاعك اليوم',
    streakSuffix: ' يوم متتالي',
    adherenceLabel: 'التزام 7 أيام',
    supplementsPreview: 'مكملاتك اليوم',
    openFullPlan: 'خطة الأسبوع والتسوق',
    openMyDna: 'تقريري الجيني و PDF',
    inlineError: 'تعذر التحليل الآن، حاول مجدداً.',
    barcodeNotFound: 'الباركود غير موجود — جرب تصوير المكونات بدلاً من ذلك.',
    photoReady: 'الصورة جاهزة · اضغط إرسال',
  },
};

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => {
        const raw = String(reader.result || '');
        const idx = raw.indexOf(',');
        resolve({
          dataUrl: raw,
          base64: idx >= 0 ? raw.slice(idx + 1) : raw,
          mimeType: file.type || 'image/jpeg',
        });
      };
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve({
          dataUrl,
          base64: dataUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getAmbientTheme(hour) {
  if (hour >= 5 && hour < 12) {
    return {
      greetingKey: 'morning',
      windowKey: 'windowMorning',
      slot: 'breakfast',
      Icon: Sun,
      gradient: 'linear-gradient(135deg, #fffdf7 0%, #f4f8ff 100%)',
      accent: '#d97706',
      pillBg: '#fef3c7',
      pillText: '#92400e',
    };
  }
  if (hour >= 12 && hour < 16) {
    return {
      greetingKey: 'afternoon',
      windowKey: 'windowMidday',
      slot: 'lunch',
      Icon: Sun,
      gradient: 'linear-gradient(135deg, #f6fbf8 0%, #f1f7fe 100%)',
      accent: '#137333',
      pillBg: '#e6f4ea',
      pillText: '#137333',
    };
  }
  if (hour >= 16 && hour < 19) {
    return {
      greetingKey: 'afternoon',
      windowKey: 'windowSnack',
      slot: 'snack',
      Icon: Sunset,
      gradient: 'linear-gradient(135deg, #fff9f2 0%, #f5f7ff 100%)',
      accent: '#c2410c',
      pillBg: '#ffedd5',
      pillText: '#9a3412',
    };
  }
  return {
    greetingKey: 'evening',
    windowKey: 'windowEvening',
    slot: 'dinner',
    Icon: Moon,
    gradient: 'linear-gradient(135deg, #f5f7fc 0%, #eef2ff 100%)',
    accent: '#1a73e8',
    pillBg: '#e8f0fe',
    pillText: '#174ea6',
  };
}

function getRecentDateKeys(anchorDateKey, count = 7) {
  if (!anchorDateKey) return [];
  const [y, m, d] = anchorDateKey.split('-').map(Number);
  const base = new Date(y, (m || 1) - 1, d || 1);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    out.push(key);
  }
  return out;
}

export default function DnaLivingTodayHub({
  sampleCode,
  patientName = '',
  language = 'en',
  todayPlan = null,
  todayPlanAr = null,
  arData = null,
  clinicalProfile = null,
  checkedGroceryItems = [],
  groceryCheckedCount = 0,
  onAddGroceryItem,
  isGroceryItemChecked,
  onOpenFullChat,
  onOpenWaiterCard,
  onInstallShortcut,
  onNavigateSpace,
  onShareChef,
}) {
  const c = COPY[language] || COPY.en;
  const isAr = language === 'ar';
  const isEs = language === 'es';
  const firstName = useMemo(() => {
    const raw = String(patientName || '').trim();
    if (!raw) return '';
    return raw.split(/\s+/)[0];
  }, [patientName]);

  // 1-time "Your 3 DNA Golden Rules" onboarding banner (hydration-safe)
  const onboardingKey = `atlas_dna_rules_seen_${sampleCode || 'default'}`;
  const [showGoldenRules, setShowGoldenRules] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    queueMicrotask(() => {
      try {
        const seen = window.localStorage.getItem(onboardingKey) === '1';
        if (!seen) setShowGoldenRules(true);
      } catch {
        setShowGoldenRules(false);
      }
    });
  }, [onboardingKey]);

  const dismissGoldenRules = () => {
    setShowGoldenRules(false);
    try {
      window.localStorage.setItem(onboardingKey, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const topAvoidFoodsText = useMemo(() => {
    const reds = (clinicalProfile?.masterFoodCatalog || []).filter((f) => f.status === 'RED').slice(0, 3);
    if (reds.length === 0) {
      return isAr ? 'السكريات المضافة، حليب البقر والزيوت المكررة' : isEs ? 'Azúcar añadido, lácteo A1 y aceites refinados' : 'Added sugars, A1 cow dairy & seed oils';
    }
    return reds
      .map((f) => (isAr ? f.nameAr || f.nameEn : isEs ? f.nameEs || f.nameEn : f.nameEn))
      .join(', ');
  }, [clinicalProfile, isAr, isEs]);

  const bestDietLabel = useMemo(() => {
    const rec = clinicalProfile?.dietEffectivenessProfile?.recommendedDiet;
    if (!rec) return isAr ? 'نظام البحر المتوسط المخصص' : isEs ? 'Dieta Mediterránea Personalizada' : 'Personalized Mediterranean Diet';
    return isAr ? rec.titleAr || rec.title : isEs ? rec.titleEs || rec.title : rec.title;
  }, [clinicalProfile, isAr, isEs]);

  // Hydration-safe local clock & date key
  const [clockState, setClockState] = useState({ hour: 13, dateKey: '', localTime: '13:00', tz: '' });
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const now = new Date();
      const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const localTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      let tz = '';
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch {
        // Ignore Intl errors
      }
      setClockState({ hour: now.getHours(), dateKey, localTime, tz });
    });
    return () => { active = false; };
  }, []);

  const ambient = useMemo(() => getAmbientTheme(clockState.hour), [clockState.hour]);
  const AmbientIcon = ambient.Icon;

  // Firestore Living State (dailyCheckins + mealSwaps + preferences)
  const [dailyCheckins, setDailyCheckins] = useState({});
  const [mealSwaps, setMealSwaps] = useState({});
  const [preferences, setPreferences] = useState({
    excludedFoodIds: [],
    dislikes: [],
    lifestyleTags: [],
    lifestyleNote: '',
  });
  const [scanAdherence, setScanAdherence] = useState(null);

  useEffect(() => {
    if (!sampleCode) return;
    let active = true;
    fetch(`/api/genomics/patient-state?sampleCode=${encodeURIComponent(sampleCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !data?.state) return;
        if (data.state.dailyCheckins) setDailyCheckins(data.state.dailyCheckins);
        if (data.state.mealSwaps) setMealSwaps(data.state.mealSwaps);
        if (data.state.preferences) setPreferences(data.state.preferences);
      })
      .catch(() => {});

    fetch(`/api/genomics/saved-scans?sampleCode=${encodeURIComponent(sampleCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.scans) || data.scans.length === 0) return;
        let green = 0;
        let amber = 0;
        let red = 0;
        data.scans.slice(0, 20).forEach((s) => {
          const v = String(s?.verdict || '').toUpperCase();
          if (v === 'GREEN') green += 1;
          else if (v === 'RED') red += 1;
          else amber += 1;
        });
        const total = green + amber + red;
        if (total > 0) {
          setScanAdherence(Math.round(((green + amber * 0.5) / total) * 100));
        }
      })
      .catch(() => {});

    return () => { active = false; };
  }, [sampleCode]);

  const todayHabits = useMemo(() => {
    const entry = clockState.dateKey ? dailyCheckins[clockState.dateKey] : null;
    return {
      breakfast: Boolean(entry?.breakfast),
      lunch: Boolean(entry?.lunch),
      dinner: Boolean(entry?.dinner),
      supplements: Boolean(entry?.supplements),
    };
  }, [dailyCheckins, clockState.dateKey]);

  const toggleHabit = (slotKey) => {
    if (!clockState.dateKey) return;
    const nextToday = { ...todayHabits, [slotKey]: !todayHabits[slotKey] };
    const nextAll = { ...dailyCheckins, [clockState.dateKey]: nextToday };
    setDailyCheckins(nextAll);
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, dailyCheckins: nextAll }),
      }).catch(() => {});
    }
  };

  // Living 7-day score & streak (blends check-ins + scans cleanly)
  const progressStats = useMemo(() => {
    const keys = getRecentDateKeys(clockState.dateKey, 7);
    let completedChecks = 0;
    let activeDays = 0;
    let streak = 0;
    let streakBroken = false;

    keys.forEach((k, idx) => {
      const e = dailyCheckins[k];
      const count = e
        ? ['breakfast', 'lunch', 'dinner', 'supplements'].filter((s) => e[s]).length
        : 0;
      if (count > 0) {
        activeDays += 1;
        completedChecks += count;
        if (!streakBroken) streak += 1;
      } else if (idx > 0) {
        streakBroken = true;
      }
    });

    const todayDoneCount = ['breakfast', 'lunch', 'dinner', 'supplements'].filter((s) => todayHabits[s]).length;
    const habitPct = activeDays > 0 ? Math.round((completedChecks / (activeDays * 4)) * 100) : null;

    const pct =
      habitPct !== null && scanAdherence !== null
        ? Math.round(habitPct * 0.6 + scanAdherence * 0.4)
        : habitPct !== null
          ? habitPct
          : scanAdherence !== null
            ? scanAdherence
            : todayDoneCount * 25;

    return { pct: Math.min(100, Math.max(0, pct)), streak, todayDoneCount };
  }, [clockState.dateKey, dailyCheckins, todayHabits, scanAdherence]);

  // Right-now meal + inline 1-click AI swap
  const currentDayNum = todayPlan?.day || 1;
  const currentSlot = ambient.slot;
  const swapKey = `day_${currentDayNum}_${currentSlot}`;
  const swappedMeal = mealSwaps[swapKey];
  const arSlotKey = `${currentSlot}Ar`;
  const defaultMealText = isAr
    ? (todayPlanAr?.[arSlotKey] || todayPlanAr?.[currentSlot] || todayPlan?.[currentSlot] || '')
    : (todayPlan?.[currentSlot] || '');
  const activeMealText = swappedMeal?.mealText || defaultMealText;

  const [isSwappingMeal, setIsSwappingMeal] = useState(false);
  const [swapOptions, setSwapOptions] = useState([]);

  const handleQuickSwap = async () => {
    if (isSwappingMeal || !activeMealText) return;
    setIsSwappingMeal(true);
    setSwapOptions([]);
    try {
      const res = await fetch('/api/genomics/dna-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleCode,
          language,
          action: 'swap_meal',
          scanMode: 'auto',
          clientLocalTime: clockState.localTime,
          clientTimeZone: clockState.tz,
          patientPreferences: preferences,
          checkedGroceryItems,
          message: `Replace Day ${currentDayNum} ${currentSlot} ("${activeMealText}") with 2 fast 100% GREEN alternatives matching my DNA.`,
        }),
      });
      const data = await res.json();
      const items = data?.reply?.nutritionVerdict?.detectedItems || [];
      if (items.length > 0) {
        setSwapOptions(items.slice(0, 2));
      }
    } catch {
      /* ignore */
    } finally {
      setIsSwappingMeal(false);
    }
  };

  const applyHeroSwap = (opt) => {
    const nextEntry = {
      mealText: opt.name,
      swappedAt: new Date().toISOString(),
      ingredients: [],
    };
    const nextSwaps = { ...mealSwaps, [swapKey]: nextEntry };
    setMealSwaps(nextSwaps);
    setSwapOptions([]);
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, mealSwaps: { [swapKey]: nextEntry } }),
      }).catch(() => {});
    }
  };

  const undoHeroSwap = () => {
    const nextSwaps = { ...mealSwaps };
    delete nextSwaps[swapKey];
    setMealSwaps(nextSwaps);
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, mealSwaps: { [swapKey]: null } }),
      }).catch(() => {});
    }
  };

  // Unified Lens Bar state (Text + Camera + Gallery + Barcode + Voice + Restaurant sub-tray + Inline Verdict!)
  const [queryText, setQueryText] = useState('');
  const [attachedPhotos, setAttachedPhotos] = useState([]);
  const [showBarcodeBox, setShowBarcodeBox] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [showRestaurantBox, setShowRestaurantBox] = useState(false);
  const [menuUrlInput, setMenuUrlInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [inlineResult, setInlineResult] = useState(null);
  const [inlineError, setInlineError] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showSupplementsInline, setShowSupplementsInline] = useState(false);

  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const menuCameraRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!isAnalyzing) return undefined;
    const t0 = setTimeout(() => setStepIdx(0), 0);
    const t1 = setTimeout(() => setStepIdx(1), 1600);
    const t2 = setTimeout(() => setStepIdx(2), 3400);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isAnalyzing]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
      }
    };
  }, []);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    setIsSpeaking(false);
  };

  const toggleSpeech = (text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = language === 'es' ? 'es-ES' : isAr ? 'ar-AE' : 'en-US';
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setIsSpeaking(false);
    }
  };

  const runInlineAnalysis = async ({
    text = queryText,
    images = attachedPhotos,
    scanMode = 'auto',
    action = '',
    menuUrl = '',
    barcodeProduct = null,
  } = {}) => {
    const cleanText = String(text || '').trim();
    if (!cleanText && images.length === 0 && !menuUrl && !barcodeProduct && !action) return;

    setIsAnalyzing(true);
    setInlineError('');
    setInlineResult(null);
    stopSpeech();

    try {
      const res = await fetch('/api/genomics/dna-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleCode,
          language,
          scanMode,
          action,
          message:
            cleanText ||
            (action === 'eat_now'
              ? c.chipEatNow
              : menuUrl
                ? `Analyze this restaurant menu: ${menuUrl}`
                : 'Auto-detect this photo and check it against my DNA profile.'),
          images: images.map((im) => ({ base64: im.base64, mimeType: im.mimeType })),
          menuUrl: menuUrl || undefined,
          barcodeProduct: barcodeProduct || undefined,
          clientLocalTime: clockState.localTime,
          clientTimeZone: clockState.tz,
          patientPreferences: preferences,
          checkedGroceryItems,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || c.inlineError);
      }
      setInlineResult({
        prompt: cleanText || (barcodeProduct?.productName || menuUrl || c.chipEatNow),
        answer: data.reply?.answer || '',
        verdict: data.reply?.nutritionVerdict || null,
        chefShareText: data.reply?.chefShareText || null,
        followUps: data.reply?.followUps || [],
      });
      setQueryText('');
      setAttachedPhotos([]);
      setShowRestaurantBox(false);
      setShowBarcodeBox(false);
    } catch (err) {
      setInlineError(err?.message || c.inlineError);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePhotoPicked = async (e, forcedMode = 'auto') => {
    const files = Array.from(e.target.files || []).slice(0, 2);
    e.target.value = '';
    if (files.length === 0) return;
    try {
      const compressed = await Promise.all(files.map(compressImageFile));
      setAttachedPhotos(compressed);
      // 1-Tap Magic: if single camera snap, analyze immediately without making the user tap Send!
      await runInlineAnalysis({
        text: queryText,
        images: compressed,
        scanMode: forcedMode,
      });
    } catch {
      setInlineError(c.inlineError);
    }
  };

  const handleBarcodeSubmit = async (e) => {
    if (e) e.preventDefault();
    const clean = barcodeInput.replace(/\D/g, '').trim();
    if (clean.length < 8) return;
    setIsAnalyzing(true);
    setInlineError('');
    try {
      const r = await fetch(`/api/genomics/barcode?code=${encodeURIComponent(clean)}`);
      const d = await r.json();
      if (!d?.ok || !d?.found) {
        setIsAnalyzing(false);
        setInlineError(c.barcodeNotFound);
        return;
      }
      await runInlineAnalysis({
        text: `Check barcode product: ${d.product?.productName || clean}`,
        scanMode: 'product_label',
        barcodeProduct: d.product,
      });
      setBarcodeInput('');
    } catch {
      setIsAnalyzing(false);
      setInlineError(c.inlineError);
    }
  };

  const toggleVoice = () => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (isListening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      setIsListening(false);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = language === 'es' ? 'es-ES' : isAr ? 'ar-AE' : 'en-US';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setQueryText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  // Extract lightweight today supplements list for inline disclosure
  const quickCapsules = useMemo(() => {
    const raw = clinicalProfile?.threeCapsuleProtocol;
    const list = Array.isArray(raw) ? raw : (raw?.capsules || []);
    return list.slice(0, 3);
  }, [clinicalProfile]);

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressStats.pct / 100);
  const ringStroke = progressStats.pct >= 75 ? '#1e8e3e' : progressStats.pct >= 45 ? '#f29900' : '#1a73e8';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '1.25rem' }}>
      {/* ── 0. FIRST-TIME 3 GOLDEN RULES ONBOARDING CARD ── */}
      {showGoldenRules && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #d2e3fc',
            borderRadius: '14px',
            padding: '14px 16px',
            boxShadow: '0 2px 10px rgba(26, 115, 232, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles size={16} color="#1a73e8" />
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#202124' }}>
                {isAr
                  ? 'قواعدك الذهبية الثلاث من حمضك النووي'
                  : isEs
                    ? 'Tus 3 Reglas de Oro según tu ADN'
                    : 'Your 3 DNA Golden Rules'}
              </span>
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={dismissGoldenRules}
              style={{
                border: 'none',
                background: '#f1f3f4',
                borderRadius: '999px',
                width: '28px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#5f6368',
              }}
            >
              <X size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px' }}>
            <div style={{ backgroundColor: '#e6f4ea', borderRadius: '10px', padding: '10px 12px', fontSize: '0.76rem', color: '#137333' }}>
              <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                {isAr ? '1. أفضل نظام لك' : isEs ? '1. Tu dieta ideal' : '1. Your best diet'}
              </div>
              <div style={{ color: '#202124', fontWeight: 600 }}>{bestDietLabel}</div>
            </div>
            <div style={{ backgroundColor: '#e8f0fe', borderRadius: '10px', padding: '10px 12px', fontSize: '0.76rem', color: '#174ea6' }}>
              <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                {isAr ? '2. ترتيب الطبق 1-2-3' : isEs ? '2. Orden del plato 1-2-3' : '2. 1-2-3 plate order'}
              </div>
              <div style={{ color: '#202124', fontWeight: 600 }}>
                {isAr ? 'خضار ← بروتين ← كربوهيدرات' : isEs ? 'Verdura → Proteína → Carbohidrato' : 'Greens → Protein → Complex carbs'}
              </div>
            </div>
            <div style={{ backgroundColor: '#fce8e6', borderRadius: '10px', padding: '10px 12px', fontSize: '0.76rem', color: '#c5221f' }}>
              <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                {isAr ? '3. تجنب هذه أولاً' : isEs ? '3. Evita principalmente' : '3. Top foods to avoid'}
              </div>
              <div style={{ color: '#202124', fontWeight: 600 }}>{topAvoidFoodsText}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={dismissGoldenRules}
              className="gcp-btn-primary"
              style={{ minHeight: '36px', padding: '0 14px', borderRadius: '999px', fontSize: '0.75rem' }}
            >
              {isAr ? 'فهمت، ابدأ خطة اليوم' : isEs ? 'Entendido, ver mi plan de hoy' : 'Got it, show my plan for today'}
            </button>
          </div>
        </div>
      )}

      {/* ── 1. AMBIENT LIVING HERO ("Your Day Right Now") ── */}
      <section
        style={{
          background: ambient.gradient,
          border: '1px solid rgba(26, 115, 232, 0.14)',
          borderRadius: '16px',
          padding: '18px',
          boxShadow: '0 2px 10px rgba(26, 115, 232, 0.05)',
        }}
      >
        {/* Greeting + Integrated 7-Day Adherence Ring */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: '1 1 220px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 10px', borderRadius: '999px', backgroundColor: ambient.pillBg, color: ambient.pillText, fontSize: '0.70rem', fontWeight: 700, marginBottom: '6px' }}>
              <AmbientIcon size={13} />
              <span>{c[ambient.windowKey]}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#202124', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {c[ambient.greetingKey]}{firstName ? `, ${firstName}` : ''}
            </h1>
          </div>

          {/* Subtle Living Adherence Ring + Streak */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'rgba(255,255,255,0.88)',
              border: '1px solid rgba(218,220,224,0.8)',
              borderRadius: '14px',
              padding: '6px 12px 6px 8px',
            }}
          >
            <div style={{ position: 'relative', width: '50px', height: '50px', flexShrink: 0 }}>
              <svg width="50" height="50" viewBox="0 0 50 50" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="25" cy="25" r={ringRadius} fill="none" stroke="#e8eaed" strokeWidth="5" />
                <circle
                  cx="25"
                  cy="25"
                  r={ringRadius}
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>
              <span
                className="dna-bidi-ltr"
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.70rem',
                  fontWeight: 800,
                  color: '#202124',
                }}
              >
                <bdi dir="ltr">{progressStats.pct}%</bdi>
              </span>
            </div>
            <div>
              <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                {c.adherenceLabel}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.80rem', fontWeight: 700, color: '#202124', marginTop: '1px' }}>
                <Flame size={13} color={progressStats.streak > 0 ? '#ea580c' : '#9aa0a6'} />
                <span>
                  {progressStats.streak > 0 ? (
                    <>
                      <bdi dir="ltr">{progressStats.streak}</bdi>
                      {c.streakSuffix}
                    </>
                  ) : (
                    <bdi dir="ltr">{progressStats.todayDoneCount}/4</bdi>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right-Now Meal Card inside the Hero (Zero screen switching!) */}
        {activeMealText && (
          <div
            style={{
              marginTop: '14px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '13px 14px',
              border: '1px solid rgba(218,220,224,0.85)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 230px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#137333', backgroundColor: '#e6f4ea', padding: '2px 7px', borderRadius: '999px', letterSpacing: '0.03em' }}>
                    {c.nowMealBadge} · {c.slotLabels[currentSlot]}
                  </span>
                  {swappedMeal && (
                    <button
                      type="button"
                      onClick={undoHeroSwap}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#5f6368',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        cursor: 'pointer',
                        padding: '2px 4px',
                      }}
                    >
                      <RotateCcw size={11} />
                      <span>{c.undoSwap}</span>
                    </button>
                  )}
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#202124', lineHeight: 1.4 }}>
                  {activeMealText}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {currentSlot !== 'snack' && (
                  <button
                    type="button"
                    onClick={() => toggleHabit(currentSlot)}
                    style={{
                      minHeight: '40px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      border: todayHabits[currentSlot] ? '1px solid #1e8e3e' : '1px solid #dadce0',
                      backgroundColor: todayHabits[currentSlot] ? '#e6f4ea' : '#ffffff',
                      color: todayHabits[currentSlot] ? '#137333' : '#3c4043',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                    }}
                  >
                    {todayHabits[currentSlot] ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                    <span>{todayHabits[currentSlot] ? c.done : c.markDone}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleQuickSwap}
                  disabled={isSwappingMeal}
                  className="gcp-btn-secondary"
                  style={{ minHeight: '40px', padding: '6px 11px', borderRadius: '999px', fontSize: '0.76rem' }}
                >
                  {isSwappingMeal ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  <span>{isSwappingMeal ? c.swapping : c.swap}</span>
                </button>
              </div>
            </div>

            {/* Inline 2-Option GREEN Swap Picker */}
            {swapOptions.length > 0 && (
              <div style={{ paddingTop: '8px', borderTop: '1px dashed #e8eaed', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#137333' }}>{c.pickSwap}</span>
                  <button
                    type="button"
                    onClick={() => setSwapOptions([])}
                    style={{ border: 'none', background: 'transparent', color: '#5f6368', cursor: 'pointer', padding: '2px' }}
                  >
                    <X size={14} />
                  </button>
                </div>
                {swapOptions.map((opt, idx) => (
                  <button
                    key={`hero-swap-${idx}`}
                    type="button"
                    onClick={() => applyHeroSwap(opt)}
                    style={{
                      textAlign: 'start',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid #ceead6',
                      backgroundColor: '#f6fbf7',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#137333' }}>{opt.name}</span>
                    {opt.reason && <span style={{ fontSize: '0.73rem', color: '#5f6368' }}>{opt.reason}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── 2. UNIFIED GOOGLE-LENS-STYLE ASK / AUTO-SCAN BAR ── */}
        <div style={{ marginTop: '14px' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runInlineAnalysis();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#ffffff',
              border: '1.5px solid #c5d9f8',
              borderRadius: '14px',
              padding: '6px 8px 6px 12px',
              boxShadow: '0 2px 8px rgba(26, 115, 232, 0.08)',
            }}
          >
            <Sparkles size={17} color="#1a73e8" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={c.askPlaceholder}
              className="dna-search-input"
              style={{
                flex: 1,
                minWidth: 0,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '0.90rem',
                color: '#202124',
                padding: '6px 2px',
              }}
            />

            {/* Hidden Native Camera & Gallery Inputs (Auto-detect label/dish/menu/fridge!) */}
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handlePhotoPicked(e, 'auto')}
              style={{ display: 'none' }}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handlePhotoPicked(e, 'auto')}
              style={{ display: 'none' }}
            />
            <input
              ref={menuCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handlePhotoPicked(e, 'restaurant_menu')}
              style={{ display: 'none' }}
            />

            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              title={c.cameraTitle}
              aria-label={c.cameraTitle}
              style={{
                minWidth: '40px',
                minHeight: '40px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#e8f0fe',
                color: '#1a73e8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Camera size={18} />
            </button>

            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              title={c.galleryTitle}
              aria-label={c.galleryTitle}
              style={{
                minWidth: '38px',
                minHeight: '40px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#5f6368',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <ImageIcon size={17} />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowBarcodeBox((v) => !v);
                setShowRestaurantBox(false);
              }}
              title={c.barcodeTitle}
              aria-label={c.barcodeTitle}
              style={{
                minWidth: '38px',
                minHeight: '40px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: showBarcodeBox ? '#e8f0fe' : 'transparent',
                color: showBarcodeBox ? '#1a73e8' : '#5f6368',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Barcode size={17} />
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              title={c.voiceTitle}
              aria-label={c.voiceTitle}
              style={{
                minWidth: '38px',
                minHeight: '40px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isListening ? '#fce8e6' : 'transparent',
                color: isListening ? '#c5221f' : '#5f6368',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isListening ? <MicOff size={17} /> : <Mic size={17} />}
            </button>

            {(queryText.trim() || attachedPhotos.length > 0) && (
              <button
                type="submit"
                disabled={isAnalyzing}
                className="gcp-btn-primary"
                style={{ minWidth: '40px', minHeight: '40px', padding: '0 12px', borderRadius: '10px', flexShrink: 0 }}
              >
                <Send size={15} className={isAr ? 'dna-rtl-flip' : undefined} />
              </button>
            )}
          </form>

          {/* 3 Calm Contextual Quick-Chips (Zero Clutter) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => runInlineAnalysis({ text: c.chipEatNow, action: 'eat_now', scanMode: 'auto' })}
              disabled={isAnalyzing}
              style={{
                minHeight: '38px',
                padding: '6px 13px',
                borderRadius: '999px',
                border: '1px solid #c5d9f8',
                backgroundColor: '#ffffff',
                color: '#1a73e8',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Zap size={14} />
              <span>{c.chipEatNow}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowRestaurantBox((v) => !v);
                setShowBarcodeBox(false);
              }}
              style={{
                minHeight: '38px',
                padding: '6px 13px',
                borderRadius: '999px',
                border: showRestaurantBox ? '1px solid #1a73e8' : '1px solid #dadce0',
                backgroundColor: showRestaurantBox ? '#e8f0fe' : '#ffffff',
                color: showRestaurantBox ? '#174ea6' : '#3c4043',
                fontSize: '0.78rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Utensils size={14} />
              <span>{c.chipRestaurant}</span>
            </button>

            {onInstallShortcut && (
              <button
                type="button"
                onClick={onInstallShortcut}
                style={{
                  minHeight: '38px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#ffffff',
                  color: '#5f6368',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                <Smartphone size={14} />
                <span>{c.chipInstall}</span>
              </button>
            )}
          </div>

          {/* Expandable Inline Barcode Tray */}
          {showBarcodeBox && (
            <form
              onSubmit={handleBarcodeSubmit}
              style={{
                marginTop: '10px',
                display: 'flex',
                gap: '8px',
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '10px',
                padding: '8px 10px',
              }}
            >
              <input
                type="text"
                inputMode="numeric"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder={c.barcodePlaceholder}
                className="dna-search-input"
                style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: '0.86rem' }}
              />
              <button type="submit" className="gcp-btn-primary" style={{ minHeight: '38px', padding: '6px 14px', borderRadius: '8px', fontSize: '0.78rem' }}>
                {c.barcodeScanBtn}
              </button>
            </form>
          )}

          {/* Expandable Inline Restaurant Toolkit (Menu Photo / QR Link + Waiter Card together!) */}
          {showRestaurantBox && (
            <div
              style={{
                marginTop: '10px',
                backgroundColor: '#ffffff',
                border: '1px solid #d2e3fc',
                borderRadius: '12px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#174ea6' }}>{c.diningTitle}</span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => menuCameraRef.current?.click()}
                    className="gcp-btn-secondary"
                    style={{ minHeight: '38px', padding: '6px 12px', borderRadius: '8px', fontSize: '0.76rem' }}
                  >
                    <Camera size={14} />
                    <span>{c.diningMenuPhoto}</span>
                  </button>
                  {onOpenWaiterCard && (
                    <button
                      type="button"
                      onClick={onOpenWaiterCard}
                      className="gcp-btn-primary"
                      style={{ minHeight: '38px', padding: '6px 12px', borderRadius: '8px', fontSize: '0.76rem' }}
                    >
                      <ShieldCheck size={14} />
                      <span>{c.diningWaiterCard}</span>
                    </button>
                  )}
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (menuUrlInput.trim()) {
                    runInlineAnalysis({ menuUrl: menuUrlInput.trim(), scanMode: 'restaurant_menu' });
                    setMenuUrlInput('');
                  }
                }}
                style={{ display: 'flex', gap: '6px' }}
              >
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #dadce0', borderRadius: '8px', padding: '0 10px' }}>
                  <Link2 size={14} color="#5f6368" />
                  <input
                    type="url"
                    value={menuUrlInput}
                    onChange={(e) => setMenuUrlInput(e.target.value)}
                    placeholder={c.diningMenuUrlPlaceholder}
                    className="dna-search-input"
                    style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', padding: '8px 0', fontSize: '0.84rem' }}
                  />
                </div>
                <button type="submit" className="gcp-btn-secondary" style={{ minHeight: '38px', padding: '6px 12px', borderRadius: '8px', fontSize: '0.76rem' }}>
                  {c.diningMenuGo}
                </button>
              </form>
            </div>
          )}

          {/* Inline Progress State */}
          {isAnalyzing && (
            <div
              style={{
                marginTop: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #d2e3fc',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: '#174ea6',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <Loader2 size={16} className="animate-spin" style={{ flexShrink: 0 }} />
              <span>{c.analyzingSteps[stepIdx] || c.analyzingSteps[0]}</span>
            </div>
          )}

          {/* Inline Error */}
          {inlineError && !isAnalyzing && (
            <div
              style={{
                marginTop: '10px',
                backgroundColor: '#fce8e6',
                border: '1px solid #fad2cf',
                color: '#c5221f',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.80rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span>{inlineError}</span>
              <button type="button" onClick={() => setInlineError('')} style={{ border: 'none', background: 'transparent', color: '#c5221f', cursor: 'pointer' }}>
                <X size={14} />
              </button>
            </div>
          )}

          {/* ── IN-PLACE INLINE VERDICT CARD (No Full-Screen Drawer Jump!) ── */}
          {inlineResult && !isAnalyzing && (
            <div
              style={{
                marginTop: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '14px',
                padding: '14px',
                boxShadow: '0 4px 14px rgba(60, 64, 67, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1a73e8', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Sparkles size={13} />
                  <span>{inlineResult.prompt}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setInlineResult(null);
                  }}
                  style={{ border: 'none', background: '#f1f3f4', borderRadius: '999px', width: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#5f6368' }}
                >
                  <X size={14} />
                </button>
              </div>

              {inlineResult.verdict && (
                <DnaNutritionVerdictCard
                  verdict={inlineResult.verdict}
                  language={language}
                  onAddGroceryItem={onAddGroceryItem}
                  isGroceryItemChecked={isGroceryItemChecked}
                  chefShareText={inlineResult.chefShareText}
                  onShareChef={onShareChef}
                />
              )}

              {inlineResult.answer && (
                <div style={{ fontSize: '0.86rem', color: '#202124', lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                  {inlineResult.answer}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '6px', borderTop: '1px solid #f1f3f4' }}>
                <button
                  type="button"
                  onClick={() => toggleSpeech(inlineResult.answer)}
                  className="gcp-btn-secondary"
                  style={{ minHeight: '36px', padding: '5px 11px', borderRadius: '999px', fontSize: '0.75rem' }}
                >
                  {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  <span>{isSpeaking ? c.stopAudio : c.listen}</span>
                </button>

                {onOpenWaiterCard && (
                  <button
                    type="button"
                    onClick={onOpenWaiterCard}
                    className="gcp-btn-secondary"
                    style={{ minHeight: '36px', padding: '5px 11px', borderRadius: '999px', fontSize: '0.75rem' }}
                  >
                    <ShieldCheck size={14} />
                    <span>{c.waiterCard}</span>
                  </button>
                )}

                {onOpenFullChat && (
                  <button
                    type="button"
                    onClick={() => onOpenFullChat({ mode: 'auto', prompt: '' })}
                    className="gcp-btn-secondary"
                    style={{ minHeight: '36px', padding: '5px 11px', borderRadius: '999px', fontSize: '0.75rem', marginInlineStart: 'auto' }}
                  >
                    <MessageSquare size={14} />
                    <span>{c.continueChat}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── 3. TODAY'S 1-TAP HABIT CHECK-IN STRIP + INLINE SUPPLEMENTS PREVIEW ── */}
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e8eaed',
          borderRadius: '14px',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#202124' }}>{c.todayRoutine}</span>
          {quickCapsules.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSupplementsInline((v) => !v)}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#1a73e8',
                fontSize: '0.75rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
                padding: '4px 6px',
              }}
            >
              <Pill size={13} />
              <span>{c.supplementsPreview}</span>
              {showSupplementsInline ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '8px' }}>
          {['breakfast', 'lunch', 'dinner', 'supplements'].map((slot) => {
            const done = todayHabits[slot];
            return (
              <button
                key={slot}
                type="button"
                onClick={() => toggleHabit(slot)}
                style={{
                  minHeight: '44px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: done ? '1px solid #a8dab5' : '1px solid #e8eaed',
                  backgroundColor: done ? '#e6f4ea' : '#f8f9fa',
                  color: done ? '#137333' : '#3c4043',
                  fontSize: '0.80rem',
                  fontWeight: done ? 700 : 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {done ? <CheckCircle2 size={15} /> : <Circle size={15} color="#9aa0a6" />}
                <span>{c.slotLabels[slot]}</span>
              </button>
            );
          })}
        </div>

        {/* Inline Progressive Disclosure: Today's 3-Capsule / Supplement Schedule */}
        {showSupplementsInline && quickCapsules.length > 0 && (
          <div style={{ paddingTop: '10px', borderTop: '1px solid #f1f3f4', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
            {quickCapsules.map((cap, idx) => {
              const arCap = isAr ? arData?.capsules?.[idx] : null;
              const fallbackArName =
                idx === 0
                  ? 'الكبسولة 1 · استقلاب الصباح'
                  : idx === 1
                    ? 'الكبسولة 2 · التوازن الأيضي'
                    : 'الكبسولة 3 · التجديد المسائي';
              const fallbackArTiming =
                idx === 0 ? 'مع وجبة الإفطار' : idx === 1 ? 'مع وجبة الغداء' : 'قبل النوم بـ 30–60 دقيقة';
              const capTitle = isAr ? arCap?.nameAr || fallbackArName : language === 'es' ? cap.nameEs || cap.nameEn : cap.nameEn || `Formula ${idx + 1}`;
              const capTime = isAr ? arCap?.timingAr || fallbackArTiming : language === 'es' ? cap.timingEs || cap.timingEn : cap.timingEn;
              return (
                <div
                  key={`quick-cap-${idx}`}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8eaed',
                    borderRadius: '10px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#202124' }}>
                    {capTitle}
                  </div>
                  {capTime && (
                    <div style={{ fontSize: '0.72rem', color: '#1a73e8', fontWeight: 600, marginTop: '2px' }}>
                      {capTime}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Fluid Space Bridges (No "7-chapter" maze) */}
        {onNavigateSpace && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid #f1f3f4' }}>
            <button
              type="button"
              onClick={() => onNavigateSpace('eat')}
              className="gcp-btn-secondary"
              style={{ flex: '1 1 170px', minHeight: '42px', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '10px', fontSize: '0.78rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <ShoppingBag size={14} color="#137333" />
                <span>{c.openFullPlan}{groceryCheckedCount > 0 ? ` (${groceryCheckedCount})` : ''}</span>
              </span>
              <ArrowRight size={14} className={isAr ? 'dna-rtl-flip' : undefined} />
            </button>

            <button
              type="button"
              onClick={() => onNavigateSpace('dna')}
              className="gcp-btn-secondary"
              style={{ flex: '1 1 170px', minHeight: '42px', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '10px', fontSize: '0.78rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={14} color="#1a73e8" />
                <span>{c.openMyDna}</span>
              </span>
              <ArrowRight size={14} className={isAr ? 'dna-rtl-flip' : undefined} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
