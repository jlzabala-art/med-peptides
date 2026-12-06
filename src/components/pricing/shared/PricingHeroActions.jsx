'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Share2,
  Mail,
  Check,
  Download,
  MessageSquare,
  QrCode,
  ExternalLink,
  ChevronDown,
} from '@/lib/icons';

/**
 * PricingHeroActions
 * -----------------------------------------------------------------------------
 * Unified 3-button GCP Hero action bar shared across Compendium + Annexes I–III
 * (/pricing/compendium, /pricing/peptides, /pricing/pens, /pricing/pellets):
 *   1. Official PDF trigger (gcp-btn-secondary)
 *   2. Share & Exports dropdown menu (Copy URL, Direct PDF, WhatsApp, Patient QR, 3-in-1 PDF)
 *   3. Single solid Primary Inquiry CTA (gcp-btn-primary)
 */
export default function PricingHeroActions({
  isEs = false,
  pdfLabel,
  onOpenPdf,
  isExportingPdf = false,
  onCopyLink,
  copiedLink = false,
  directPdfHref = '',
  onCopyDirectPdf,
  copiedDirectPdf = false,
  onCopyWhatsApp,
  copiedWhatsApp = false,
  onOpenPatientQr,
  onDeviceShare,
  compendiumPdfHref = '',
  extraMenuItems = [],
  primaryLabel,
  onPrimaryClick,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen || typeof document === 'undefined') return undefined;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const resolvedPdfLabel = pdfLabel || (isEs ? 'Tarifa PDF' : 'PDF Schedule');
  const resolvedPrimaryLabel = primaryLabel || (isEs ? 'Consultar' : 'Inquire');

  const menuItemStyle = {
    padding: '8px 10px',
    borderRadius: '6px',
    border: 'none',
    background: 'transparent',
    color: '#202124',
    fontSize: '0.76rem',
    fontWeight: 600,
    textAlign: 'left',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    textDecoration: 'none',
  };

  return (
    <>
      {onOpenPdf && (
        <button
          type="button"
          className="gcp-btn-secondary"
          disabled={isExportingPdf}
          onClick={onOpenPdf}
          style={{
            height: '36px',
            padding: '0 12px',
            fontSize: '0.78rem',
            fontWeight: 650,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <FileText size={14} color="#5f6368" />
          <span>{isExportingPdf ? (isEs ? 'Generando...' : 'Generating...') : resolvedPdfLabel}</span>
        </button>
      )}

      <div ref={menuRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className="gcp-btn-secondary"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          style={{
            height: '36px',
            padding: '0 12px',
            fontSize: '0.78rem',
            fontWeight: 650,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Share2 size={14} color="#5f6368" />
          <span>{isEs ? 'Compartir' : 'Share'}</span>
          <ChevronDown size={13} color="#5f6368" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 6px)',
              zIndex: 90,
              minWidth: '240px',
              background: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            {onCopyLink && (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => {
                  onCopyLink();
                  setMenuOpen(false);
                }}
              >
                {copiedLink ? <Check size={14} color="#16a34a" /> : <Share2 size={14} color="#5f6368" />}
                <span>{copiedLink ? (isEs ? 'Enlace copiado ✓' : 'Link copied ✓') : (isEs ? 'Copiar enlace web' : 'Copy page URL')}</span>
              </button>
            )}

            {onCopyDirectPdf && (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => {
                  onCopyDirectPdf();
                  setMenuOpen(false);
                }}
              >
                {copiedDirectPdf ? <Check size={14} color="#16a34a" /> : <Download size={14} color="#5f6368" />}
                <span>
                  {copiedDirectPdf
                    ? (isEs ? 'URL PDF copiada ✓' : 'PDF URL copied ✓')
                    : (isEs ? 'Copiar enlace directo PDF' : 'Copy direct PDF URL')}
                </span>
              </button>
            )}

            {directPdfHref && (
              <a
                href={directPdfHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => setMenuOpen(false)}
              >
                <ExternalLink size={14} color="#5f6368" />
                <span>{isEs ? 'Abrir PDF directo ↗' : 'Open direct PDF ↗'}</span>
              </a>
            )}

            {compendiumPdfHref && (
              <a
                href={compendiumPdfHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => setMenuOpen(false)}
              >
                <Download size={14} color="#5f6368" />
                <span>{isEs ? 'Compendio 3-en-1 PDF ↗' : '3-in-1 Compendium PDF ↗'}</span>
              </a>
            )}

            {onCopyWhatsApp && (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => {
                  onCopyWhatsApp();
                  setMenuOpen(false);
                }}
              >
                {copiedWhatsApp ? <Check size={14} color="#16a34a" /> : <MessageSquare size={14} color="#5f6368" />}
                <span>
                  {copiedWhatsApp
                    ? (isEs ? 'WhatsApp copiado ✓' : 'WhatsApp copied ✓')
                    : (isEs ? 'Copiar mensaje WhatsApp' : 'Copy WhatsApp pitch')}
                </span>
              </button>
            )}

            {onOpenPatientQr && (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => {
                  onOpenPatientQr();
                  setMenuOpen(false);
                }}
              >
                <QrCode size={14} color="#5f6368" />
                <span>{isEs ? 'QR guía paciente (sin precios)' : 'Patient guide QR (no prices)'}</span>
              </button>
            )}

            {onDeviceShare && (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                onClick={() => {
                  setMenuOpen(false);
                  onDeviceShare();
                }}
              >
                <Share2 size={14} color="#5f6368" />
                <span>{isEs ? 'Compartir en dispositivo…' : 'Share via device…'}</span>
              </button>
            )}

            {Array.isArray(extraMenuItems) && extraMenuItems.map((item) => {
              if (!item || !item.label) return null;
              const ItemIcon = item.icon || null;
              return (
                <button
                  key={item.id || item.label}
                  type="button"
                  role="menuitem"
                  style={menuItemStyle}
                  onClick={() => {
                    setMenuOpen(false);
                    item.onClick?.();
                  }}
                >
                  {ItemIcon && <ItemIcon size={14} color="#5f6368" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {onPrimaryClick && (
        <button
          type="button"
          className="gcp-btn-primary"
          onClick={onPrimaryClick}
          style={{
            height: '36px',
            padding: '0 13px',
            fontSize: '0.78rem',
            fontWeight: 750,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Mail size={14} color="#ffffff" />
          <span>{resolvedPrimaryLabel}</span>
        </button>
      )}
    </>
  );
}
