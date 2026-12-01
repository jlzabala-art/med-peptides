'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  Camera,
  ImagePlus,
  Plus,
  ArrowRight,
  MessageSquare,
  Trash2,
  Tag,
  Utensils,
  FileText,
  BookmarkCheck,
} from 'lucide-react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';
import DnaNutritionVerdictCard from './DnaNutritionVerdictCard';

const DRAWER_COPY = {
  en: {
    title: 'Atlas DNA Copilot & Scanner',
    subtitle: 'Analyze product labels, restaurant menus, dishes & text',
    tabChat: 'Scanner & Chat',
    tabSaved: 'Saved Scans',
    savedEmptyTitle: 'No saved food scans yet',
    savedEmptyBody: 'Every product label, menu, or dish you analyze will be bookmarked here for quick reference at the supermarket or restaurant.',
    clearSaved: 'Clear Saved',
    heroTitle: 'Scan & verify anything against your DNA',
    heroSubtitle: 'Choose a scan mode, snap/upload up to 2 photos (or paste text):',
    modes: [
      { id: 'product_label', title: 'Product Label', hint: 'Snap front + ingredients to detect hidden seed oils, sugar or A1 dairy' },
      { id: 'restaurant_menu', title: 'Restaurant Menu', hint: 'Upload menu photo or screenshot to rank best GREEN dishes & waiter swaps' },
      { id: 'dish_photo', title: 'Dish Photo', hint: 'Check meal fit, 1-2-3 plate order & circadian timing before eating' },
      { id: 'text_ingredients', title: 'Paste Food / Menu Text', hint: 'Paste a delivery item, recipe, or ingredient list for instant traffic light' },
    ],
    modePills: [
      { id: 'auto', label: 'Auto' },
      { id: 'product_label', label: 'Product' },
      { id: 'restaurant_menu', label: 'Menu' },
      { id: 'dish_photo', label: 'Dish' },
      { id: 'text_ingredients', label: 'Text' },
    ],
    quickQuestionsTitle: 'Or tap a quick question:',
    cameraTitle: 'Take photo with Camera',
    galleryTitle: 'Upload from Gallery / Screenshot',
    photosAttached: 'photos attached for DNA analysis',
    photoAttached: 'photo attached for DNA analysis',
    maxTwoError: 'Maximum 2 photos per scan (clear one to add another)',
    imageReadError: 'Could not load selected image',
    networkError: 'Could not reach Atlas DNA AI right now',
    analyzing: 'Scanning ingredients & matching your DNA dossier...',
    openSection: 'Open Section',
    sendChef: 'Send to Chef',
    placeholders: {
      auto: 'Ask, paste food text, or paste a screenshot...',
      product_label: 'Add product name or snap front + ingredients photos...',
      restaurant_menu: 'Paste menu text or upload menu screenshots...',
      dish_photo: 'Describe your dish or attach a meal photo...',
      text_ingredients: 'Paste ingredients, delivery menu, or recipe text...',
    },
  },
  es: {
    title: 'Atlas AI · Escáner Nutricional ADN',
    subtitle: 'Analiza etiquetas, menús, fotos de platos y textos al instante',
    tabChat: 'Escáner y Chat',
    tabSaved: 'Mis Escaneos',
    savedEmptyTitle: 'Aún no tienes escaneos guardados',
    savedEmptyBody: 'Cada etiqueta, carta de restaurante o plato que analices se guardará aquí para consultarlo luego en el súper o restaurante.',
    clearSaved: 'Borrar Guardados',
    heroTitle: 'Escanea y verifica cualquier alimento con tu ADN',
    heroSubtitle: 'Elige un modo, saca/sube hasta 2 fotos (o pega texto):',
    modes: [
      { id: 'product_label', title: 'Etiqueta / Producto', hint: 'Foto frontal + ingredientes para detectar aceites de semillas, azúcar o lácteo A1' },
      { id: 'restaurant_menu', title: 'Menú de Restaurante', hint: 'Sube foto o captura de la carta para ver top platos VERDES y cómo adaptarlos' },
      { id: 'dish_photo', title: 'Foto de Plato', hint: 'Valida tu plato, orden 1-2-3 y horario circadiano antes de comer' },
      { id: 'text_ingredients', title: 'Texto de Comida / Receta', hint: 'Pega un plato de delivery, menú de WhatsApp o lista de ingredientes' },
    ],
    modePills: [
      { id: 'auto', label: 'Auto' },
      { id: 'product_label', label: 'Producto' },
      { id: 'restaurant_menu', label: 'Menú' },
      { id: 'dish_photo', label: 'Plato' },
      { id: 'text_ingredients', label: 'Texto' },
    ],
    quickQuestionsTitle: 'O prueba una consulta rápida:',
    cameraTitle: 'Hacer foto con Cámara',
    galleryTitle: 'Subir de Galería o Captura',
    photosAttached: 'fotos adjuntas para análisis ADN',
    photoAttached: 'foto adjunta para análisis ADN',
    maxTwoError: 'Máximo 2 fotos por análisis (elimina una para añadir otra)',
    imageReadError: 'No se pudo leer la imagen seleccionada',
    networkError: 'No se pudo conectar con Atlas DNA AI ahora mismo',
    analyzing: 'Escaneando ingredientes y cruzando con tu dossier genético...',
    openSection: 'Abrir Sección',
    sendChef: 'Enviar al Chef',
    placeholders: {
      auto: 'Pregunta, pega un menú o una captura...',
      product_label: 'Nombre del producto o adjunta foto frontal + ingredientes...',
      restaurant_menu: 'Pega el texto del menú o sube captura de la carta...',
      dish_photo: 'Describe el plato o adjunta su foto...',
      text_ingredients: 'Pega ingredientes, plato de delivery o receta...',
    },
  },
  ar: {
    title: 'مساعد Atlas · ماسح التغذية الجيني',
    subtitle: 'تحليل ملصقات المنتجات، قوائم المطاعم، صور الأطباق والنصوص',
    tabChat: 'الماسح والمحادثة',
    tabSaved: 'فحوصاتي المحفوظة',
    savedEmptyTitle: 'لا توجد فحوصات محفوظة بعد',
    savedEmptyBody: 'كل ملصق منتج أو قائمة مطعم أو طبق تحلله سيُحفظ هنا للرجوع إليه فوراً أثناء التسوق أو في المطعم.',
    clearSaved: 'مسح المحفوظات',
    heroTitle: 'افحص أي طعام أو منتج وفق حمضك النووي',
    heroSubtitle: 'اختر وضع الفحص وأرفق حتى صورتين (أو الصق النص):',
    modes: [
      { id: 'product_label', title: 'ملصق / منتج غذائي', hint: 'صوّر الواجهة وقائمة المكونات لكشف الزيوت المكررة والسكريات والألبان' },
      { id: 'restaurant_menu', title: 'قائمة المطعم', hint: 'ارفع صورة القائمة أو لقطة شاشة لترتيب أفضل الأطباق الخضراء وتعديلات النادل' },
      { id: 'dish_photo', title: 'صورة طبق جاهز', hint: 'تحقق من توافق الوجبة وترتيب الطبق 1-2-3 والتوقيت الحيوي قبل الأكل' },
      { id: 'text_ingredients', title: 'لصق نص وجبة / وصفة', hint: 'الصق مكونات أو وصفة أو قائمة تطبيق التوصيل للحصول على تقييم فوري' },
    ],
    modePills: [
      { id: 'auto', label: 'تلقائي' },
      { id: 'product_label', label: 'منتج' },
      { id: 'restaurant_menu', label: 'قائمة مطعم' },
      { id: 'dish_photo', label: 'طبق' },
      { id: 'text_ingredients', label: 'نص' },
    ],
    quickQuestionsTitle: 'أو اختر سؤالاً سريعاً:',
    cameraTitle: 'التقاط صورة بالكاميرا',
    galleryTitle: 'رفع من المعرض / لقطة شاشة',
    photosAttached: 'صور مرفقة للتحليل الجيني',
    photoAttached: 'صورة مرفقة للتحليل الجيني',
    maxTwoError: 'الحد الأقصى صورتان لكل فحص',
    imageReadError: 'تعذر قراءة الصورة المختارة',
    networkError: 'تعذر الاتصال بمساعد Atlas AI الآن',
    analyzing: 'جاري فحص المكونات ومطابقتها مع تقريرك الجيني...',
    openSection: 'فتح القسم المختص',
    sendChef: 'إرسال للشيف',
    placeholders: {
      auto: 'اسأل أو الصق نصاً أو صورة وجبة...',
      product_label: 'أضف اسم المنتج أو صوّر الواجهة وقائمة المكونات...',
      restaurant_menu: 'الصق نص القائمة أو ارفع صورة قائمة المطعم...',
      dish_photo: 'صف الطبق أو التقط صورته للتحليل...',
      text_ingredients: 'الصق قائمة المكونات أو الوصفة أو وصف الطبق...',
    },
  },
};

