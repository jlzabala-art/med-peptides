'use client';

import React from 'react';
import {
  X,
  ScanBarcode,
  Scale,
  Link2,
  Refrigerator,
  ImagePlus,
} from 'lucide-react';

/**
 * Progressive-disclosure Scanner Tools Popover / Bottom Sheet.
 * Keeps the main composer uncluttered while preserving 1-tap access to
 * EAN Barcode, Compare A vs B, Restaurant QR Menu URL, Fridge Mode & Multi-photo Gallery.
 */
export default function DnaAiToolsSheet({
  isOpen,
  onClose,
  copy,
  compareMode,
  fridgeMode,
  onSelectBarcode,
  onToggleCompare,
  onSelectMenuUrl,
  onSelectFridge,
  onSelectGallery,
}) {
  if (!isOpen) return null;

  const items = [
    {
      id: 'barcode',
      icon: ScanBarcode,
      title: copy.chipBarcode,
      desc: copy.toolsBarcodeDesc,
      active: false,
      onClick: () => {
        onClose();
        onSelectBarcode?.();
      },
    },
    {
      id: 'compare',
      icon: Scale,
      title: copy.chipCompare,
      desc: copy.toolsCompareDesc,
      active: compareMode,
      onClick: () => {
        onClose();
        onToggleCompare?.();
      },
    },
    {
      id: 'menu_url',
      icon: Link2,
      title: copy.chipMenuQr,
      desc: copy.toolsMenuUrlDesc,
      active: false,
      onClick: () => {
        onClose();
        onSelectMenuUrl?.();
      },
    },
    {
      id: 'fridge',
      icon: Refrigerator,
      title: copy.chipFridge,
      desc: copy.toolsFridgeDesc,
      active: fridgeMode,
      onClick: () => {
        onClose();
        onSelectFridge?.();
      },
    },
    {
      id: 'gallery',
      icon: ImagePlus,
      title: copy.chipGallery,
      desc: copy.toolsGalleryDesc,
      active: false,
      onClick: () => {
        onClose();
        onSelectGallery?.();
      },
    },
  ];

  return (
    <div
      style={{
        marginBottom: '8px',
        padding: '10px',
        borderRadius: '12px',
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        boxShadow: '0 8px 24px rgba(32, 33, 36, 0.12)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '2px 4px 4px',
        }}
      >
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#202124' }}>{copy.toolsTitle}</div>
          <div style={{ fontSize: '0.69rem', color: '#5f6368' }}>{copy.toolsSubtitle}</div>
        </div>
        <button
          type="button"
          aria-label="Close tools"
          onClick={onClose}
          style={{
            minWidth: '34px',
            minHeight: '34px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: '#f1f3f4',
            color: '#5f6368',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              style={{
                width: '100%',
                minHeight: '46px',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: item.active ? '#1a73e8' : 'transparent',
                backgroundColor: item.active ? '#e8f0fe' : '#f8f9fa',
                color: '#202124',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'start',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  backgroundColor: item.active ? '#ffffff' : '#ffffff',
                  border: '1px solid #e8eaed',
                  color: item.active ? '#1a73e8' : '#3c4043',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={16} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: item.active ? '#174ea6' : '#202124' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.69rem', color: '#5f6368', lineHeight: 1.3 }}>
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
