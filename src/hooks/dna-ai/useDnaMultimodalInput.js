'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { MAX_PHOTOS } from '@/components/patient/dna/ai/dnaAiCopy';

async function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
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
 * Multimodal input hook for Atlas DNA Copilot:
 * - Camera / Gallery multi-photo compression (up to 4 photos, HEIC -> JPEG)
 * - Clipboard paste & Desktop drag-and-drop image support
 * - Native BarcodeDetector live stream + Open Food Facts EAN lookup
 * - Specialized modes: Compare A vs B, Fridge Scan, Restaurant QR Menu URL
 */
export function useDnaMultimodalInput({
  copy,
  initialScanMode = 'auto',
  initialAction = '',
  onError,
  onBarcodeResolved,
  onMenuUrlResolved,
  onAutoSendImages,
}) {
  const [scanMode, setScanMode] = useState(initialScanMode || 'auto');
  const [fridgeMode, setFridgeMode] = useState(initialAction === 'fridge_scan');
  const [compareMode, setCompareMode] = useState(false);
  const [pendingImages, setPendingImages] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const [showToolsSheet, setShowToolsSheet] = useState(false);
  const [showBarcodePanel, setShowBarcodePanel] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [liveBarcodeActive, setLiveBarcodeActive] = useState(false);

  const [showMenuUrlPanel, setShowMenuUrlPanel] = useState(false);
  const [menuUrlInput, setMenuUrlInput] = useState('');

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const barcodeRafRef = useRef(null);

  const stopLiveBarcodeCamera = useCallback(() => {
    if (barcodeRafRef.current) {
      cancelAnimationFrame(barcodeRafRef.current);
      barcodeRafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setLiveBarcodeActive(false);
  }, []);

  useEffect(() => {
    return () => stopLiveBarcodeCamera();
  }, [stopLiveBarcodeCamera]);

  const handleFilesSelected = useCallback(
    async (filesList) => {
      const files = Array.from(filesList || []).filter((f) => f && (!f.type || f.type.startsWith('image/')));
      if (!files.length) return;
      onError?.(null);

      let overflow = false;
      const currentCount = pendingImages.length;
      const availableSlots = Math.max(0, MAX_PHOTOS - currentCount);
      if (availableSlots <= 0) {
        onError?.(copy.maxPhotosError);
        return;
      }
      if (files.length > availableSlots) overflow = true;

      try {
        const toProcess = files.slice(0, availableSlots);
        const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
        setPendingImages((prev) => [...prev, ...compressed].slice(0, MAX_PHOTOS));
        if (overflow) onError?.(copy.maxPhotosError);
      } catch {
        onError?.(copy.imageReadError);
      }
    },
    [copy.imageReadError, copy.maxPhotosError, onError, pendingImages.length]
  );

  const handleImageInputChange = useCallback(
    async (e) => {
      await handleFilesSelected(e.target.files);
      e.target.value = '';
    },
    [handleFilesSelected]
  );

  // Snap & Go: direct single-photo camera capture auto-analyzes immediately
  // unless Compare A vs B is active or the user already attached other photos.
  const handleCameraInputChange = useCallback(
    async (e) => {
      const files = Array.from(e.target.files || []).filter(
        (f) => f && (!f.type || f.type.startsWith('image/'))
      );
      e.target.value = '';
      if (!files.length) return;

      if (
        typeof onAutoSendImages === 'function' &&
        !compareMode &&
        pendingImages.length === 0 &&
        files.length === 1
      ) {
        onError?.(null);
        try {
          const compressed = await compressImageFile(files[0]);
          await onAutoSendImages([compressed]);
          return;
        } catch {
          onError?.(copy.imageReadError);
          return;
        }
      }

      await handleFilesSelected(files);
    },
    [compareMode, copy.imageReadError, handleFilesSelected, onAutoSendImages, onError, pendingImages.length]
  );

  const handleComposerPaste = useCallback(
    async (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imageFiles = items
        .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
        .map((it) => it.getAsFile())
        .filter(Boolean);
      if (imageFiles.length > 0) {
        e.preventDefault();
        await handleFilesSelected(imageFiles);
      }
    },
    [handleFilesSelected]
  );

  const dragHandlers = {
    onDragOver: (e) => {
      e.preventDefault();
      if (!isDragging) setIsDragging(true);
    },
    onDragLeave: (e) => {
      if (e.currentTarget.contains(e.relatedTarget)) return;
      setIsDragging(false);
    },
    onDrop: async (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer?.files?.length) {
        await handleFilesSelected(e.dataTransfer.files);
      }
    },
  };

  const removePendingImage = useCallback((idx) => {
    setPendingImages((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const clearPendingImages = useCallback(() => {
    setPendingImages([]);
  }, []);

  const lookupBarcode = useCallback(
    async (rawCode) => {
      const cleanCode = String(rawCode ?? barcodeInput)
        .replace(/\D/g, '')
        .trim();
      if (cleanCode.length < 8 || cleanCode.length > 14) {
        onError?.(copy.barcodePlaceholder);
        return;
      }
      onError?.(null);
      setBarcodeLoading(true);
      stopLiveBarcodeCamera();
      try {
        const res = await fetch(`/api/genomics/barcode?code=${encodeURIComponent(cleanCode)}`);
        const json = await res.json();
        if (!res.ok || !json?.found || !json?.product) {
          onError?.(copy.barcodeNotFound);
          return;
        }
        setShowBarcodePanel(false);
        setShowToolsSheet(false);
        setBarcodeInput('');
        await onBarcodeResolved?.(cleanCode, json.product);
      } catch {
        onError?.(copy.barcodeNotFound);
      } finally {
        setBarcodeLoading(false);
      }
    },
    [barcodeInput, copy.barcodeNotFound, copy.barcodePlaceholder, onBarcodeResolved, onError, stopLiveBarcodeCamera]
  );

  const startLiveBarcodeCamera = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      !('BarcodeDetector' in window) ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      onError?.(copy.barcodeUnsupported);
      return;
    }
    onError?.(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setLiveBarcodeActive(true);
      const detector = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
      });

      const attachAndScan = () => {
        const video = videoRef.current;
        if (!video || !mediaStreamRef.current) return;
        if (video.srcObject !== stream) {
          video.srcObject = stream;
          video.play().catch(() => {});
        }
        const scanLoop = async () => {
          if (!mediaStreamRef.current || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                const detected = String(codes[0].rawValue).replace(/\D/g, '');
                if (detected.length >= 8) {
                  setBarcodeInput(detected);
                  stopLiveBarcodeCamera();
                  lookupBarcode(detected);
                  return;
                }
              }
            }
          } catch {
            // Ignore frame detection error
          }
          barcodeRafRef.current = requestAnimationFrame(scanLoop);
        };
        barcodeRafRef.current = requestAnimationFrame(scanLoop);
      };
      setTimeout(attachAndScan, 80);
    } catch {
      stopLiveBarcodeCamera();
      onError?.(copy.imageReadError);
    }
  }, [copy.barcodeUnsupported, copy.imageReadError, lookupBarcode, onError, stopLiveBarcodeCamera]);

  const submitMenuUrl = useCallback(async () => {
    const trimmed = menuUrlInput.trim();
    if (!trimmed) return;
    setShowMenuUrlPanel(false);
    setShowToolsSheet(false);
    setMenuUrlInput('');
    await onMenuUrlResolved?.(trimmed);
  }, [menuUrlInput, onMenuUrlResolved]);

  const resetActiveModes = useCallback(() => {
    setScanMode('auto');
    setCompareMode(false);
    setFridgeMode(false);
    setShowBarcodePanel(false);
    setShowMenuUrlPanel(false);
    stopLiveBarcodeCamera();
  }, [stopLiveBarcodeCamera]);

  return {
    scanMode,
    setScanMode,
    fridgeMode,
    setFridgeMode,
    compareMode,
    setCompareMode,
    pendingImages,
    removePendingImage,
    clearPendingImages,
    isDragging,
    dragHandlers,
    showToolsSheet,
    setShowToolsSheet,
    showBarcodePanel,
    setShowBarcodePanel,
    barcodeInput,
    setBarcodeInput,
    barcodeLoading,
    liveBarcodeActive,
    startLiveBarcodeCamera,
    stopLiveBarcodeCamera,
    lookupBarcode,
    showMenuUrlPanel,
    setShowMenuUrlPanel,
    menuUrlInput,
    setMenuUrlInput,
    submitMenuUrl,
    handleFilesSelected,
    handleImageInputChange,
    handleCameraInputChange,
    handleComposerPaste,
    resetActiveModes,
    cameraInputRef,
    galleryInputRef,
    videoRef,
  };
}
