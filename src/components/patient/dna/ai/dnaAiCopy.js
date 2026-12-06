/**
 * Shared i18n copy & lightweight helpers for Atlas DNA Copilot & Scanner
 * Used by both the Portal Drawer and Standalone /dna-ai route.
 */

export const MAX_PHOTOS = 4;

export const DNA_AI_COPY = {
  en: {
    title: 'Atlas DNA Copilot',
    subtitle: 'Your personal DNA nutrition scanner',
    tabChat: 'Copilot',
    tabSaved: 'Saved Scans',
    savedSynced: 'Synced',
    savedSearchPlaceholder: 'Search saved scans...',
    filterAll: 'All',
    filterGreen: 'Green',
    filterAmber: 'Amber',
    filterRed: 'Red',
    savedEmptyTitle: 'No saved scans yet',
    savedEmptyBody:
      'Every product label, barcode, menu, or dish you analyze is automatically saved across your devices.',
    savedNoMatch: 'No saved scans match this filter.',
    clearSaved: 'Clear All',
    welcomeTitle: 'What are we checking against your DNA?',
    welcomeSubtitle:
      'Snap a label, dish, or menu — or ask anything. Atlas auto-detects the mode.',
    heroScanCta: 'Scan Photo or Label',
    chipEatNow: 'Eat right now?',
    chipFridge: 'Fridge photo',
    chipMenuQr: 'Menu / QR link',
    chipBarcode: 'Scan EAN',
    chipCompare: 'Compare A vs B',
    chipGallery: 'Gallery (up to 4)',
    toolsTitle: 'Scanner Tools',
    toolsSubtitle: 'Choose a specialized input mode',
    toolsBarcodeDesc: 'Look up official product ingredients by EAN/UPC',
    toolsCompareDesc: 'Upload 2 products and crown the DNA winner',
    toolsMenuUrlDesc: 'Paste a restaurant QR menu link to rank Green dishes',
    toolsFridgeDesc: 'Snap your fridge to get instant DNA-safe meal ideas',
    toolsGalleryDesc: 'Upload up to 4 menu pages or screenshots',
    waiterBtn: 'Waiter Card',
    prefsBtn: 'Preferences',
    prefsTitle: 'Personal Memory (AI always remembers)',
    prefsDislikesPlaceholder: 'Dislikes / exclude (e.g. shellfish, cilantro, pork)',
    prefsNotePlaceholder: 'Routine / note (e.g. 16h fasting, 7 AM gym, traveling)',
    cancel: 'Cancel',
    save: 'Save',
    newChat: 'New Chat',
    shareLink: 'Share Copilot',
    copiedLink: 'Copied!',
    sendWhatsapp: 'WhatsApp',
    whatsappSharePrefix: 'My personal Atlas DNA Nutrition Scanner (1-tap access):',
    showGeneticDetail: 'View genetic detail',
    hideGeneticDetail: 'Hide genetic detail',
    installBannerTitle: 'Pin Atlas AI to your home screen',
    installBannerBody: 'Open your DNA scanner in 1 tap at the supermarket or restaurant.',
    installBannerCta: 'Install App',
    installBannerGuide: 'How to pin',
    dropHint: 'Drop up to 4 food or menu photos to analyze',
    liveClockActive: 'Live clock',
    barcodePlaceholder: 'Enter 8–14 digit EAN/UPC barcode...',
    barcodeCheckBtn: 'Check EAN',
    barcodeCameraBtn: 'Live Camera Scan',
    barcodeStopCamera: 'Stop Camera',
    barcodeLookingUp: 'Looking up official product ingredients...',
    barcodeNotFound:
      'Barcode not found in public database — snap a photo of the ingredients label instead.',
    barcodeUnsupported:
      'Live barcode camera is not available in this browser — type the EAN digits or snap a label photo.',
    menuUrlPlaceholder: 'Paste restaurant QR menu URL (https://...)',
    menuUrlBtn: 'Analyze Link',
    compareHint: 'Compare A vs B active — attach 2 products or type both.',
    fridgeHint: 'Fridge Mode active — snap your fridge or list ingredients.',
    quickQuestionsTitle: 'Quick prompts',
    cameraTitle: 'Take photo with camera',
    galleryTitle: 'Upload up to 4 photos',
    toolsButtonTitle: 'Scanner tools (EAN, A vs B, QR URL, Fridge)',
    voiceTitle: 'Voice dictation',
    voiceStopTitle: 'Stop listening',
    photosAttached: 'photos attached',
    photoAttached: 'photo attached',
    maxPhotosError: 'Maximum 4 photos per scan (remove one to add another).',
    imageReadError: 'Could not read the selected image.',
    networkError: 'Could not reach Atlas DNA Copilot right now.',
    voiceUnsupported: 'Voice dictation is not supported in this browser.',
    progressSteps: [
      'Reading ingredients, labels & menu items...',
      'Cross-checking your 5 genetic axes & live circadian clock...',
      'Verifying traffic light against your 116-food DNA catalog...',
    ],
    openSection: 'Open Section',
    sendChef: 'Send to Chef',
    listen: 'Listen',
    stopListening: 'Stop',
    showWaiter: 'Show to Waiter',
    placeholderDefault: 'Ask, speak, paste, or attach a photo...',
    placeholderCompare: 'Name or attach Product A & Product B...',
    placeholderMenu: 'Paste menu text/URL or attach menu photos...',
    placeholderFridge: 'Snap your fridge or list what you have...',
    eatNowPrompt:
      'What should I eat RIGHT NOW based on my DNA, live clock, and grocery list? Give me 3 immediate options.',
    menuAnalyzePrompt: (url) =>
      `Analyze this restaurant menu link and rank the best GREEN dishes: ${url}`,
    defaultComparePrompt: 'Compare Product A vs Product B strictly against my DNA report',
    defaultPhotoPrompt: 'Analyze attached photo(s) strictly against my DNA report',
  },
  es: {
    title: 'Atlas DNA Copilot',
    subtitle: 'Tu escáner nutricional basado en tu ADN',
    tabChat: 'Copiloto',
    tabSaved: 'Mis Escaneos',
    savedSynced: 'Sincronizado',
    savedSearchPlaceholder: 'Buscar en mis escaneos...',
    filterAll: 'Todos',
    filterGreen: 'Verdes',
    filterAmber: 'Ámbar',
    filterRed: 'Rojos',
    savedEmptyTitle: 'Aún no tienes escaneos guardados',
    savedEmptyBody:
      'Cada etiqueta, código de barras, carta o plato analizado se guarda sincronizado entre tus dispositivos.',
    savedNoMatch: 'Ningún escaneo coincide con este filtro.',
    clearSaved: 'Borrar todo',
    welcomeTitle: '¿Qué verificamos hoy con tu ADN?',
    welcomeSubtitle:
      'Haz una foto a una etiqueta, plato o menú — o pregunta lo que necesites. Atlas detecta el modo automáticamente.',
    heroScanCta: 'Escanear Foto o Etiqueta',
    chipEatNow: '¿Qué como ahora?',
    chipFridge: 'Foto de nevera',
    chipMenuQr: 'Menú / Link QR',
    chipBarcode: 'Código EAN',
    chipCompare: 'Comparar A vs B',
    chipGallery: 'Galería (hasta 4)',
    toolsTitle: 'Herramientas de Escáner',
    toolsSubtitle: 'Elige un modo especializado',
    toolsBarcodeDesc: 'Consulta ingredientes oficiales por código de barras EAN/UPC',
    toolsCompareDesc: 'Sube 2 productos y elige el ganador para tu ADN',
    toolsMenuUrlDesc: 'Pega el enlace QR de un restaurante para ordenar platos Verdes',
    toolsFridgeDesc: 'Foto a tu nevera para ideas de comidas seguras ahora',
    toolsGalleryDesc: 'Sube hasta 4 fotos de una carta o capturas',
    waiterBtn: 'Tarjeta Camarero',
    prefsBtn: 'Preferencias',
    prefsTitle: 'Memoria personal (la IA siempre lo recuerda)',
    prefsDislikesPlaceholder: 'No me gusta / excluir (ej: marisco, cilantro, cerdo)',
    prefsNotePlaceholder: 'Rutina / nota (ej: ayuno 16h, entreno 7 AM, viaje)',
    cancel: 'Cancelar',
    save: 'Guardar',
    newChat: 'Nuevo chat',
    shareLink: 'Compartir',
    copiedLink: '¡Copiado!',
    sendWhatsapp: 'WhatsApp',
    whatsappSharePrefix: 'Mi Escáner Nutricional Atlas ADN (acceso en 1 toque):',
    showGeneticDetail: 'Ver detalle genético',
    hideGeneticDetail: 'Ocultar detalle',
    installBannerTitle: 'Fija Atlas AI en tu pantalla de inicio',
    installBannerBody: 'Ábrelo en 1 toque en el supermercado o restaurante.',
    installBannerCta: 'Instalar App',
    installBannerGuide: 'Cómo fijarlo',
    dropHint: 'Suelta hasta 4 fotos de comida o carta para analizar',
    liveClockActive: 'Hora real',
    barcodePlaceholder: 'Introduce código EAN/UPC (8–14 dígitos)...',
    barcodeCheckBtn: 'Verificar EAN',
    barcodeCameraBtn: 'Escanear con Cámara',
    barcodeStopCamera: 'Parar Cámara',
    barcodeLookingUp: 'Consultando ingredientes oficiales del producto...',
    barcodeNotFound:
      'Código no encontrado en base pública — haz una foto a la lista de ingredientes.',
    barcodeUnsupported:
      'Tu navegador no soporta lector de barras en vivo. Escribe los dígitos o haz una foto.',
    menuUrlPlaceholder: 'Pega el enlace QR del menú (https://...)',
    menuUrlBtn: 'Analizar Carta',
    compareHint: 'Modo Comparar A vs B activo — adjunta 2 productos o escríbelos.',
    fridgeHint: 'Modo Nevera activo — haz foto a tu nevera o lista ingredientes.',
    quickQuestionsTitle: 'Consultas rápidas',
    cameraTitle: 'Hacer foto con cámara',
    galleryTitle: 'Subir hasta 4 fotos',
    toolsButtonTitle: 'Herramientas (EAN, A vs B, Menú QR, Nevera)',
    voiceTitle: 'Dictar por voz',
    voiceStopTitle: 'Parar escucha',
    photosAttached: 'fotos adjuntas',
    photoAttached: 'foto adjunta',
    maxPhotosError: 'Máximo 4 fotos por análisis (elimina una para añadir otra).',
    imageReadError: 'No se pudo leer la imagen seleccionada.',
    networkError: 'No se pudo conectar con Atlas DNA Copilot ahora mismo.',
    voiceUnsupported: 'El dictado por voz no está disponible en este navegador.',
    progressSteps: [
      'Leyendo ingredientes, etiquetas o platos del menú...',
      'Cruzando con tus 5 ejes genéticos y tu hora circadiana real...',
      'Verificando semáforo contra tu catálogo ADN de 116 alimentos...',
    ],
    openSection: 'Abrir Sección',
    sendChef: 'Enviar al Chef',
    listen: 'Escuchar',
    stopListening: 'Parar',
    showWaiter: 'Mostrar al Camarero',
    placeholderDefault: 'Pregunta, dicta, pega o adjunta una foto...',
    placeholderCompare: 'Nombra o adjunta Producto A y Producto B...',
    placeholderMenu: 'Pega texto/URL del menú o adjunta fotos...',
    placeholderFridge: 'Haz foto a tu nevera o dime qué tienes...',
    eatNowPrompt:
      '¿Qué debería comer AHORA MISMO según mi ADN, mi hora actual y mi lista de compra? Dame 3 opciones rápidas.',
    menuAnalyzePrompt: (url) =>
      `Analiza esta carta de restaurante y ordena los mejores platos VERDES: ${url}`,
    defaultComparePrompt: 'Comparar Producto A vs Producto B según mi informe ADN',
    defaultPhotoPrompt: 'Analizar las fotos adjuntas según mi informe de ADN',
  },
  ar: {
    title: 'مساعد Atlas الجيني',
    subtitle: 'ماسح التغذية الشخصي وفق حمضك النووي',
    tabChat: 'المساعد',
    tabSaved: 'فحوصاتي',
    savedSynced: 'متزامن',
    savedSearchPlaceholder: 'بحث في الفحوصات المحفوظة...',
    filterAll: 'الكل',
    filterGreen: 'أخضر',
    filterAmber: 'معتدل',
    filterRed: 'تجنب',
    savedEmptyTitle: 'لا توجد فحوصات محفوظة بعد',
    savedEmptyBody:
      'كل ملصق أو باركود أو قائمة مطعم أو طبق تحلله يُحفظ تلقائياً عبر جميع أجهزتك.',
    savedNoMatch: 'لا توجد نتائج مطابقة لهذا الفلتر.',
    clearSaved: 'مسح الكل',
    welcomeTitle: 'ماذا نفحص اليوم وفق حمضك النووي؟',
    welcomeSubtitle:
      'التقط صورة لملصق أو طبق أو قائمة مطعم — أو اسأل مباشرة. يكتشف المساعد الوضع تلقائياً.',
    heroScanCta: 'مسح صورة أو ملصق',
    chipEatNow: 'ماذا آكل الآن؟',
    chipFridge: 'صورة الثلاجة',
    chipMenuQr: 'رابط قائمة QR',
    chipBarcode: 'باركود EAN',
    chipCompare: 'مقارنة A ضد B',
    chipGallery: 'المعرض (حتى 4)',
    toolsTitle: 'أدوات الماسح',
    toolsSubtitle: 'اختر أداة إدخال متخصصة',
    toolsBarcodeDesc: 'البحث عن المكونات الرسمية عبر رقم الباركود',
    toolsCompareDesc: 'ارفع منتجين لتحديد الأفضل لحمضك النووي',
    toolsMenuUrlDesc: 'الصق رابط قائمة مطعم QR لترتيب أفضل الأطباق الخضراء',
    toolsFridgeDesc: 'صوّر ثلاجتك للحصول على أفكار وجبات فورية',
    toolsGalleryDesc: 'ارفع حتى 4 صور لقائمة الطعام أو لقطات شاشة',
    waiterBtn: 'بطاقة النادل',
    prefsBtn: 'التفضيلات',
    prefsTitle: 'تفضيلاتك الشخصية (يتذكرها المساعد دائماً)',
    prefsDislikesPlaceholder: 'أطعمة لا أحبها (مثال: محار، كزبرة)',
    prefsNotePlaceholder: 'ملاحظة روتينك (مثال: صيام 16 ساعة، تمرين 7 صباحاً)',
    cancel: 'إلغاء',
    save: 'حفظ',
    newChat: 'محادثة جديدة',
    shareLink: 'مشاركة',
    copiedLink: 'تم النسخ!',
    sendWhatsapp: 'واتساب',
    whatsappSharePrefix: 'ماسح التغذية الجيني الشخصي من Atlas (وصول بلمسة واحدة):',
    showGeneticDetail: 'عرض التفاصيل الجينية',
    hideGeneticDetail: 'إخفاء التفاصيل',
    installBannerTitle: 'ثبّت Atlas AI على شاشتك الرئيسية',
    installBannerBody: 'افتح الماسح الجيني بلمسة واحدة في السوبرماركت أو المطعم.',
    installBannerCta: 'تثبيت التطبيق',
    installBannerGuide: 'طريقة التثبيت',
    dropHint: 'أسقط حتى 4 صور طعام أو قائمة للتحليل',
    liveClockActive: 'توقيت مباشر',
    barcodePlaceholder: 'أدخل رقم الباركود (8–14 رقماً)...',
    barcodeCheckBtn: 'فحص الباركود',
    barcodeCameraBtn: 'مسح بالكاميرا',
    barcodeStopCamera: 'إيقاف الكاميرا',
    barcodeLookingUp: 'جاري البحث عن المكونات الرسمية للمنتج...',
    barcodeNotFound:
      'الباركود غير مسجل — التقط صورة لقائمة المكونات بدلاً من ذلك.',
    barcodeUnsupported:
      'المتصفح لا يدعم القراءة المباشرة — أدخل الرقم أو التقط صورة للملصق.',
    menuUrlPlaceholder: 'الصق رابط قائمة المطعم (https://...)',
    menuUrlBtn: 'تحليل الرابط',
    compareHint: 'وضع المقارنة A ضد B مفعل — أرفق منتجين أو اكتبهما.',
    fridgeHint: 'وضع الثلاجة مفعل — التقط صورة لثلاجتك أو اكتب المكونات.',
    quickQuestionsTitle: 'أسئلة سريعة',
    cameraTitle: 'التقاط صورة بالكاميرا',
    galleryTitle: 'رفع حتى 4 صور',
    toolsButtonTitle: 'أدوات الماسح (باركود، مقارنة، قائمة QR، ثلاجة)',
    voiceTitle: 'إملاء صوتي',
    voiceStopTitle: 'إيقاف الاستماع',
    photosAttached: 'صور مرفقة',
    photoAttached: 'صورة مرفقة',
    maxPhotosError: 'الحد الأقصى 4 صور لكل فحص.',
    imageReadError: 'تعذر قراءة الصورة المختارة.',
    networkError: 'تعذر الاتصال بمساعد Atlas AI الآن.',
    voiceUnsupported: 'الإملاء الصوتي غير مدعوم في هذا المتصفح.',
    progressSteps: [
      'قراءة المكونات والملصقات وأصناف القائمة...',
      'المطابقة مع محاورك الجينية الخمسة والتوقيت الحيوي الآن...',
      'التحقق من الإشارة الضوئية ضد كتالوج 116 غذاءً...',
    ],
    openSection: 'فتح القسم المختص',
    sendChef: 'إرسال للشيف',
    listen: 'استماع',
    stopListening: 'إيقاف',
    showWaiter: 'أظهر للنادل',
    placeholderDefault: 'اسأل أو تحدث أو الصق أو أرفق صورة...',
    placeholderCompare: 'اذكر أو أرفق المنتج A والمنتج B...',
    placeholderMenu: 'الصق رابط/نص القائمة أو أرفق صورها...',
    placeholderFridge: 'صوّر ثلاجتك أو اكتب ما لديك...',
    eatNowPrompt:
      'ماذا يجب أن آكل الآن وفق حمضي النووي وتوقيتي الحالي وقائمة مشترياتي؟ أعطني 3 خيارات فورية.',
    menuAnalyzePrompt: (url) =>
      `حلل قائمة المطعم هذه ورتب أفضل الأطباق الخضراء: ${url}`,
    defaultComparePrompt: 'مقارنة المنتجين المرفقين وفق تقرير الحمض النووي',
    defaultPhotoPrompt: 'تحليل الصور المرفقة وفق تقرير الحمض النووي',
  },
};