function getModeIcon(id) {
  if (id === 'product_label') return Tag;
  if (id === 'restaurant_menu') return Utensils;
  if (id === 'dish_photo') return Camera;
  return FileText;
}

function getContextualPrompts(language, activeChapter) {
  if (language === 'ar') {
    const byChapter = {
      foods: ['هل الحلوم والخبز الأسمر مناسبان لجيناتي؟', 'أعطني 5 عشاءات سريعة من الأطعمة الخضراء فقط'],
      mealplan: ['بدّل وجبة السلمون بالدجاج أو السمك الأبيض للشيف', 'إذا تدربت الساعة 7 مساءً، متى أتناول العشاء؟'],
      prescription: ['ما الفرق العملي بين 3 كبسولات ومكملات الصيدلية؟', 'هل أتناول القهوة مع المكملات الصباحية؟'],
      grocery: ['اقترح بدائل لبن البقر والسكر في السوبرماركت'],
    };
    return [
      ...(byChapter[activeChapter] || ['كيف أطلب من مطعم لبناني أو خليجي بما يناسب جيناتي؟', 'كيف أرتب جدولي في الصيام أو السفر؟']),
      'اقترح 3 سناكات صحية لا ترفع الإنسولين',
    ];
  }
  if (language === 'es') {
    const byChapter = {
      foods: ['¿Puedo cenar halloumi o pan de masa madre según mi ADN?', 'Dame 5 cenas rápidas solo con alimentos verdes'],
      mealplan: ['Adapta mi comida de hoy para pollo con verduras para el Chef', 'Si entreno a las 19:00, ¿cómo reordeno mis comidas?'],
      prescription: ['¿Diferencia real entre las 3 cápsulas magistrales y farmacia local?', '¿Puedo tomar café con la cápsula de la mañana?'],
      grocery: ['Alternativas sin lácteo A1 disponibles en supermercado'],
    };
    return [
      ...(byChapter[activeChapter] || ['Estoy en un restaurante libanés: ¿qué pido y en qué orden?', '¿Cómo adapto horarios en viaje o ayuno 16h?']),
      '3 snacks saciantes que eviten el efecto rebote',
    ];
  }
  const byChapter = {
    foods: ['Can I eat halloumi or sourdough bread based on my DNA?', 'Give me 5 quick dinners using only Green foods'],
    mealplan: ['Swap today’s salmon dish to chicken + veggies for my Chef', 'If I work out at 7 PM, how should I time dinner?'],
    prescription: ['Real difference between 3-Capsule Compounded vs OTC?', 'Can I take coffee near my morning capsule?'],
    grocery: ['Best dairy-free and seed-oil-free swaps at the supermarket'],
  };
  return [
    ...(byChapter[activeChapter] || ['I’m at a restaurant: what should I order and in what order?', 'How do I adapt timing during 16h fasting or travel?']),
    'Give me 3 craving-proof snacks to prevent rebound',
  ];
}

