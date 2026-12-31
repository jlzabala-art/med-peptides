"use client";

import React, { useMemo, useState } from 'react';
import { Heart, MessageCircle, Send, Bookmark, ImageOff } from '@/lib/icons';
import { formatInstagramCaption } from '@/lib/social/instagramCopy';
import { resolvePreviewImage } from './socialHelpers';

const IG_FOLD_CHARS = 125;

function renderCaptionRichText(text) {
  const parts = String(text || '').split(/(#[A-Za-z0-9_]+|@[A-Za-z0-9._]+)/g);
  return parts.map((part, i) =>
    /^(#[A-Za-z0-9_]+|@[A-Za-z0-9._]+)$/.test(part) ? (
      <span key={i} style={{ color: '#00376b', fontWeight: 600 }}>
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

/**
 * InstagramFeedPreview — 4:5 mobile Instagram Feed card preview with the 125-char caption fold.
 */
export default function InstagramFeedPreview({
  post,
  caption = '',
  username = 'mediluxegulf',
  generating = false,
}) {
  const [expanded, setExpanded] = useState(false);

  const handle = String(username || 'mediluxegulf').replace(/^@/, '');
  const displayCaption = useMemo(() => {
    const clean = String(caption || '').trim();
    return clean || formatInstagramCaption('', post);
  }, [caption, post]);

  const needsFold = displayCaption.length > IG_FOLD_CHARS;
  const visibleCaption = expanded || !needsFold
    ? displayCaption
    : displayCaption.slice(0, IG_FOLD_CHARS).replace(/\s+\S*$/, '');

  const hasDistinctCard = Boolean(post?.instagramImageUrl);
  const imageUrl = post?.instagramImageUrl || resolvePreviewImage(post);

  return (
    <div className="smx-preview">
      <div className="smx-preview-toolbar">
        <span className="smx-section-title">Instagram feed preview (@{handle})</span>
        <span style={{ fontSize: '0.72rem', color: hasDistinctCard ? '#15803d' : '#b45309', fontWeight: 700 }}>
          {hasDistinctCard ? '✓ Distinct 4:5 Card' : 'Raw 16:9 cover — click Preview 4:5 Card'}
        </span>
      </div>

      <article className="smx-ig-card" aria-label="Instagram feed post preview">
        <header className="smx-ig-head">
          <div className="smx-ig-avatar" aria-hidden="true">MG</div>
          <div style={{ minWidth: 0 }}>
            <div className="smx-ig-username">@{handle}</div>
            <div className="smx-ig-sub">Atlas Health · Editorial</div>
          </div>
        </header>

        <div className="smx-ig-media">
          {imageUrl ? (
            <img src={imageUrl} alt={post?.title || 'Instagram feed cover'} />
          ) : (
            <div className="smx-ig-missing">
              <ImageOff size={24} />
              <span>Cover image required for Instagram</span>
            </div>
          )}
        </div>

        <div className="smx-ig-actions" aria-hidden="true">
          <div className="smx-ig-actions-left">
            <Heart size={20} />
            <MessageCircle size={20} />
            <Send size={20} />
          </div>
          <Bookmark size={20} />
        </div>

        <div className="smx-ig-caption">
          {generating && !String(caption || '').trim() ? (
            <div className="smx-skeleton-lines" aria-live="polite">
              <span />
              <span style={{ width: '80%' }} />
              <em>Drafting @mediluxegulf caption…</em>
            </div>
          ) : (
            <>
              <span className="smx-ig-caption-handle">{handle} </span>
              {renderCaptionRichText(visibleCaption)}
              {needsFold && !expanded && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="smx-li-more"
                    onClick={() => setExpanded(true)}
                  >
                    ... more
                  </button>
                </>
              )}
              {needsFold && expanded && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="smx-li-more"
                    onClick={() => setExpanded(false)}
                  >
                    less
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </article>

      <p className="smx-hint">
        Auto-cropped to 4:5 (1080×1350) on publish when Sharp is available. Links aren&apos;t clickable in IG captions — CTA directs readers to link in bio.
      </p>
    </div>
  );
}
