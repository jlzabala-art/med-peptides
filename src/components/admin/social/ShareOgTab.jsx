"use client";

import React from 'react';
import { AlertTriangle } from '@/lib/icons';
import AtlasSocialShareBar, { AtlasSocialPreviewCard } from '@/components/shared/AtlasSocialShareBar';

export default function ShareOgTab({
  post,
  ogLang,
  setOgLang,
  inspectLiveOg,
  publicShareUrl,
  localizedTitle,
  localizedExcerpt,
  shareCopied,
  onCopyUrl,
  ogResult,
  ogError,
  ogLoading,
  fallbackImageUrl,
}) {
  return (
    <>
      <div className="smx-editor" style={{ gap: 14 }}>
        <div className="smx-editor-toolbar">
          <span className="smx-section-title">Multi-channel share & WhatsApp / OG card</span>
          <div className="smx-segmented" role="radiogroup" aria-label="Share language">
            {['en', 'es'].map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={ogLang === l}
                className={ogLang === l ? 'is-active' : ''}
                onClick={() => {
                  setOgLang(l);
                  inspectLiveOg(l);
                }}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#475569', background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', wordBreak: 'break-all' }}>
          <strong>Canonical Share URL:</strong> {publicShareUrl}
        </div>

        <AtlasSocialShareBar
          url={publicShareUrl}
          title={localizedTitle}
          summary={localizedExcerpt}
          hashtags={
            Array.isArray(post?.tags) && post.tags.length > 0
              ? post.tags.slice(0, 4).map((t) => String(t).replace(/[^a-zA-Z0-9]/g, ''))
              : ['AtlasHealth', 'Longevity']
          }
          lang={ogLang}
          copied={shareCopied}
          onCopy={onCopyUrl}
        />

        {ogResult?.ok && (
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: (ogResult.warnings || []).length === 0 ? '#166534' : '#b45309' }}>
            {(ogResult.warnings || []).length === 0
              ? `✓ WhatsApp & LinkedIn Ready · 16:9 · ${ogResult.ogLocale || ogLang}${ogResult.imageBytes ? ` · ${(ogResult.imageBytes / 1024).toFixed(0)} KB` : ''}`
              : `⚠ ${ogResult.warnings.join(' · ')}`}
          </div>
        )}

        {ogError && (
          <div className="smx-alert smx-alert--error" role="alert">
            <AlertTriangle size={15} />
            <span>{ogError}</span>
          </div>
        )}
      </div>

      <div className="smx-preview">
        <div className="smx-preview-toolbar">
          <span className="smx-section-title">Live OpenGraph / WhatsApp card</span>
        </div>
        <AtlasSocialPreviewCard
          title={ogResult?.ogTitle || localizedTitle}
          description={ogResult?.ogDescription || localizedExcerpt}
          imageUrl={ogResult?.ogImage || fallbackImageUrl}
          locale={ogResult?.ogLocale || (ogLang === 'es' ? 'es_ES' : 'en_US')}
          lang={ogLang}
          loading={ogLoading}
        />
      </div>
    </>
  );
}
