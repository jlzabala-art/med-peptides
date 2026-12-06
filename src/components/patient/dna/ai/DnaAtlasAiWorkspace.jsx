'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  X,
  Plus,
  ArrowRight,
  MessageSquare,
  Trash2,
  BookmarkCheck,
  ScanBarcode,
  CheckCircle2,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ShieldCheck,
  PanelLeft,
  Share2,
  Check,
  UploadCloud,
  ChevronDown,
  ChevronUp,
  Smartphone,
} from 'lucide-react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';
import { useDnaSavedScans } from '@/hooks/dna-ai/useDnaSavedScans';
import { useDnaPatientMemory } from '@/hooks/dna-ai/useDnaPatientMemory';
import { useDnaVoice } from '@/hooks/dna-ai/useDnaVoice';
import { useDnaMultimodalInput } from '@/hooks/dna-ai/useDnaMultimodalInput';
import { useDnaAiSession } from '@/hooks/dna-ai/useDnaAiSession';
import DnaNutritionVerdictCard from '../DnaNutritionVerdictCard';
import DnaWaiterCardModal from '../DnaWaiterCardModal';
import DnaMobileShortcutModal from '../DnaMobileShortcutModal';
import {
  DNA_AI_COPY,
  getContextualPrompts,
  shareViaWhatsApp,
  badgeColors,
} from './dnaAiCopy';
import DnaAiWelcome from './DnaAiWelcome';
import DnaAiComposer from './DnaAiComposer';
import DnaAiSavedPanel from './DnaAiSavedPanel';
import DnaPreferencesPanel from './DnaPreferencesPanel';

/**
 * Adaptive Atlas DNA Copilot & Scanner Workspace.
 * - variant="drawer": compact right slide-over inside the full DNA Report Portal.
 * - variant="standalone": full-screen 100dvh app on mobile + 2-column ChatGPT-style layout on desktop.
 */
