"use client";

import React, { useMemo, useState } from 'react';
import { Globe, ThumbsUp, MessageCircle, Repeat, Send, Monitor, Smartphone } from '@/lib/icons';
import { LINKEDIN_FOLD_CHARS } from '@/lib/social/linkedinCopy';
import { composeFinalCommentary, resolvePreviewImage, PUBLIC_BASE_URL as BASE } from './socialHelpers';

const FOLD_BY_DEVICE = { desktop: LINKEDIN_FOLD_CHARS, mobile: 140 };

function renderRichText(text) {
  // Highlight hashtags and URLs exactly like LinkedIn does (blue, semibold).
  const parts = String(text).split(/(#[A-Za-z0-9_]+|https?:\/\/\S+)/g);
  return parts.map((part, i) =>
    /^#[A-Za-z0-9_]+$/.test(part) || /^https?:\/\//.test(part) ? (
      <span key={i} style={{ color: '#0a66c2', fontWeight: 600 }}>
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function initials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'AH'
  );
}

/**
 * LinkedInFeedPreview — pixel-faithful preview of the post in the LinkedIn feed,
 * including the exact "…see more" fold so the hook can be optimised.
 */
export default function LinkedInFeedPreview({ post, text, memberName, generating = false, linkInFirstComment = false }) {
  const [device, setDevice] = useState('desktop');
  const [expanded, setExpanded] = useState(false);

  const blogUrl = `${BASE}/blog/${post?.slug || ''}`;
  const finalText = useMemo(() => {
    if (!linkInFirstComment) return composeFinalCommentary(text, blogUrl);
    const clean = String(text || '').replace(/https?:\/\/\S+/gi, '').trim();
    return clean ? `${clean}\n\n🔗 Full clinical brief in the first comment below.` : '';
  }, [text, blogUrl, linkInFirstComment]);
  const fold = FOLD_BY_DEVICE[device];
  const needsFold = finalText.length > fold;
  const visibleText = expanded || !needsFold ? finalText : finalText.slice(0, fold).replace(/\s+\S*$/, '');
  const img = resolvePreviewImage(post);
  const author = memberName || 'José Luis Zabala del Ojo';

  return (
    <div className="smx-preview">
      <div className="smx-preview-toolbar">
        <span className="smx-section-title">LinkedIn feed preview</span>
        <div className="smx-segmented" role="tablist" aria-label="Preview device">
          {[
            { id: 'desktop', icon: Monitor, label: 'Desktop' },
            { id: 'mobile', icon: Smartphone, label: 'Mobile' },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={device === id}
              className={device === id ? 'is-active' : ''}
              onClick={() => {
                setDevice(id);
                setExpanded(false);
              }}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      <article className={`smx-li-card ${device === 'mobile' ? 'is-mobile' : ''}`} aria-label="LinkedIn post preview">
        <header className="smx-li-head">
          <div className="smx-li-avatar" aria-hidden="true">
            {initials(author)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="smx-li-name">
              {author} <span className="smx-li-degree">· You</span>
            </div>
            <div className="smx-li-headline">Founder · Atlas Health Services</div>
            <div className="smx-li-meta">
              Now · <Globe size={11} />
            </div>
          </div>
        </header>

        <div className="smx-li-body">
          {generating && !finalText ? (
            <div className="smx-skeleton-lines" aria-live="polite">
              <span />
              <span />
              <span style={{ width: '70%' }} />
              <em>Drafting your post with AI…</em>
            </div>
          ) : finalText ? (
            <>
              {renderRichText(visibleText)}
              {needsFold && !expanded && (
                <>
                  {'… '}
                  <button type="button" className="smx-li-more" onClick={() => setExpanded(true)}>
                    see more
                  </button>
                </>
              )}
            </>
          ) : (
            <span style={{ color: '#94a3b8' }}>Your post text will appear here.</span>
          )}
        </div>

        {img ? (
          <div className="smx-li-media">
            <img src={img} alt={post?.title || ''} loading="lazy" />
          </div>
        ) : (
          <div className="smx-li-article">
            <div className="smx-li-article-fallback">Atlas Clinical Journal</div>
            <div className="smx-li-article-meta">
              <strong>{post?.title}</strong>
              <span>atlashealth-services.com</span>
            </div>
          </div>
        )}

        <footer className="smx-li-actions" aria-hidden="true">
          <span><ThumbsUp size={15} /> Like</span>
          <span><MessageCircle size={15} /> Comment</span>
          <span><Repeat size={15} /> Repost</span>
          <span><Send size={15} /> Send</span>
        </footer>

        {linkInFirstComment && finalText && (
          <div style={{ padding: '10px 14px', background: '#f8fafc', borderTop: '1px solid #e0dfdc', fontSize: '0.76rem' }}>
            <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 3 }}>
              {author} · <span style={{ fontWeight: 500, color: '#64748b' }}>1st Comment (Auto)</span>
            </div>
            <div style={{ color: '#334155', wordBreak: 'break-all' }}>
              Read the full clinical brief: <span style={{ color: '#0a66c2', fontWeight: 600 }}>{blogUrl}</span>
            </div>
          </div>
        )}
      </article>

      <p className="smx-hint">
        {needsFold
          ? `Only the first ~${fold} characters are visible before “…see more” on ${device}. Make the hook count.`
          : 'The whole post is visible without “…see more”.'}
      </p>
    </div>
  );
}
