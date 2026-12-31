"use client";

import React from 'react';

export default function FacebookTab({
  post,
  facebookCopyText,
  fbCopied,
  onCopy,
  hasCoverImage,
  coverImageUrl,
}) {
  return (
    <>
      <div className="smx-editor" style={{ gap: 12 }}>
        <div className="smx-editor-toolbar">
          <span className="smx-section-title">Facebook Page · Mediluxe (16:9 + direct link)</span>
          <button type="button" className="gcp-btn-primary" onClick={onCopy}>
            {fbCopied ? '✓ Copied for Meta Business' : 'Copy text for Meta Business'}
          </button>
        </div>
        <textarea
          readOnly
          rows={7}
          value={facebookCopyText}
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            fontSize: '0.84rem',
            lineHeight: 1.5,
            background: '#f8fafc',
            color: '#0f172a',
          }}
        />
        <div style={{ fontSize: '0.74rem', color: '#475569' }}>
          Direct UTM link included. Paste into Meta Business Suite while <code>pages_manage_posts</code> is not enabled on the Meta App.
        </div>
      </div>
      <div className="smx-preview">
        <div className="smx-preview-toolbar">
          <span className="smx-section-title">Facebook Page cover preview (16:9)</span>
        </div>
        {hasCoverImage ? (
          <img
            src={coverImageUrl}
            alt={post?.title || ''}
            style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
          />
        ) : (
          <div style={{ padding: 20, borderRadius: 8, border: '1px dashed #cbd5e1', fontSize: '0.78rem', color: '#64748b' }}>
            No cover image set for this article.
          </div>
        )}
      </div>
    </>
  );
}