export default function DnaAtlasAiWorkspace({
  variant = 'drawer', // 'drawer' | 'standalone'
  isOpen = true,
  onClose,
  sampleCode,
  patientName,
  language = 'en',
  onChangeLanguage,
  audienceMode = 'patient',
  activeChapter = 'priorities',
  nutritionistToken = null,
  onSelectChapter,
  onAddGroceryItem,
  isGroceryItemChecked,
  checkedGroceryItems = [],
  initialPrompt = '',
  initialScanMode = 'auto',
  initialAction = '',
  shareCopilotUrl = '',
}) {
  const isStandalone = variant === 'standalone';
  const isAr = language === 'ar';
  const isRtl = isRtlLanguage(language);
  const copy = DNA_AI_COPY[language] || DNA_AI_COPY.en;

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'saved'
  const [inputText, setInputText] = useState(initialPrompt || '');
  const [waiterModalNote, setWaiterModalNote] = useState(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);
  const [shortShareCache, setShortShareCache] = useState({ targetUrl: '', shortUrl: '' });
  const shortShareUrl =
    shortShareCache.targetUrl === shareCopilotUrl ? shortShareCache.shortUrl : '';
  const [expandedDetails, setExpandedDetails] = useState({});
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(true);
  const [showShortcutModal, setShowShortcutModal] = useState(false);

  const textInputRef = useRef(null);
  const scrollBottomRef = useRef(null);
  const autoActionFiredRef = useRef(false);
  const sendMessageRef = useRef(null);

  // Capture Android/Chrome native PWA install prompt & check dismissal state (standalone only)
  useEffect(() => {
    if (typeof window === 'undefined' || !isStandalone) return;
    const isAlreadyInstalled =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true;
    if (isAlreadyInstalled) return;

    queueMicrotask(() => {
      try {
        const dismissed = window.localStorage.getItem('atlas_dna_ai_install_dismissed') === '1';
        setInstallBannerDismissed(dismissed);
      } catch {
        setInstallBannerDismissed(false);
      }
    });

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, [isStandalone]);

  // Responsive breakpoint detection (hydration-safe)
  useEffect(() => {
    if (typeof window === 'undefined' || !isStandalone) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [isStandalone]);

  // 1. Saved Scans Hook
  const savedScansState = useDnaSavedScans(sampleCode, { enabled: isOpen });

  // 2. Patient Living Memory & Live Circadian Clock Hook
  const hydrateMessagesRef = useRef(null);
  const handleHydrateMessages = useCallback((recentMsgs) => {
    hydrateMessagesRef.current?.(recentMsgs);
  }, []);

  const memory = useDnaPatientMemory(sampleCode, {
    enabled: isOpen,
    language,
    onHydrateMessages: handleHydrateMessages,
  });

  // 3. Chat Session Hook
  const session = useDnaAiSession({
    sampleCode,
    patientName,
    language,
    audienceMode,
    activeChapter,
    nutritionistToken,
    patientPrefs: memory.patientPrefs,
    checkedGroceryItems,
    copy,
    enabled: isOpen,
    onVerdictSaved: savedScansState.saveScanRecord,
  });

  useEffect(() => {
    hydrateMessagesRef.current = session.hydrateRecentMessages;
  }, [session.hydrateRecentMessages]);

  // 4. Voice Dictation & TTS Hook
  const handleTranscript = useCallback((transcript) => {
    setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    textInputRef.current?.focus();
  }, []);

  const voice = useDnaVoice({
    language,
    onTranscript: handleTranscript,
    onError: session.setErrorMsg,
    unsupportedMessage: copy.voiceUnsupported,
  });

  // 5. Multimodal Input Hook (Camera, Gallery, Drag & Drop, Barcode, A vs B, QR URL)
  const handleBarcodeResolved = useCallback(
    async (cleanCode, product) => {
      setActiveTab('chat');
      await sendMessageRef.current?.({
        text: `${product.productName}${product.brand ? ` (${product.brand})` : ''} [EAN ${cleanCode}]`,
        scanMode: 'product_label',
        barcodeProduct: product,
        compareMode: false,
      });
    },
    []
  );

  const handleMenuUrlResolved = useCallback(
    async (url) => {
      setActiveTab('chat');
      await sendMessageRef.current?.({
        text: copy.menuAnalyzePrompt(url),
        scanMode: 'restaurant_menu',
        menuUrl: url,
        compareMode: false,
      });
    },
    [copy]
  );

  const handleAutoSendImages = useCallback(async (images) => {
    if (!Array.isArray(images) || images.length === 0) return;
    await sendMessageRef.current?.({
      text: '',
      images,
    });
  }, []);

  const multimodal = useDnaMultimodalInput({
    copy,
    initialScanMode,
    initialAction,
    onError: session.setErrorMsg,
    onBarcodeResolved: handleBarcodeResolved,
    onMenuUrlResolved: handleMenuUrlResolved,
    onAutoSendImages: handleAutoSendImages,
  });

  // Stop camera & speech when drawer closes
  const { stopLiveBarcodeCamera } = multimodal;
  const { stopVoice } = voice;
  useEffect(() => {
    if (!isOpen) {
      stopLiveBarcodeCamera();
      stopVoice();
    }
  }, [isOpen, stopLiveBarcodeCamera, stopVoice]);

  // Unified send handler connecting composer + multimodal + session
  // Includes Smart Auto-Detection for pasted QR menu URLs and raw 8-14 digit EAN barcodes
  const handleSend = useCallback(
    async (overrides = {}) => {
      const textToSend = overrides.text !== undefined ? overrides.text : inputText;
      const trimmedText = String(textToSend || '').trim();
      const modeToSend = overrides.scanMode || multimodal.scanMode;
      const imagesToSend = overrides.images !== undefined ? overrides.images : multimodal.pendingImages;
      const actionToSend = overrides.action !== undefined ? overrides.action : multimodal.fridgeMode ? 'fridge_scan' : '';
      const isCompare = overrides.compareMode !== undefined ? overrides.compareMode : multimodal.compareMode;

      // Smart Input Auto-Detection (when sending plain text with no images/special payloads)
      if (
        imagesToSend.length === 0 &&
        !overrides.menuUrl &&
        !overrides.barcodeProduct &&
        !actionToSend &&
        trimmedText
      ) {
        if (/^\d{8,14}$/.test(trimmedText)) {
          if (overrides.text === undefined) setInputText('');
          multimodal.setShowToolsSheet(false);
          await multimodal.lookupBarcode(trimmedText);
          return;
        }
        if (/^https?:\/\/\S+$/i.test(trimmedText)) {
          if (overrides.text === undefined) setInputText('');
          multimodal.setShowToolsSheet(false);
          await handleMenuUrlResolved(trimmedText);
          return;
        }
      }

      setActiveTab('chat');
      if (overrides.text === undefined) setInputText('');
      if (overrides.images === undefined) multimodal.clearPendingImages();
      multimodal.setShowToolsSheet(false);

      const ok = await session.sendMessage({
        text: textToSend,
        scanMode: modeToSend,
        images: imagesToSend,
        menuUrl: overrides.menuUrl || '',
        barcodeProduct: overrides.barcodeProduct || null,
        action: actionToSend,
        compareMode: isCompare,
      });

      if (ok && multimodal.fridgeMode) {
        multimodal.setFridgeMode(false);
      }
    },
    [handleMenuUrlResolved, inputText, multimodal, session]
  );

  useEffect(() => {
    sendMessageRef.current = handleSend;
  }, [handleSend]);

  // Auto-fire "What should I eat NOW?" when launched from strip button
  useEffect(() => {
    if (!isOpen || initialAction !== 'eat_now' || autoActionFiredRef.current) return;
    autoActionFiredRef.current = true;
    const t = setTimeout(() => {
      sendMessageRef.current?.({
        text: copy.eatNowPrompt,
        scanMode: 'auto',
        action: 'eat_now',
        compareMode: false,
      });
    }, 120);
    return () => clearTimeout(t);
  }, [isOpen, initialAction, copy.eatNowPrompt]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (activeTab === 'chat' && scrollBottomRef.current) {
      scrollBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [session.messages, session.isLoading, isOpen, activeTab]);

  // Desktop Cmd/Ctrl+K shortcut to focus composer
  useEffect(() => {
    if (!isStandalone || typeof window === 'undefined') return;
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        textInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStandalone]);

  const resolveShortShareUrl = async () => {
    if (shortShareUrl) return shortShareUrl;
    if (!shareCopilotUrl) return '';
    try {
      const res = await fetch('/api/short-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: shareCopilotUrl,
          assetType: 'dna_copilot',
          lang: language,
          productName: `Atlas DNA Copilot · ${patientName || sampleCode || ''}`.trim(),
          recipient: { name: patientName || 'Patient', type: 'patient' },
          deliveryChannel: 'link',
        }),
      });
      const json = await res.json();
      if (res.ok && json?.shortUrl) {
        setShortShareCache({ targetUrl: shareCopilotUrl, shortUrl: json.shortUrl });
        return json.shortUrl;
      }
    } catch {
      // Fallback to canonical signed URL
    }
    return shareCopilotUrl;
  };

  const handleCopyShareUrl = async () => {
    if (!shareCopilotUrl) return;
    const urlToCopy = await resolveShortShareUrl();
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShareCopilotWhatsApp = async () => {
    if (!shareCopilotUrl) return;
    const urlToShare = await resolveShortShareUrl();
    shareViaWhatsApp(`${copy.whatsappSharePrefix}\n${urlToShare}`);
  };

  const handleDismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    try {
      window.localStorage.setItem('atlas_dna_ai_install_dismissed', '1');
    } catch {
      // Ignore
    }
  };

  const handleTriggerNativeInstall = async () => {
    if (!deferredInstallPrompt) {
      setShowShortcutModal(true);
      return;
    }
    try {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
      handleDismissInstallBanner();
    } catch {
      setShowShortcutModal(true);
    }
  };

  const hasCompletedFirstScan =
    savedScansState.savedScans.length > 0 ||
    session.messages.some((m) => m.role === 'assistant');
  const showInstallBanner = isStandalone && !installBannerDismissed && hasCompletedFirstScan;

  const showDesktopTwoCol = isStandalone && isDesktop;
  const quickPrompts = getContextualPrompts(language, activeChapter);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={isRtl ? 'dna-rtl-root' : undefined}
      {...multimodal.dragHandlers}
      style={{
        width: '100%',
        height: isStandalone ? '100dvh' : '100%',
        backgroundColor: '#f8f9fa',
        display: 'flex',
        flexDirection: 'row',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Drag & Drop Full-Surface Overlay */}
      {multimodal.isDragging && (
        <div
          style={{
            position: 'absolute',
            inset: '12px',
            zIndex: 60,
            borderRadius: '16px',
            border: '2px dashed #1a73e8',
            backgroundColor: 'rgba(232, 240, 254, 0.94)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            color: '#174ea6',
            pointerEvents: 'none',
          }}
        >
          <UploadCloud size={34} />
          <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>{copy.dropHint}</div>
        </div>
      )}

      {/* DESKTOP STANDALONE LEFT SIDEBAR (Saved Scans + Adherence Ring + Profile) */}
      {showDesktopTwoCol && sidebarOpen && (
        <aside
          style={{
            width: '320px',
            flexShrink: 0,
            height: '100%',
            backgroundColor: '#ffffff',
            borderInlineEnd: '1px solid #e8eaed',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 14px 12px',
              borderBottom: '1px solid #e8eaed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#e8f0fe',
                  color: '#1a73e8',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Sparkles size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {copy.title}
                </div>
                {patientName && (
                  <div style={{ fontSize: '0.70rem', color: '#5f6368', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {patientName}
                  </div>
                )}
              </div>
            </div>

            {session.messages.length > 0 && (
              <button
                type="button"
                onClick={session.clearMessages}
                className="gcp-btn-secondary"
                style={{ minHeight: '32px', padding: '0 9px', fontSize: '0.72rem', gap: '4px' }}
              >
                <Plus size={13} />
                <span>{copy.newChat}</span>
              </button>
            )}
          </div>

          {/* Sidebar Saved Scans Scroll Area */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px', backgroundColor: '#f8f9fa' }}>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#5f6368',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <BookmarkCheck size={13} />
              <span>
                {copy.tabSaved} ({savedScansState.savedScans.length})
              </span>
            </div>
            <DnaAiSavedPanel
              copy={copy}
              language={language}
              audienceMode={audienceMode}
              savedScansState={savedScansState}
              onAddGroceryItem={onAddGroceryItem}
              isGroceryItemChecked={isGroceryItemChecked}
              compact
            />
          </div>
        </aside>
      )}

      {/* MAIN COLUMN */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#f8f9fa',
        }}
      >
        {/* Clean Header */}
        <header
          style={{
            padding: showDesktopTwoCol ? '10px 18px' : '10px 12px',
            borderBottom: '1px solid #e8eaed',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            {showDesktopTwoCol ? (
              <button
                type="button"
                aria-label="Toggle saved scans sidebar"
                onClick={() => setSidebarOpen((p) => !p)}
                style={{
                  minWidth: '36px',
                  minHeight: '36px',
                  borderRadius: '8px',
                  border: '1px solid #e8eaed',
                  backgroundColor: sidebarOpen ? '#f1f3f4' : '#ffffff',
                  color: '#3c4043',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <PanelLeft size={16} />
              </button>
            ) : (
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#e8f0fe',
                  color: '#1a73e8',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Sparkles size={16} />
              </div>
            )}

            {(!showDesktopTwoCol || !sidebarOpen) && (
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: '#202124',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {copy.title}
                </div>
                {patientName && !showDesktopTwoCol && (
                  <div
                    style={{
                      fontSize: '0.68rem',
                      color: '#5f6368',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {patientName}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Action Controls (Clear Labels on Desktop, Clean Targets on Mobile) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {isStandalone && typeof onChangeLanguage === 'function' && (
              <div
                style={{
                  display: 'inline-flex',
                  border: '1px solid #e8eaed',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  marginInlineEnd: '4px',
                }}
              >
                {['en', 'es', 'ar'].map((lng) => {
                  const active = language === lng;
                  return (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => onChangeLanguage(lng)}
                      style={{
                        minHeight: '32px',
                        padding: '0 8px',
                        border: 'none',
                        backgroundColor: active ? '#e8f0fe' : '#ffffff',
                        color: active ? '#1a73e8' : '#5f6368',
                        fontSize: '0.70rem',
                        fontWeight: active ? 700 : 500,
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      {lng}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              aria-label={copy.waiterBtn}
              title={copy.waiterBtn}
              onClick={() => setWaiterModalNote('')}
              style={{
                border: '1px solid #e8eaed',
                background: '#ffffff',
                color: '#3c4043',
                minWidth: '36px',
                minHeight: '36px',
                padding: showDesktopTwoCol ? '0 10px' : '0',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                borderRadius: '8px',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <ShieldCheck size={15} color="#1a73e8" />
              {showDesktopTwoCol && <span>{copy.waiterBtn}</span>}
            </button>

            <button
              type="button"
              aria-label={copy.prefsBtn}
              title={copy.prefsBtn}
              onClick={() => memory.setShowPrefsPanel((p) => !p)}
              style={{
                border: '1px solid',
                borderColor: memory.showPrefsPanel ? '#1a73e8' : '#e8eaed',
                background: memory.showPrefsPanel ? '#e8f0fe' : '#ffffff',
                color:
                  memory.showPrefsPanel ||
                  memory.localizedDislikes.length > 0 ||
                  (memory.patientPrefs.lifestyleTags?.length || 0) > 0 ||
                  Boolean(memory.patientPrefs.lifestyleNote)
                    ? '#1a73e8'
                    : '#3c4043',
                minWidth: '36px',
                minHeight: '36px',
                padding: showDesktopTwoCol ? '0 10px' : '0',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                borderRadius: '8px',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <SlidersHorizontal size={15} />
              {showDesktopTwoCol && <span>{copy.prefsBtn}</span>}
            </button>

            {shareCopilotUrl && (
              <>
                <button
                  type="button"
                  aria-label={copy.shareLink}
                  title={copy.shareLink}
                  onClick={handleCopyShareUrl}
                  style={{
                    border: '1px solid #e8eaed',
                    background: '#ffffff',
                    color: copiedShare ? '#137333' : '#3c4043',
                    minWidth: '36px',
                    minHeight: '36px',
                    padding: showDesktopTwoCol ? '0 10px' : '0',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    borderRadius: '8px',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {copiedShare ? <Check size={15} /> : <Share2 size={15} />}
                  {showDesktopTwoCol && <span>{copiedShare ? copy.copiedLink : copy.shareLink}</span>}
                </button>
                <button
                  type="button"
                  aria-label={copy.sendWhatsapp}
                  title={copy.sendWhatsapp}
                  onClick={handleShareCopilotWhatsApp}
                  style={{
                    border: '1px solid #e8eaed',
                    background: '#ffffff',
                    color: '#3c4043',
                    minWidth: '36px',
                    minHeight: '36px',
                    padding: showDesktopTwoCol ? '0 10px' : '0',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    borderRadius: '8px',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <MessageSquare size={15} color="#16a34a" />
                  {showDesktopTwoCol && <span>{copy.sendWhatsapp}</span>}
                </button>
              </>
            )}

            {!showDesktopTwoCol && activeTab === 'chat' && session.messages.length > 0 && (
              <button
                type="button"
                aria-label={copy.newChat}
                title={copy.newChat}
                onClick={session.clearMessages}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#5f6368',
                  minWidth: '36px',
                  minHeight: '36px',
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

            {!isStandalone && onClose && (
              <button
                type="button"
                aria-label="Close Atlas AI"
                onClick={onClose}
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
                <X size={18} />
              </button>
            )}
          </div>
        </header>

        {/* Mobile / Drawer Tab Switcher (Hidden on Desktop 2-Col because Saved Scans is in Sidebar) */}
        {!showDesktopTwoCol && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              borderBottom: '1px solid #e8eaed',
              backgroundColor: '#ffffff',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              style={{
                minHeight: '42px',
                border: 'none',
                borderBottom: activeTab === 'chat' ? '2px solid #1a73e8' : '2px solid transparent',
                backgroundColor: 'transparent',
                color: activeTab === 'chat' ? '#1a73e8' : '#5f6368',
                fontSize: '0.78rem',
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
                minHeight: '42px',
                border: 'none',
                borderBottom: activeTab === 'saved' ? '2px solid #1a73e8' : '2px solid transparent',
                backgroundColor: 'transparent',
                color: activeTab === 'saved' ? '#1a73e8' : '#5f6368',
                fontSize: '0.78rem',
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
                {copy.tabSaved} ({savedScansState.savedScans.length})
              </span>
            </button>
          </div>
        )}

        {/* Collapsible Structured Patient Living Preferences (24G Catalog + Tabbed Routine) */}
        {memory.showPrefsPanel && (
          <DnaPreferencesPanel
            language={language}
            isRtl={isRtl}
            maxWidth={showDesktopTwoCol ? '760px' : '100%'}
            copy={copy}
            excludedFoodIds={memory.excludedFoodIdsDraft}
            onToggleExcludedFoodId={memory.toggleExcludedFoodId}
            customDislikes={memory.customDislikesDraft}
            onAddCustomDislike={memory.addCustomDislike}
            onRemoveCustomDislike={memory.removeCustomDislike}
            lifestyleTags={memory.lifestyleTagsDraft}
            onToggleLifestyleTag={memory.toggleLifestyleTag}
            noteDraft={memory.prefsNoteDraft}
            onChangeNoteDraft={memory.setPrefsNoteDraft}
            onCancel={() => memory.setShowPrefsPanel(false)}
            onSave={memory.savePreferences}
          />
        )}

        {/* Main Scrollable Area */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: showDesktopTwoCol ? '20px 24px' : '14px 12px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: showDesktopTwoCol ? '760px' : '100%',
              margin: '0 auto',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {!showDesktopTwoCol && activeTab === 'saved' ? (
              <DnaAiSavedPanel
                copy={copy}
                language={language}
                audienceMode={audienceMode}
                savedScansState={savedScansState}
                onAddGroceryItem={onAddGroceryItem}
                isGroceryItemChecked={isGroceryItemChecked}
                compact
              />
            ) : (
              <>
                {session.messages.length === 0 && (
                  <DnaAiWelcome
                    copy={copy}
                    patientName={patientName}
                    clockInfo={memory.clockInfo}
                    quickPrompts={quickPrompts}
                    isStandalone={isStandalone}
                    onScanPhoto={() => multimodal.cameraInputRef.current?.click()}
                    onEatNow={() =>
                      handleSend({
                        text: copy.eatNowPrompt,
                        scanMode: 'auto',
                        action: 'eat_now',
                        compareMode: false,
                      })
                    }
                    onFridgePhoto={() => {
                      multimodal.setCompareMode(false);
                      multimodal.setFridgeMode(true);
                      multimodal.setScanMode('dish_photo');
                      multimodal.cameraInputRef.current?.click();
                    }}
                    onOpenBarcode={() => {
                      multimodal.setScanMode('product_label');
                      multimodal.setShowMenuUrlPanel(false);
                      multimodal.setShowBarcodePanel(true);
                    }}
                    onOpenMenuUrl={() => {
                      multimodal.setScanMode('restaurant_menu');
                      multimodal.setShowBarcodePanel(false);
                      multimodal.stopLiveBarcodeCamera();
                      multimodal.setShowMenuUrlPanel(true);
                    }}
                    onSelectPrompt={(q) =>
                      handleSend({
                        text: q,
                        scanMode: 'text_ingredients',
                      })
                    }
                  />
                )}

                {session.messages.map((msg) => {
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
                        maxWidth: msg.role === 'user' ? '84%' : '100%',
                        backgroundColor: msg.role === 'user' ? '#1a73e8' : '#ffffff',
                        color: msg.role === 'user' ? '#ffffff' : '#202124',
                        border: msg.role === 'user' ? 'none' : '1px solid #e8eaed',
                        borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px',
                        padding: '12px 14px',
                        fontSize: '0.84rem',
                        lineHeight: 1.55,
                        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.05)',
                      }}
                    >
                      {imgs.length > 0 && (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: imgs.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                            gap: '6px',
                            marginBottom: '8px',
                          }}
                        >
                          {imgs.map((url, idx) => (
                            <img
                              key={idx}
                              src={url}
                              alt={`Uploaded food ${idx + 1}`}
                              style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '8px' }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Structured Nutrition Verdict Card */}
                      {msg.role === 'assistant' && msg.nutritionVerdict && (
                        <DnaNutritionVerdictCard
                          verdict={msg.nutritionVerdict}
                          language={language}
                          onAddGroceryItem={onAddGroceryItem}
                          isGroceryItemChecked={isGroceryItemChecked}
                        />
                      )}

                      {/* 1-Second Traffic-Light Disclosure: collapse long genetic text behind 1-tap toggle when Verdict Card is shown */}
                      {msg.role === 'assistant' && msg.nutritionVerdict && msg.text ? (
                        <div style={{ marginTop: '8px' }}>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDetails((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            style={{
                              border: 'none',
                              background: '#f8f9fa',
                              color: '#1a73e8',
                              borderRadius: '8px',
                              padding: '6px 10px',
                              minHeight: '32px',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            {expandedDetails[msg.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            <span>
                              {expandedDetails[msg.id] ? copy.hideGeneticDetail : copy.showGeneticDetail}
                            </span>
                          </button>
                          {expandedDetails[msg.id] && (
                            <div
                              style={{
                                whiteSpace: 'pre-wrap',
                                marginTop: '8px',
                                paddingTop: '8px',
                                borderTop: '1px solid #f1f3f4',
                                fontSize: '0.82rem',
                                color: '#3c4043',
                              }}
                            >
                              {msg.text}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                      )}

                      {/* Traffic Light Badges */}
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
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  backgroundColor: clr.bg,
                                  color: clr.color,
                                  border: `1px solid ${clr.border}`,
                                  padding: '3px 9px',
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

                      {/* Action Buttons */}
                      {msg.role === 'assistant' && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '6px',
                            marginTop: '10px',
                            paddingTop: '8px',
                            borderTop: '1px solid #f1f3f4',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              voice.toggleSpeakMessage(msg.id, msg.text || msg.nutritionVerdict?.headline || '')
                            }
                            className="gcp-btn-secondary"
                            style={{
                              minHeight: '34px',
                              fontSize: '0.73rem',
                              padding: '4px 10px',
                              borderColor: voice.speakingMsgId === msg.id ? '#1a73e8' : undefined,
                              color: voice.speakingMsgId === msg.id ? '#1a73e8' : undefined,
                            }}
                          >
                            {voice.speakingMsgId === msg.id ? <VolumeX size={12} /> : <Volume2 size={12} />}
                            <span>{voice.speakingMsgId === msg.id ? copy.stopListening : copy.listen}</span>
                          </button>

                          {(msg.nutritionVerdict?.mode === 'restaurant_menu' ||
                            msg.nutritionVerdict?.mode === 'dish_photo' ||
                            msg.chefShareText) && (
                            <button
                              type="button"
                              onClick={() =>
                                setWaiterModalNote(
                                  msg.chefShareText ||
                                    msg.nutritionVerdict?.plateOrderTip ||
                                    msg.nutritionVerdict?.headline ||
                                    ''
                                )
                              }
                              className="gcp-btn-secondary"
                              style={{ minHeight: '34px', fontSize: '0.73rem', padding: '4px 10px' }}
                            >
                              <ShieldCheck size={12} />
                              <span>{copy.showWaiter}</span>
                            </button>
                          )}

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
                                  fontSize: '0.73rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <Plus size={12} />
                                <span>
                                  {added
                                    ? isAr
                                      ? `مضاف: ${item}`
                                      : language === 'es'
                                        ? `En lista: ${item}`
                                        : `In List: ${item}`
                                    : isAr
                                      ? `أضف للقائمة: ${item}`
                                      : language === 'es'
                                        ? `Lista: ${item}`
                                        : `Grocery: ${item}`}
                                </span>
                              </button>
                            );
                          })}

                          {!isStandalone && msg.suggestedChapter && onSelectChapter && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectChapter(msg.suggestedChapter);
                                onClose?.();
                              }}
                              className="gcp-btn-secondary"
                              style={{ minHeight: '34px', fontSize: '0.73rem', padding: '4px 10px' }}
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
                              style={{ minHeight: '34px', fontSize: '0.73rem', padding: '4px 10px' }}
                            >
                              <MessageSquare size={12} />
                              <span>{copy.sendChef}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Clickable Follow-Ups */}
                      {Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                          {msg.followUps.map((fu, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSend({ text: fu })}
                              style={{
                                border: '1px solid #d2e3fc',
                                backgroundColor: '#e8f0fe',
                                color: '#1a73e8',
                                borderRadius: '999px',
                                padding: '5px 11px',
                                minHeight: '32px',
                                fontSize: '0.73rem',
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

                {/* 3-Step Live Clinical Reasoning Progress Card */}
                {(session.isLoading || multimodal.barcodeLoading) && (
                  <div
                    style={{
                      alignSelf: 'flex-start',
                      width: '100%',
                      maxWidth: '520px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #d2e3fc',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
                  >
                    {multimodal.barcodeLoading ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', fontWeight: 600, color: '#1a73e8' }}>
                        <ScanBarcode size={15} />
                        <span>{copy.barcodeLookingUp}</span>
                      </div>
                    ) : (
                      copy.progressSteps.map((stepText, idx) => {
                        const done = idx < session.progressStep;
                        const current = idx === session.progressStep;
                        return (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.76rem',
                              fontWeight: current ? 700 : 500,
                              color: done ? '#137333' : current ? '#1a73e8' : '#9aa0a6',
                              opacity: idx > session.progressStep ? 0.55 : 1,
                            }}
                          >
                            {done ? (
                              <CheckCircle2 size={14} color="#1e8e3e" style={{ flexShrink: 0 }} />
                            ) : (
                              <Sparkles size={14} color={current ? '#1a73e8' : '#9aa0a6'} style={{ flexShrink: 0 }} />
                            )}
                            <span>{stepText}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {session.errorMsg && (
                  <div
                    style={{
                      backgroundColor: '#fce8e6',
                      color: '#c5221f',
                      border: '1px solid #fad2cf',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      fontSize: '0.78rem',
                    }}
                  >
                    {session.errorMsg}
                  </div>
                )}

                {/* Smart Post-First-Scan Home Screen Install Banner (Standalone Only) */}
                {showInstallBanner && (
                  <div
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #d2e3fc',
                      borderRadius: '12px',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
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
                        <Smartphone size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#202124' }}>
                          {copy.installBannerTitle}
                        </div>
                        <div style={{ fontSize: '0.71rem', color: '#5f6368' }}>
                          {copy.installBannerBody}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={handleTriggerNativeInstall}
                        className="gcp-btn-primary"
                        style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.73rem' }}
                      >
                        {deferredInstallPrompt ? copy.installBannerCta : copy.installBannerGuide}
                      </button>
                      <button
                        type="button"
                        aria-label="Dismiss install banner"
                        onClick={handleDismissInstallBanner}
                        style={{
                          minWidth: '32px',
                          minHeight: '32px',
                          borderRadius: '50%',
                          border: 'none',
                          background: 'transparent',
                          color: '#5f6368',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                )}

                <div ref={scrollBottomRef} />
              </>
            )}
          </div>
        </div>

        {/* Clean Composer (Hidden only when viewing Saved tab on Mobile/Drawer) */}
        {(showDesktopTwoCol || activeTab === 'chat') && (
          <DnaAiComposer
            copy={copy}
            inputText={inputText}
            setInputText={setInputText}
            textInputRef={textInputRef}
            isLoading={session.isLoading}
            isListening={voice.isListening}
            toggleVoiceDictation={voice.toggleVoiceDictation}
            onSend={() => handleSend()}
            multimodal={multimodal}
            centered={showDesktopTwoCol}
          />
        )}
      </div>

      {/* Fullscreen High-Contrast Waiter Card Modal */}
      {waiterModalNote !== null && (
        <DnaWaiterCardModal
          key={`waiter-${language}`}
          isOpen={waiterModalNote !== null}
          onClose={() => setWaiterModalNote(null)}
          initialLanguage={language}
          customNote={waiterModalNote}
          dislikes={memory.localizedDislikes}
        />
      )}

      {/* Standalone 2-Step Home Screen Shortcut Modal */}
      {showShortcutModal && (
        <DnaMobileShortcutModal
          isOpen={showShortcutModal}
          onClose={() => setShowShortcutModal(false)}
          directScannerUrl={shortShareUrl || shareCopilotUrl || (typeof window !== 'undefined' ? window.location.href : '')}
          deferredInstallPrompt={deferredInstallPrompt}
          onTriggerNativeInstall={handleTriggerNativeInstall}
          language={language}
        />
      )}
    </div>
  );
}
