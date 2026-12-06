'use client';

import React from 'react';
import {
  Plus,
  Camera,
  Mic,
  MicOff,
  Send,
  ScanBarcode,
  Scale,
  Refrigerator,
  X,
} from 'lucide-react';
import { MAX_PHOTOS } from './dnaAiCopy';
import DnaAiToolsSheet from './DnaAiToolsSheet';

/**
 * Clean, modern ChatGPT/WhatsApp-style multimodal composer.
 * Removes the cluttered 8-pill row in favor of:
 *   - Active mode removable pill (only when Compare A vs B or Fridge mode is on)
 *   - Inline EAN Barcode or Menu QR URL panel (only when triggered)
 *   - Single clean input bar: [+ Tools] [Camera] [Text Input] [Mic / Send]
 */
export default function DnaAiComposer({
  copy,
  inputText,
  setInputText,
  textInputRef,
  isLoading,
  isListening,
  toggleVoiceDictation,
  onSend,
  multimodal,
  centered = false,
}) {
  const {
    compareMode,
    setCompareMode,
    fridgeMode,
    setFridgeMode,
    setScanMode,
    pendingImages,
    removePendingImage,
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
    handleImageInputChange,
    handleCameraInputChange,
    handleComposerPaste,
    cameraInputRef,
    galleryInputRef,
    videoRef,
  } = multimodal;

  const canSend = !isLoading && (Boolean(inputText.trim()) || pendingImages.length > 0);

  const placeholder = compareMode
    ? copy.placeholderCompare
    : fridgeMode
      ? copy.placeholderFridge
      : showMenuUrlPanel
        ? copy.placeholderMenu
        : copy.placeholderDefault;

  return (
    <div
      style={{
        padding: centered
          ? '10px 16px calc(14px + env(safe-area-inset-bottom, 0px))'
          : '8px 10px calc(10px + env(safe-area-inset-bottom, 0px))',
        borderTop: centered ? 'none' : '1px solid #e8eaed',
        backgroundColor: centered ? 'transparent' : '#ffffff',
      }}
    >
      <div style={{ maxWidth: centered ? '760px' : '100%', margin: '0 auto' }}>
        {/* Progressive-Disclosure Tools Sheet */}
        <DnaAiToolsSheet
          isOpen={showToolsSheet}
          onClose={() => setShowToolsSheet(false)}
          copy={copy}
          compareMode={compareMode}
          fridgeMode={fridgeMode}
          onSelectBarcode={() => {
            setScanMode('product_label');
            setShowMenuUrlPanel(false);
            setShowBarcodePanel(true);
          }}
          onToggleCompare={() => {
            setScanMode('product_label');
            setFridgeMode(false);
            setCompareMode((prev) => !prev);
          }}
          onSelectMenuUrl={() => {
            setScanMode('restaurant_menu');
            setShowBarcodePanel(false);
            stopLiveBarcodeCamera();
            setShowMenuUrlPanel(true);
          }}
          onSelectFridge={() => {
            setCompareMode(false);
            setFridgeMode(true);
            setScanMode('dish_photo');
            cameraInputRef.current?.click();
          }}
          onSelectGallery={() => {
            galleryInputRef.current?.click();
          }}
        />

        {/* Active Specialized Mode Indicator Pill (Only shown when active!) */}
        {(compareMode || fridgeMode) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
            {compareMode && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#e8f0fe',
                  border: '1px solid #d2e3fc',
                  color: '#174ea6',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                }}
              >
                <Scale size={13} />
                <span>{copy.compareHint}</span>
                <button
                  type="button"
                  aria-label="Disable compare mode"
                  onClick={() => setCompareMode(false)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#174ea6',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                  }}
                >
                  <X size={14} />
                </button>
              </span>
            )}
            {fridgeMode && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#e8f0fe',
                  border: '1px solid #d2e3fc',
                  color: '#174ea6',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                }}
              >
                <Refrigerator size={13} />
                <span>{copy.fridgeHint}</span>
                <button
                  type="button"
                  aria-label="Disable fridge mode"
                  onClick={() => setFridgeMode(false)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#174ea6',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                  }}
                >
                  <X size={14} />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Inline Barcode Scanner Panel */}
        {showBarcodePanel && (
          <div
            style={{
              marginBottom: '8px',
              padding: '10px',
              borderRadius: '10px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #d2e3fc',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="text"
                inputMode="numeric"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    lookupBarcode();
                  }
                }}
                placeholder={copy.barcodePlaceholder}
                style={{
                  flex: 1,
                  minHeight: '40px',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  fontSize: '16px',
                  backgroundColor: '#ffffff',
                }}
              />
              <button
                type="button"
                onClick={() => lookupBarcode()}
                disabled={barcodeLoading || !barcodeInput.trim()}
                className="gcp-btn-primary"
                style={{ minHeight: '40px', padding: '0 12px', fontSize: '0.76rem', flexShrink: 0 }}
              >
                {copy.barcodeCheckBtn}
              </button>
              <button
                type="button"
                aria-label="Close barcode panel"
                onClick={() => {
                  setShowBarcodePanel(false);
                  stopLiveBarcodeCamera();
                }}
                style={{
                  minWidth: '36px',
                  minHeight: '36px',
                  border: 'none',
                  background: 'transparent',
                  color: '#5f6368',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {liveBarcodeActive ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    maxHeight: '180px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    backgroundColor: '#000000',
                  }}
                />
                <button
                  type="button"
                  onClick={stopLiveBarcodeCamera}
                  className="gcp-btn-secondary"
                  style={{ minHeight: '36px', justifyContent: 'center', fontSize: '0.74rem' }}
                >
                  {copy.barcodeStopCamera}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startLiveBarcodeCamera}
                className="gcp-btn-secondary"
                style={{ minHeight: '38px', justifyContent: 'center', fontSize: '0.76rem', gap: '6px' }}
              >
                <ScanBarcode size={15} />
                <span>{copy.barcodeCameraBtn}</span>
              </button>
            )}
          </div>
        )}

        {/* Inline Restaurant QR Menu URL Panel */}
        {showMenuUrlPanel && (
          <div
            style={{
              marginBottom: '8px',
              padding: '10px',
              borderRadius: '10px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #d2e3fc',
              display: 'flex',
              gap: '6px',
              alignItems: 'center',
            }}
          >
            <input
              type="url"
              value={menuUrlInput}
              onChange={(e) => setMenuUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitMenuUrl();
                }
              }}
              placeholder={copy.menuUrlPlaceholder}
              style={{
                flex: 1,
                minHeight: '40px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                fontSize: '16px',
                backgroundColor: '#ffffff',
              }}
            />
            <button
              type="button"
              onClick={submitMenuUrl}
              disabled={isLoading || !menuUrlInput.trim()}
              className="gcp-btn-primary"
              style={{ minHeight: '40px', padding: '0 12px', fontSize: '0.76rem', flexShrink: 0 }}
            >
              {copy.menuUrlBtn}
            </button>
            <button
              type="button"
              aria-label="Close menu URL panel"
              onClick={() => setShowMenuUrlPanel(false)}
              style={{
                minWidth: '36px',
                minHeight: '36px',
                border: 'none',
                background: 'transparent',
                color: '#5f6368',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Pending Photo Thumbnails (up to 4) */}
        {pendingImages.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
              padding: '8px 10px',
              backgroundColor: '#f1f3f4',
              borderRadius: '10px',
              flexWrap: 'wrap',
            }}
          >
            {pendingImages.map((img, idx) => (
              <div key={idx} style={{ position: 'relative', width: '48px', height: '48px' }}>
                <img
                  src={img.previewUrl}
                  alt={`Preview ${idx + 1}`}
                  style={{
                    width: '48px',
                    height: '48px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    border: '1px solid #dadce0',
                  }}
                />
                {compareMode && idx < 2 && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '2px',
                      insetInlineStart: '2px',
                      backgroundColor: '#1a73e8',
                      color: '#fff',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      padding: '0 4px',
                      borderRadius: '3px',
                    }}
                  >
                    {idx === 0 ? 'A' : 'B'}
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Remove photo ${idx + 1}`}
                  onClick={() => removePendingImage(idx)}
                  style={{
                    position: 'absolute',
                    top: '-6px',
                    insetInlineEnd: '-6px',
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: '#202124',
                    color: '#ffffff',
                    fontSize: '0.7rem',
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
            <span className="dna-bidi-ltr" style={{ fontSize: '0.72rem', fontWeight: 600, color: '#3c4043' }}>
              ({pendingImages.length}/{MAX_PHOTOS}){' '}
              {pendingImages.length > 1 ? copy.photosAttached : copy.photoAttached}
            </span>
          </div>
        )}

        {/* Hidden File Inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleCameraInputChange}
          style={{ display: 'none' }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageInputChange}
          style={{ display: 'none' }}
        />

        {/* Single Clean Pill Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 6px',
            borderRadius: '14px',
            border: '1px solid #dadce0',
            backgroundColor: '#ffffff',
            boxShadow: centered ? '0 4px 18px rgba(32, 33, 36, 0.08)' : '0 1px 3px rgba(32, 33, 36, 0.06)',
          }}
        >
          {/* + Tools Button */}
          <button
            type="button"
            aria-label={copy.toolsButtonTitle}
            title={copy.toolsButtonTitle}
            onClick={() => setShowToolsSheet((prev) => !prev)}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: showToolsSheet ? '#e8f0fe' : '#f1f3f4',
              color: showToolsSheet ? '#1a73e8' : '#3c4043',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'transform 0.15s ease',
              transform: showToolsSheet ? 'rotate(45deg)' : 'none',
            }}
          >
            <Plus size={19} />
          </button>

          {/* Direct Camera Button */}
          <button
            type="button"
            aria-label={copy.cameraTitle}
            title={copy.cameraTitle}
            onClick={() => cameraInputRef.current?.click()}
            style={{
              width: '40px',
              height: '40px',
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
            <Camera size={19} />
          </button>

          {/* Text Input */}
          <input
            ref={textInputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onPaste={handleComposerPaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder={placeholder}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: '40px',
              padding: '6px 6px',
              border: 'none',
              backgroundColor: 'transparent',
              fontSize: '16px',
              color: '#202124',
              outline: 'none',
            }}
          />

          {/* Voice Dictation Button */}
          <button
            type="button"
            aria-label={isListening ? copy.voiceStopTitle : copy.voiceTitle}
            title={isListening ? copy.voiceStopTitle : copy.voiceTitle}
            onClick={toggleVoiceDictation}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isListening ? '#fef2f2' : 'transparent',
              color: isListening ? '#dc2626' : '#5f6368',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          {/* Send Button */}
          <button
            type="button"
            aria-label="Send message"
            onClick={onSend}
            disabled={!canSend}
            className="gcp-btn-primary"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              padding: 0,
              justifyContent: 'center',
              opacity: canSend ? 1 : 0.4,
              flexShrink: 0,
            }}
          >
            <Send size={16} className="dna-rtl-flip" />
          </button>
        </div>
      </div>
    </div>
  );
}
