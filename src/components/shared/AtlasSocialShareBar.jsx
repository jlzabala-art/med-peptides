"use client";

import React from 'react';
import {
  WhatsappShareButton,
  WhatsappIcon,
  TelegramShareButton,
  TelegramIcon,
  LinkedinShareButton,
  LinkedinIcon,
  TwitterShareButton,
  TwitterIcon,
  EmailShareButton,
  EmailIcon,
} from 'next-share';
import { Globe, Copy, Check } from '@/lib/icons';

/**
 * AtlasSocialShareBar — Unified multi-channel social sharing hub powered by `next-share`.
 * Standardizes WhatsApp, Telegram, LinkedIn, X/Twitter, Email, and tracked URL copy
 * with full EN/ES localization and >= 44px mobile touch targets.
 */
export default function AtlasSocialShareBar({
  url = '',
  title = '',
  summary = '',
  hashtags = ['AtlasHealth', 'ClinicalPeptides'],
  lang = 'en',
  copied = false,
  onCopy = null,
  onChannelClick = null,
  channels = ['whatsapp', 'telegram', 'linkedin', 'twitter', 'email'],
}) {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  if (!url) return null;

  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    minHeight: '44px',
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid var(--gcp-hairline, #dadce0)',
    background: '#ffffff',
    color: '#202124',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' }}>
      {channels.includes('whatsapp') && (
        <WhatsappShareButton
          url={url}
          title={title}
          separator=" — "
          onClick={() => onChannelClick?.('whatsapp')}
          style={btnStyle}
          aria-label={isEs ? 'Compartir por WhatsApp' : 'Share via WhatsApp'}
        >
          <WhatsappIcon size={20} round />
          <span>WhatsApp</span>
        </WhatsappShareButton>
      )}

      {channels.includes('telegram') && (
        <TelegramShareButton
          url={url}
          title={title}
          onClick={() => onChannelClick?.('telegram')}
          style={btnStyle}
          aria-label={isEs ? 'Compartir por Telegram' : 'Share via Telegram'}
        >
          <TelegramIcon size={20} round />
          <span>Telegram</span>
        </TelegramShareButton>
      )}

      {channels.includes('linkedin') && (
        <LinkedinShareButton
          url={url}
          onClick={() => onChannelClick?.('linkedin')}
          style={btnStyle}
          aria-label={isEs ? 'Compartir en LinkedIn' : 'Share on LinkedIn'}
        >
          <LinkedinIcon size={20} round />
          <span>LinkedIn</span>
        </LinkedinShareButton>
      )}

      {channels.includes('twitter') && (
        <TwitterShareButton
          url={url}
          title={title}
          hashtags={hashtags}
          onClick={() => onChannelClick?.('twitter')}
          style={btnStyle}
          aria-label={isEs ? 'Compartir en X' : 'Share on X'}
        >
          <TwitterIcon size={20} round />
          <span>X</span>
        </TwitterShareButton>
      )}

      {channels.includes('email') && (
        <EmailShareButton
          url={url}
          subject={title}
          body={summary ? `${summary}\n\n` : ''}
          separator=""
          onClick={() => onChannelClick?.('email')}
          style={btnStyle}
          aria-label={isEs ? 'Enviar por correo' : 'Send via Email'}
        >
          <EmailIcon size={20} round />
          <span>Email</span>
        </EmailShareButton>
      )}

      {typeof onCopy === 'function' && (
        <button
          type="button"
          onClick={onCopy}
          style={{
            ...btnStyle,
            background: copied ? '#f0fdf4' : '#ffffff',
            borderColor: copied ? '#86efac' : 'var(--gcp-hairline, #dadce0)',
            color: copied ? '#166534' : '#003666',
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span>{copied ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar enlace' : 'Copy Link')}</span>
        </button>
      )}
    </div>
  );
}

/**
 * Compact live preview of how the shared link unfurls in WhatsApp / LinkedIn / Telegram.
 */
export function AtlasSocialPreviewCard({
  title = '',
  description = '',
  imageUrl = '',
  domainLabel = 'atlashealth-services.com',
  lang = 'en',
}) {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');

  return (
    <div
      style={{
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: '10px',
        overflow: 'hidden',
        background: '#f8fafc',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          fontSize: '0.68rem',
          fontWeight: 700,
          color: '#475569',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <Globe size={12} color="#1a73e8" />
          <span>{isEs ? 'Vista previa WhatsApp / Social' : 'WhatsApp / Social Card Preview'}</span>
        </span>
        <span
          style={{
            background: '#e8f0fe',
            color: '#174ea6',
            padding: '1px 6px',
            borderRadius: '4px',
          }}
        >
          {isEs ? 'ES · es_ES' : 'EN · en_US'}
        </span>
      </div>

      {imageUrl && (
        <div style={{ width: '100%', aspectRatio: '1200 / 630', maxHeight: '170px', overflow: 'hidden', background: '#071426' }}>
          <img
            src={imageUrl}
            alt={title || domainLabel}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      )}

      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b' }}>
          {domainLabel}
        </span>
        <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.35, overflowWrap: 'anywhere' }}>
          {title}
        </div>
        <p style={{ margin: 0, fontSize: '0.74rem', color: '#475569', lineHeight: 1.4, overflowWrap: 'anywhere' }}>
          {description}
        </p>
      </div>
    </div>
  );
}