export function getContextualPrompts(language, activeChapter) {
  if (language === 'ar') {
    const byChapter = {
      foods: ['هل الحلوم والخبز الأسمر مناسبان لجيناتي؟', 'أعطني 5 عشاءات سريعة من الأطعمة الخضراء فقط'],
      mealplan: ['بدّل وجبة السلمون بالدجاج أو السمك الأبيض للشيف', 'إذا تدربت الساعة 7 مساءً، متى أتناول العشاء؟'],
      prescription: ['ما الفرق العملي بين 3 كبسولات ومكملات الصيدلية؟', 'هل أتناول القهوة مع المكملات الصباحية؟'],
      grocery: ['اقترح بدائل لبن البقر والسكر في السوبرماركت'],
    };
    return [
      ...(byChapter[activeChapter] || ['كيف أطلب من مطعم لبناني أو خليجي بما يناسب جيناتي؟']),
      'اقترح 3 سناكات صحية لا ترفع الإنسولين',
    ].slice(0, 2);
  }
  if (language === 'es') {
    const byChapter = {
      foods: ['¿Puedo cenar halloumi o pan de masa madre según mi ADN?', 'Dame 5 cenas rápidas solo con alimentos verdes'],
      mealplan: ['Adapta mi comida de hoy para pollo con verduras para el Chef', 'Si entreno a las 19:00, ¿cómo reordeno mis comidas?'],
      prescription: ['¿Diferencia real entre las 3 cápsulas magistrales y farmacia local?', '¿Puedo tomar café con la cápsula de la mañana?'],
      grocery: ['Alternativas sin lácteo A1 disponibles en supermercado'],
    };
    return [
      ...(byChapter[activeChapter] || ['Estoy en un restaurante: ¿qué pido y en qué orden?']),
      '3 snacks saciantes que eviten el efecto rebote',
    ].slice(0, 2);
  }
  const byChapter = {
    foods: ['Can I eat halloumi or sourdough bread based on my DNA?', 'Give me 5 quick dinners using only Green foods'],
    mealplan: ['Swap today’s salmon dish to chicken + veggies for my Chef', 'If I work out at 7 PM, how should I time dinner?'],
    prescription: ['Real difference between 3-Capsule Compounded vs OTC?', 'Can I take coffee near my morning capsule?'],
    grocery: ['Best dairy-free and seed-oil-free swaps at the supermarket'],
  };
  return [
    ...(byChapter[activeChapter] || ['I’m at a restaurant: what should I order and in what order?']),
    'Give me 3 craving-proof snacks to prevent rebound',
  ].slice(0, 2);
}

export function getClientClockContext() {
  try {
    const now = new Date();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
    const dayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
    return {
      shortTime: timeStr,
      clientLocalTime: `${dayStr} ${timeStr}`,
      clientTimeZone: tz,
    };
  } catch {
    return { shortTime: '', clientLocalTime: '', clientTimeZone: '' };
  }
}

export function shareViaWhatsApp(text) {
  if (!text || typeof window === 'undefined') return;
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export function badgeColors(status) {
  if (status === 'GREEN') return { dot: '#1e8e3e', bg: '#e6f4ea', color: '#137333', border: '#ceead6' };
  if (status === 'AMBER') return { dot: '#f29900', bg: '#fef7e0', color: '#b06000', border: '#fde293' };
  return { dot: '#ea4335', bg: '#fce8e6', color: '#c5221f', border: '#fad2cf' };
}