async function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        // 1400px preserves crisp nutrition facts & menu OCR text while staying <400KB JPEG
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * DNA Patient Atlas AI Pro Drawer
 * Server-grounded multimodal nutrition scanner & copilot (Product Labels, Menus, Dishes, Text),
 * with 2-image OCR compression, saved scan bookmarks, RTL layout, grocery sync & chef sharing.
 */
export default function DnaAtlasAiDrawer({
  isOpen,
  onClose,
  sampleCode,
  patientName,
  language = 'en',
  audienceMode = 'patient',
  activeChapter = 'priorities',
  nutritionistToken = null,
  onSelectChapter,
  onAddGroceryItem,
  isGroceryItemChecked,
  initialPrompt = '',
  initialScanMode = 'auto',
}) {
  const storageKey = `atlas_dna_ai_chat_${sampleCode || 'default'}`;
  const savedScansKey = `atlas_dna_saved_scans_${sampleCode || 'default'}`;

  const [messages, setMessages] = useState([]);
  const [savedScans, setSavedScans] = useState([]);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'saved'
  const [scanMode, setScanMode] = useState(initialScanMode || 'auto');
  const [inputText, setInputText] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingImages, setPendingImages] = useState([]); // up to 2 compressed images
  const [errorMsg, setErrorMsg] = useState(null);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const textInputRef = useRef(null);
  const scrollBottomRef = useRef(null);
  const msgSeqRef = useRef(1);

  const isAr = language === 'ar';
  const isRtl = isRtlLanguage(language);
  const copy = DRAWER_COPY[language] || DRAWER_COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setMessages(parsed);
        }
      } catch {
        // Ignore storage errors
      }
      try {
        const rawSaved = window.localStorage.getItem(savedScansKey);
        if (rawSaved) {
          const parsedSaved = JSON.parse(rawSaved);
          if (Array.isArray(parsedSaved)) setSavedScans(parsedSaved);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey, savedScansKey]);

  useEffect(() => {
    if (activeTab === 'chat' && scrollBottomRef.current) {
      scrollBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, activeTab]);

  if (!isOpen) return null;

  const persistMessages = (nextMsgs) => {
    setMessages(nextMsgs);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(nextMsgs.slice(-16)));
      } catch {
        // Ignore storage quota
      }
    }
  };

  const persistSavedScans = (nextScans) => {
    const trimmed = nextScans.slice(0, 25);
    setSavedScans(trimmed);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(savedScansKey, JSON.stringify(trimmed));
      } catch {
        // Ignore storage quota
      }
    }
  };

  const handleFilesSelected = async (filesList) => {
    const files = Array.from(filesList || []).filter(Boolean);
    if (!files.length) return;
    setErrorMsg(null);
    const availableSlots = Math.max(0, 2 - pendingImages.length);
    if (availableSlots <= 0) {
      setErrorMsg(copy.maxTwoError);
      return;
    }
    try {
      const toProcess = files.slice(0, availableSlots);
      const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
      setPendingImages((prev) => [...prev, ...compressed].slice(0, 2));
      if (files.length > availableSlots) {
        setErrorMsg(copy.maxTwoError);
      }
    } catch {
      setErrorMsg(copy.imageReadError);
    }
  };

  const handleImageInputChange = async (e) => {
    await handleFilesSelected(e.target.files);
    e.target.value = '';
  };

  const handleComposerPaste = async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles = items
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imageFiles.length > 0) {
      e.preventDefault();
      await handleFilesSelected(imageFiles);
    }
  };

  const shareViaWhatsApp = (text) => {
    if (!text || typeof window === 'undefined') return;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const sendMessage = async (overrideText = null, overrideMode = null) => {
    const activeMode = overrideMode || scanMode;
    const query = String(overrideText ?? inputText).trim();
    if ((!query && pendingImages.length === 0) || isLoading) return;

    setErrorMsg(null);
    setActiveTab('chat');
    msgSeqRef.current += 1;
    const userMsg = {
      id: `u_${msgSeqRef.current}`,
      role: 'user',
      text:
        query ||
        (isAr
          ? 'تحليل الصور المرفقة وفق تقرير الحمض النووي'
          : 'Analyze attached photo(s) strictly against my DNA report'),
      scanMode: activeMode,
      previewUrls: pendingImages.map((img) => img.previewUrl),
    };

    const nextHistory = [...messages, userMsg];
    persistMessages(nextHistory);
    if (!overrideText) setInputText('');
    const imgsPayload = pendingImages;
    setPendingImages([]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/genomics/dna-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleCode,
          patientName,
          message: userMsg.text,
          language,
          audienceMode,
          activeChapter,
          scanMode: activeMode,
          nutritionistToken,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          ...(imgsPayload.length > 0
            ? {
                images: imgsPayload.map((img) => ({
                  base64: img.base64,
                  mimeType: img.mimeType,
                })),
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'Request failed');
      }

      const aiReply = json.reply || {};
      msgSeqRef.current += 1;
      const assistantMsg = {
        id: `a_${msgSeqRef.current}`,
        role: 'assistant',
        text: aiReply.answer || '',
        nutritionVerdict: aiReply.nutritionVerdict || null,
        foodBadges: aiReply.foodBadges || [],
        suggestedGroceryItems: aiReply.suggestedGroceryItems || [],
        suggestedChapter: aiReply.suggestedChapter || null,
        chefShareText: aiReply.chefShareText || null,
        followUps: aiReply.followUps || [],
      };
      persistMessages([...nextHistory, assistantMsg]);

      // Bookmark lightweight verdict into Saved Scans (no base64 images stored)
      if (aiReply.nutritionVerdict) {
        msgSeqRef.current += 1;
        const savedRecord = {
          id: `scan_${msgSeqRef.current}_${savedScans.length + 1}`,
          scannedAt: new Date().toISOString(),
          verdict: aiReply.nutritionVerdict,
          chefShareText: aiReply.chefShareText || null,
        };
        persistSavedScans([savedRecord, ...savedScans]);
      }
    } catch (err) {
      setErrorMsg(err?.message || copy.networkError);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = getContextualPrompts(language, activeChapter);

  const badgeColors = (status) => {
    if (status === 'GREEN') return { dot: '#1e8e3e', bg: '#e6f4ea', color: '#137333', border: '#ceead6' };
    if (status === 'AMBER') return { dot: '#f29900', bg: '#fef7e0', color: '#b06000', border: '#fde293' };
    return { dot: '#ea4335', bg: '#fce8e6', color: '#c5221f', border: '#fad2cf' };
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32, 33, 36, 0.45)',
        zIndex: 120,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '470px',
          height: '100%',
          backgroundColor: '#ffffff',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          borderInlineStart: '1px solid #dadce0',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid #dadce0',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#e8f0fe',
                color: '#1a73e8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Sparkles size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {copy.title}
              </div>
              <div style={{ fontSize: '0.67rem', color: '#5f6368', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {copy.subtitle}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {activeTab === 'chat' && messages.length > 0 && (
              <button
                type="button"
                aria-label="Clear chat history"
                onClick={() => persistMessages([])}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#5f6368',
                  minWidth: '40px',
                  minHeight: '40px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              aria-label="Close Atlas AI"
              onClick={onClose}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#5f6368',
                minWidth: '44px',
                minHeight: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Navigation Tabs: Scanner & Chat | Saved Scans */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            borderBottom: '1px solid #dadce0',
            backgroundColor: '#f8f9fa',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            style={{
              minHeight: '40px',
              border: 'none',
              borderBottom: activeTab === 'chat' ? '2px solid #1a73e8' : '2px solid transparent',
              backgroundColor: activeTab === 'chat' ? '#ffffff' : 'transparent',
              color: activeTab === 'chat' ? '#1a73e8' : '#5f6368',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Sparkles size={13} />
            <span>{copy.tabChat}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            style={{
              minHeight: '40px',
              border: 'none',
              borderBottom: activeTab === 'saved' ? '2px solid #1a73e8' : '2px solid transparent',
              backgroundColor: activeTab === 'saved' ? '#ffffff' : 'transparent',
              color: activeTab === 'saved' ? '#1a73e8' : '#5f6368',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <BookmarkCheck size={13} />
            <span>
              {copy.tabSaved} ({savedScans.length})
            </span>
          </button>
        </div>

        {/* Main Scrollable Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', backgroundColor: '#f8f9fa', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {activeTab === 'saved' ? (
            savedScans.length === 0 ? (
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '18px', textAlign: 'center' }}>
                <BookmarkCheck size={24} color="#5f6368" style={{ marginBottom: '6px' }} />
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
                  {copy.savedEmptyTitle}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.5 }}>
                  {copy.savedEmptyBody}
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                  <button
                    type="button"
                    onClick={() => persistSavedScans([])}
                    style={{
                      border: '1px solid #dadce0',
                      backgroundColor: '#ffffff',
                      color: '#5f6368',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      minHeight: '34px',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {copy.clearSaved}
                  </button>
                </div>
                {savedScans.map((rec) => (
                  <div key={rec.id} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px', paddingInline: '2px' }}>
                      <span className="dna-bidi-ltr" style={{ fontSize: '0.67rem', color: '#5f6368' }}>
                        {rec.scannedAt ? new Date(rec.scannedAt).toLocaleDateString() : ''}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove saved scan"
                        onClick={() => persistSavedScans(savedScans.filter((s) => s.id !== rec.id))}
                        style={{ border: 'none', background: 'transparent', color: '#5f6368', cursor: 'pointer', padding: '2px 4px', fontSize: '0.70rem' }}
                      >
                        ×
                      </button>
                    </div>
                    <DnaNutritionVerdictCard
                      verdict={rec.verdict}
                      language={language}
                      onAddGroceryItem={onAddGroceryItem}
                      isGroceryItemChecked={isGroceryItemChecked}
                      chefShareText={rec.chefShareText}
                      onShareChef={shareViaWhatsApp}
                      compact
                    />
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
              {/* Visual 2x2 Scanner Onboarding Capabilities */}
              {messages.length === 0 && (
                <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#202124', marginBottom: '2px' }}>
                    {copy.heroTitle}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#5f6368', marginBottom: '10px' }}>
                    {copy.heroSubtitle}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px', marginBottom: '12px' }}>
                    {copy.modes.map((m) => {
                      const ModeIcon = getModeIcon(m.id);
                      const isActive = scanMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setScanMode(m.id);
                            textInputRef.current?.focus();
                          }}
                          style={{
                            textAlign: 'start',
                            padding: '10px',
                            minHeight: '78px',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: isActive ? '#1a73e8' : '#dadce0',
                            backgroundColor: isActive ? '#e8f0fe' : '#f8f9fa',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isActive ? '#1a73e8' : '#202124', fontSize: '0.76rem', fontWeight: 700 }}>
                            <ModeIcon size={14} style={{ flexShrink: 0 }} />
                            <span>{m.title}</span>
                          </div>
                          <div style={{ fontSize: '0.67rem', color: '#5f6368', lineHeight: 1.35 }}>
                            {m.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#5f6368', marginBottom: '6px' }}>
                    {copy.quickQuestionsTitle}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {quickPrompts.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(q, 'text_ingredients')}
                        style={{
                          textAlign: 'start',
                          padding: '9px 11px',
                          minHeight: '42px',
                          borderRadius: '6px',
                          border: '1px solid #dadce0',
                          backgroundColor: '#ffffff',
                          color: '#202124',
                          fontSize: '0.76rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <span>{q}</span>
                        <ArrowRight size={14} color="#5f6368" className="dna-rtl-flip" style={{ flexShrink: 0 }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const imgs = Array.isArray(msg.previewUrls)
                  ? msg.previewUrls
                  : msg.previewUrl
                    ? [msg.previewUrl]
                    : [];
                return (
                  <div
                    key={msg.id}
                    style={{
                      alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: msg.role === 'user' ? '85%' : '98%',
                      backgroundColor: msg.role === 'user' ? '#1a73e8' : '#ffffff',
                      color: msg.role === 'user' ? '#ffffff' : '#202124',
                      border: msg.role === 'user' ? 'none' : '1px solid #dadce0',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontSize: '0.81rem',
                      lineHeight: 1.55,
                      boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
                    }}
                  >
                    {imgs.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: imgs.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: '6px', marginBottom: '6px' }}>
                        {imgs.map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt={`Uploaded food ${idx + 1}`}
                            style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                        ))}
                      </div>
                    )}

                    {/* Structured Nutrition Verdict Card (when evaluating foods, products, menus, dishes) */}
                    {msg.role === 'assistant' && msg.nutritionVerdict && (
                      <DnaNutritionVerdictCard
                        verdict={msg.nutritionVerdict}
                        language={language}
                        onAddGroceryItem={onAddGroceryItem}
                        isGroceryItemChecked={isGroceryItemChecked}
                      />
                    )}

                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>

                    {/* Traffic Light Badges (for non-verdict responses) */}
                    {!msg.nutritionVerdict && Array.isArray(msg.foodBadges) && msg.foodBadges.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                        {msg.foodBadges.map((fb, idx) => {
                          const clr = badgeColors(fb.status);
                          return (
                            <span
                              key={idx}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '0.70rem',
                                fontWeight: 600,
                                backgroundColor: clr.bg,
                                color: clr.color,
                                border: `1px solid ${clr.border}`,
                                padding: '2px 8px',
                                borderRadius: '999px',
                              }}
                            >
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: clr.dot }} />
                              <span>{fb.name}</span>
                              {fb.note && <span style={{ opacity: 0.85 }}>· {fb.note}</span>}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Action Buttons: Add to Grocery / Jump to Chapter / Chef Share */}
                    {(msg.suggestedGroceryItems?.length > 0 || msg.suggestedChapter || msg.chefShareText) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #e8eaed' }}>
                        {msg.suggestedGroceryItems?.map((item, idx) => {
                          const added = typeof isGroceryItemChecked === 'function' ? isGroceryItemChecked(item) : false;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => onAddGroceryItem?.(item)}
                              style={{
                                minHeight: '34px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: '1px solid',
                                borderColor: added ? '#ceead6' : '#dadce0',
                                backgroundColor: added ? '#e6f4ea' : '#f8f9fa',
                                color: added ? '#137333' : '#202124',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <Plus size={12} />
                              <span>{added ? (isAr ? `مضاف: ${item}` : `In List: ${item}`) : (isAr ? `أضف للقائمة: ${item}` : `Grocery: ${item}`)}</span>
                            </button>
                          );
                        })}

                        {msg.suggestedChapter && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChapter?.(msg.suggestedChapter);
                              onClose?.();
                            }}
                            className="gcp-btn-secondary"
                            style={{ minHeight: '34px', fontSize: '0.72rem', padding: '4px 10px' }}
                          >
                            <ArrowRight size={12} className="dna-rtl-flip" />
                            <span>{copy.openSection}</span>
                          </button>
                        )}

                        {msg.chefShareText && (
                          <button
                            type="button"
                            onClick={() => shareViaWhatsApp(msg.chefShareText)}
                            className="gcp-btn-secondary"
                            style={{ minHeight: '34px', fontSize: '0.72rem', padding: '4px 10px' }}
                          >
                            <MessageSquare size={12} />
                            <span>{copy.sendChef}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Clickable Follow-Ups */}
                    {Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                        {msg.followUps.map((fu, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => sendMessage(fu)}
                            style={{
                              border: '1px solid #d2e3fc',
                              backgroundColor: '#e8f0fe',
                              color: '#1a73e8',
                              borderRadius: '999px',
                              padding: '4px 10px',
                              minHeight: '32px',
                              fontSize: '0.71rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: '#ffffff',
                    border: '1px solid #dadce0',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    fontSize: '0.78rem',
                    color: '#5f6368',
                  }}
                >
                  {copy.analyzing}
                </div>
              )}

              {errorMsg && (
                <div style={{ backgroundColor: '#fce8e6', color: '#c5221f', border: '1px solid #fad2cf', borderRadius: '6px', padding: '8px 12px', fontSize: '0.76rem' }}>
                  {errorMsg}
                </div>
              )}

              <div ref={scrollBottomRef} />
            </>
          )}
        </div>

        {/* Input Composer (Mode Selector + Up to 2 Photos Camera/Gallery + Clipboard Paste + Safe Area) */}
        <div
          style={{
            padding: '8px 10px calc(10px + env(safe-area-inset-bottom, 0px))',
            borderTop: '1px solid #dadce0',
            backgroundColor: '#ffffff',
          }}
        >
          {/* Compact Mode Pill Selector */}
          <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '7px', scrollbarWidth: 'none' }}>
            {copy.modePills.map((mp) => {
              const active = scanMode === mp.id;
              return (
                <button
                  key={mp.id}
                  type="button"
                  onClick={() => setScanMode(mp.id)}
                  style={{
                    border: '1px solid',
                    borderColor: active ? '#1a73e8' : '#dadce0',
                    backgroundColor: active ? '#e8f0fe' : '#f8f9fa',
                    color: active ? '#1a73e8' : '#5f6368',
                    borderRadius: '999px',
                    padding: '3px 10px',
                    minHeight: '28px',
                    fontSize: '0.69rem',
                    fontWeight: active ? 700 : 500,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {mp.label}
                </button>
              );
            })}
          </div>

          {/* Pending Photo Thumbnails (max 2) */}
          {pendingImages.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', padding: '6px 8px', backgroundColor: '#f1f3f4', borderRadius: '6px', flexWrap: 'wrap' }}>
              {pendingImages.map((img, idx) => (
                <div key={idx} style={{ position: 'relative', width: '44px', height: '44px' }}>
                  <img src={img.previewUrl} alt={`Preview ${idx + 1}`} style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #dadce0' }} />
                  <button
                    type="button"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={() => setPendingImages((prev) => prev.filter((_, i) => i !== idx))}
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      insetInlineEnd: '-6px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: 'none',
                      backgroundColor: '#202124',
                      color: '#ffffff',
                      fontSize: '0.65rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
              <span className="dna-bidi-ltr" style={{ fontSize: '0.70rem', fontWeight: 600, color: '#3c4043' }}>
                ({pendingImages.length}/2) {pendingImages.length > 1 ? copy.photosAttached : copy.photoAttached}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Direct Camera Capture (Live Photo) */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleImageInputChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              aria-label={copy.cameraTitle}
              onClick={() => cameraInputRef.current?.click()}
              title={copy.cameraTitle}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                backgroundColor: '#f8f9fa',
                color: '#3c4043',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Camera size={18} />
            </button>

            {/* Gallery / Delivery App Menu Screenshot Picker */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageInputChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              aria-label={copy.galleryTitle}
              onClick={() => galleryInputRef.current?.click()}
              title={copy.galleryTitle}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                backgroundColor: '#f8f9fa',
                color: '#3c4043',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <ImagePlus size={18} />
            </button>

            <input
              ref={textInputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onPaste={handleComposerPaste}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={copy.placeholders[scanMode] || copy.placeholders.auto}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: '44px',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                backgroundColor: '#f8f9fa',
                fontSize: '16px',
                color: '#202124',
                outline: 'none',
              }}
            />

            <button
              type="button"
              aria-label="Send message"
              onClick={() => sendMessage()}
              disabled={isLoading || (!inputText.trim() && pendingImages.length === 0)}
              className="gcp-btn-primary"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                padding: '0 12px',
                justifyContent: 'center',
                opacity: isLoading || (!inputText.trim() && pendingImages.length === 0) ? 0.5 : 1,
                flexShrink: 0,
              }}
            >
              <Send size={16} className="dna-rtl-flip" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
