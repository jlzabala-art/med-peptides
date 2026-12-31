"use client";

import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Loader2,
  Clock,
  ChevronDown,
  Camera,
  Globe,
} from '@/lib/icons';
import StatusBadge from '../../ui/StatusBadge';
import CopyableId from '../../ui/CopyableId';
import AtlasSocialShareBar, { AtlasSocialPreviewCard } from '@/components/shared/AtlasSocialShareBar';
import { fetchJson } from '@/lib/http/fetchJson';
import LinkedInFeedPreview from './LinkedInFeedPreview';
import InstagramFeedPreview from './InstagramFeedPreview';
import { linkedInStatusOf, instagramStatusOf, resolvePreviewImage, PUBLIC_BASE_URL } from './socialHelpers';
import { LINKEDIN_TONES, DEFAULT_TONE, lintLinkedInCopy } from '@/lib/social/linkedinCopy';
import { INSTAGRAM_STYLES, DEFAULT_IG_STYLE, INSTAGRAM_MAX_CHARS, lintInstagramCopy } from '@/lib/social/instagramCopy';

function SaveIndicator({ state }) {
  if (!state) return null;
  const label =
    state.status === 'pending'
      ? 'Unsaved changes…'
      : state.status === 'saving'
        ? 'Saving…'
        : state.status === 'error'
          ? `Not saved — ${state.message || 'retrying on next edit'}`
          : `✓ Saved ${state.at ? new Date(state.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}`;
  return (
    <span className={`smx-save smx-save--${state.status}`} aria-live="polite">
      {label}
    </span>
  );
}

function LengthMeter({ length, tone }) {
  const [min, max] = (LINKEDIN_TONES[tone] || LINKEDIN_TONES[DEFAULT_TONE]).lengthRange;
  const pct = Math.min(100, Math.round((length / Math.max(max * 1.25, 1)) * 100));
  const zone = length === 0 ? 'empty' : length < min ? 'low' : length <= max ? 'ok' : 'high';
  return (
    <div className="smx-meter" title={`Ideal ${min}–${max} characters`}>
      <div className="smx-meter-track">
        <div className={`smx-meter-fill smx-meter-fill--${zone}`} style={{ width: `${pct}%` }} />
      </div>
      <span>
        {length.toLocaleString()} chars · ideal {min.toLocaleString()}–{max.toLocaleString()}
      </span>
    </div>
  );
}


function InstagramLengthMeter({ length }) {
  const min = 450;
  const max = 1100;
  const pct = Math.min(100, Math.round((length / Math.max(INSTAGRAM_MAX_CHARS, 1)) * 100));
  const zone = length === 0 ? 'empty' : length < min ? 'low' : length <= max ? 'ok' : length <= INSTAGRAM_MAX_CHARS ? 'high' : 'high';
  return (
    <div className="smx-meter" title={`Ideal ${min}–${max} characters (Meta limit ${INSTAGRAM_MAX_CHARS})`}>
      <div className="smx-meter-track">
        <div className={`smx-meter-fill smx-meter-fill--${zone}`} style={{ width: `${pct}%` }} />
      </div>
      <span>
        {length.toLocaleString()} / {INSTAGRAM_MAX_CHARS.toLocaleString()} chars · ideal {min.toLocaleString()}–{max.toLocaleString()}
      </span>
    </div>
  );
}

/**
 * LinkedInComposer — single place to review, edit and publish a post on LinkedIn & Instagram.
 * One primary CTA per selected channel, autosave, AI styles, quality checks
 * and faithful feed previews.
 */
export default function LinkedInComposer({
  post,
  draft,
  instagramDraft = '',
  hooks = [],
  hooksLoading = false,
  saveState,
  instagramSaveState,
  generating,
  generatingInstagram = false,
  publishing,
  publishingInstagram = false,
  togglingBlog,
  linkedInStatus,
  instagramStatus = {},
  isNextInQueue,
  nextScheduleLabel,
  isNextInstagramInQueue = false,
  nextInstagramScheduleLabel = 'Tue / Thu · 09:15 CET',
  onChangeDraft,
  onChangeInstagramDraft,
  onGenerate,
  onGenerateInstagram,
  onGenerateHooks,
  onPublish,
  onToggleBlog,
  onDelete,
  onConnect,
  onConnectInstagram,
}) {
  // Parent remounts this component per article (key={post.id}), so initial state is enough.
  const [channel, setChannel] = useState('linkedin');
  const [tone, setTone] = useState(post?.linkedinTone || DEFAULT_TONE);
  const [igStyle, setIgStyle] = useState(post?.instagramStyle || DEFAULT_IG_STYLE);
  const [checksOpen, setChecksOpen] = useState(false);
  const [igCardHeadline, setIgCardHeadline] = useState(post?.instagramCardHeadline || post?.title || '');
  const [igCardBullets, setIgCardBullets] = useState(
    Array.isArray(post?.instagramCardBullets) && post.instagramCardBullets.length
      ? [post.instagramCardBullets[0] || '', post.instagramCardBullets[1] || '', post.instagramCardBullets[2] || '']
      : Array.isArray(post?.takeaways) && post.takeaways.length
        ? [post.takeaways[0] || '', post.takeaways[1] || '', post.takeaways[2] || '']
        : ['', '', '']
  );
  const [igCardPreviewUrl, setIgCardPreviewUrl] = useState(null);
  const [igCardPreviewBytes, setIgCardPreviewBytes] = useState(null);
  const [igCardSavedUrl, setIgCardSavedUrl] = useState(post?.instagramImageUrl || null);
  const [igCardPreviewLoading, setIgCardPreviewLoading] = useState(false);
  const [igCardPreviewError, setIgCardPreviewError] = useState(null);
  const [fbCopied, setFbCopied] = useState(false);

  const previewIgCard = async (persist = false) => {
    setIgCardPreviewLoading(true);
    setIgCardPreviewError(null);
    try {
      const data = await fetchJson('/api/admin/social-media/instagram-card-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          title: igCardHeadline,
          category: post.category,
          bullets: igCardBullets,
          handle: igUsername,
          persist,
        }),
      });
      if (data?.dataUrl) {
        setIgCardPreviewUrl(data.dataUrl);
        if (data.bytes) setIgCardPreviewBytes(data.bytes);
        if (data.savedUrl) setIgCardSavedUrl(data.savedUrl);
      } else {
        setIgCardPreviewError(data?.error || 'Could not render 4:5 card preview');
      }
    } catch (err) {
      setIgCardPreviewError(err?.message || 'Could not render 4:5 card preview');
    } finally {
      setIgCardPreviewLoading(false);
    }
  };

  const facebookUrl = `${PUBLIC_BASE_URL}/blog/${post.slug}?utm_source=facebook&utm_medium=social&utm_campaign=atlas_journal`;
  const facebookCopyText = `${post?.title || 'Atlas Clinical Journal'}\n\n${post?.excerpt || post?.summary || ''}\n\n${facebookUrl}`;
  // Always include the direct Atlas article link in the LinkedIn post body by default.
  const [linkInFirstComment, setLinkInFirstComment] = useState(false);
  const [ogLang, setOgLang] = useState('en');
  const [ogLoading, setOgLoading] = useState(false);
  const [ogResult, setOgResult] = useState(null);
  const [ogError, setOgError] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);

  const publicShareUrl = `${PUBLIC_BASE_URL}/blog/${post.slug}${ogLang === 'es' ? '?lang=es' : ''}`;
  const localizedTitle =
    (ogLang === 'es' ? post?.translations?.es?.title || post?.titleEs : null) || post?.title || 'Atlas Clinical Journal';
  const localizedExcerpt =
    (ogLang === 'es' ? post?.translations?.es?.excerpt || post?.excerptEs : null) || post?.excerpt || '';

  const inspectLiveOg = async (targetLang = ogLang) => {
    setOgLoading(true);
    setOgError(null);
    const targetUrl = `${PUBLIC_BASE_URL}/blog/${post.slug}${targetLang === 'es' ? '?lang=es' : ''}`;
    try {
      const data = await fetchJson('/api/admin/social-media/preview-og', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl, lang: targetLang }),
      });
      setOgResult(data);
    } catch (err) {
      setOgError(err?.message || 'Could not inspect live OpenGraph metadata');
    } finally {
      setOgLoading(false);
    }
  };

  const text = draft ?? '';
  const igText = instagramDraft ?? '';
  const checks = useMemo(() => lintLinkedInCopy(text), [text]);
  const passed = checks.filter((c) => c.ok).length;
  const igChecks = useMemo(() => lintInstagramCopy(igText), [igText]);
  const igPassed = igChecks.filter((c) => c.ok).length;

  const li = linkedInStatusOf(post, { publishingId: publishing ? post.id : null });
  const ig = instagramStatusOf(post, { publishingId: publishingInstagram ? post.id : null });
  const igUsername = String(instagramStatus?.username || 'mediluxegulf').replace(/^@/, '');
  const hasCoverImage = Boolean(post?.instagramImageUrl || resolvePreviewImage(post));
  const blogUrl = `/blog/${post.slug}`;
  const canPublish = linkedInStatus?.connected && !publishing && !generating && text.trim().length > 0;
  const canPublishIg = instagramStatus?.connected && !publishingInstagram && !generatingInstagram && hasCoverImage;

  return (
    <section className="smx-composer" aria-label={`Social media composer for ${post.title}`}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="smx-composer-head">
        <div style={{ minWidth: 0 }}>
          <h2 className="smx-composer-title">{post.title}</h2>
          <div className="smx-composer-meta">
            <span>{post.category}</span>
            <span>·</span>
            <span>{post.publishDate || (post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '—')}</span>
            {typeof post.views === 'number' && post.views > 0 && (
              <>
                <span>·</span>
                <span>{post.views} blog views</span>
              </>
            )}
            <span>·</span>
            <CopyableId value={post.slug} displayValue={post.slug.length > 28 ? `${post.slug.slice(0, 28)}…` : post.slug} />
          </div>
        </div>
        <div className="smx-composer-badges">
          <StatusBadge status={post.publishToBlog ? 'published' : 'draft'} customLabel={post.publishToBlog ? 'Blog live' : 'Blog draft'} />
          <StatusBadge status={li.status} customLabel={`LinkedIn · ${li.label}`} />
          <StatusBadge status={ig.status} customLabel={`IG · ${ig.label}`} />
        </div>
      </header>

      {/* ── Channel switcher ───────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div className="smx-segmented" role="tablist" aria-label="Target social channel">
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'linkedin'}
            className={channel === 'linkedin' ? 'is-active' : ''}
            onClick={() => setChannel('linkedin')}
          >
            LinkedIn
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'instagram'}
            className={channel === 'instagram' ? 'is-active' : ''}
            onClick={() => setChannel('instagram')}
          >
            <Camera size={13} /> Instagram @{igUsername}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'facebook'}
            className={channel === 'facebook' ? 'is-active' : ''}
            onClick={() => setChannel('facebook')}
          >
            <Globe size={13} /> Facebook · Mediluxe
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'share_og'}
            className={channel === 'share_og' ? 'is-active' : ''}
            onClick={() => {
              setChannel('share_og');
              if (!ogResult && !ogLoading) inspectLiveOg(ogLang);
            }}
          >
            <Globe size={13} /> WhatsApp / OG & Share
          </button>
        </div>
      </div>

      {channel === 'linkedin' && post.linkedInPublishStatus === 'failed' && post.linkedInError && !publishing && (
        <div className="smx-alert smx-alert--error" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Last LinkedIn attempt failed.</strong> {post.linkedInError}
          </div>
        </div>
      )}

      {channel === 'linkedin' && post.linkedInShared && post.linkedInPostId && (
        <div className="smx-alert smx-alert--success">
          <CheckCircle2 size={16} />
          <div>
            Live on LinkedIn since {post.linkedInSharedAt ? new Date(post.linkedInSharedAt).toLocaleDateString() : '—'}
            {post.linkedInMediaMode ? ` · ${post.linkedInMediaMode === 'IMAGE' ? 'native image' : 'article card'}` : ''}.{' '}
            <a href={`https://www.linkedin.com/feed/update/${post.linkedInPostId}`} target="_blank" rel="noopener noreferrer">
              View post ↗
            </a>
          </div>
        </div>
      )}

      {channel === 'instagram' && post.instagramPublishStatus === 'failed' && post.instagramError && !publishingInstagram && (
        <div className="smx-alert smx-alert--error" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Last Instagram attempt failed.</strong> {post.instagramError}
          </div>
        </div>
      )}

      {channel === 'instagram' && !hasCoverImage && (
        <div className="smx-alert smx-alert--warn" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Cover image required for Instagram.</strong> Add a public HTTPS `heroImageUrl` to this article before publishing to @{igUsername}.
          </div>
        </div>
      )}

      {channel === 'instagram' && post.instagramShared && post.instagramMediaId && (
        <div className="smx-alert smx-alert--success">
          <CheckCircle2 size={16} />
          <div>
            Live on Instagram (@{igUsername}) since {post.instagramSharedAt ? new Date(post.instagramSharedAt).toLocaleDateString() : '—'} · Media ID{' '}
            <CopyableId value={post.instagramMediaId} />
          </div>
        </div>
      )}

      <div className="smx-composer-grid">
        {channel === 'linkedin' ? (
          <>
            {/* ── LinkedIn Editor ─────────────────────────────────────────── */}
            <div className="smx-editor">
              <div className="smx-editor-toolbar">
                <span className="smx-section-title">Post copy (English)</span>
                <SaveIndicator state={saveState} />
              </div>

              <div className="smx-tone-row">
                <div className="smx-segmented" role="radiogroup" aria-label="Writing tone">
                  {Object.values(LINKEDIN_TONES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tone === t.id}
                      title={t.description}
                      className={tone === t.id ? 'is-active' : ''}
                      onClick={() => setTone(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="gcp-btn-secondary smx-ai-btn"
                    disabled={hooksLoading}
                    onClick={() => onGenerateHooks?.(post)}
                    title="Generate 3 opening hooks (<140 chars) and pick the strongest"
                  >
                    {hooksLoading ? <Loader2 size={14} className="smx-spin" /> : <Sparkles size={14} />}
                    {hooksLoading ? 'Hooks…' : '3 Hooks'}
                  </button>
                  <button
                    type="button"
                    className="gcp-btn-secondary smx-ai-btn"
                    disabled={generating}
                    onClick={() => onGenerate(post, { tone })}
                  >
                    {generating ? <Loader2 size={14} className="smx-spin" /> : <Sparkles size={14} />}
                    {generating ? 'Writing…' : text.trim() ? 'Rewrite with AI' : 'Write with AI'}
                  </button>
                </div>
              </div>

              {hooks.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 10px', borderRadius: 8, background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#6d28d9', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Click a hook to replace line 1:
                  </div>
                  {hooks.map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const lines = text.split('\n');
                        lines[0] = h.hook;
                        onChangeDraft(post.id, lines.join('\n'));
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '6px 9px',
                        borderRadius: 6,
                        border: '1px solid #e9d5ff',
                        background: '#fff',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        color: '#1e293b',
                        lineHeight: 1.35,
                      }}
                    >
                      <strong style={{ color: '#7c3aed', marginRight: 6 }}>{h.style}:</strong>
                      {h.hook}
                    </button>
                  ))}
                </div>
              )}

              <div className="smx-textarea-wrap">
                <textarea
                  value={text}
                  onChange={(e) => onChangeDraft(post.id, e.target.value)}
                  rows={14}
                  disabled={generating && !text}
                  placeholder={generating ? 'Drafting your post with AI…' : 'Write your LinkedIn post…'}
                  aria-label="LinkedIn post text"
                />
                {generating && (
                  <div className="smx-textarea-overlay" aria-hidden="true">
                    <Loader2 size={18} className="smx-spin" /> Drafting a {LINKEDIN_TONES[tone]?.label.toLowerCase()} version…
                  </div>
                )}
              </div>

              <LengthMeter length={text.length} tone={tone} />

              <div className="smx-checks">
                <button type="button" className="smx-checks-toggle" onClick={() => setChecksOpen((v) => !v)} aria-expanded={checksOpen}>
                  <span className={passed === checks.length ? 'smx-checks-ok' : 'smx-checks-warn'}>
                    Quality & compliance checks · {passed}/{checks.length}
                  </span>
                  <ChevronDown size={14} style={{ transform: checksOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
                </button>
                {checksOpen && (
                  <ul>
                    {checks.map((c) => (
                      <li key={c.id} className={c.ok ? 'is-ok' : 'is-warn'}>
                        {c.ok ? <CheckCircle2 size={13} /> : <Circle size={13} />} {c.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.78rem', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={linkInFirstComment}
                  onChange={(e) => setLinkInFirstComment(e.target.checked)}
                />
                <span>Put article link in 1st comment (higher organic reach)</span>
              </label>
            </div>

            {/* ── LinkedIn Preview ────────────────────────────────────────── */}
            <LinkedInFeedPreview
              post={post}
              text={text}
              memberName={linkedInStatus.memberName}
              generating={generating}
              linkInFirstComment={linkInFirstComment}
            />
          </>
        ) : channel === 'instagram' ? (
          <>
            {/* ── Instagram Editor ────────────────────────────────────────── */}
            <div className="smx-editor">
              <div className="smx-editor-toolbar">
                <span className="smx-section-title">Instagram caption (@{igUsername})</span>
                <SaveIndicator state={instagramSaveState} />
              </div>

              <div className="smx-tone-row">
                <div className="smx-segmented" role="radiogroup" aria-label="Instagram style">
                  {Object.values(INSTAGRAM_STYLES).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={igStyle === s.id}
                      title={s.description}
                      className={igStyle === s.id ? 'is-active' : ''}
                      onClick={() => setIgStyle(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="gcp-btn-secondary smx-ai-btn"
                  disabled={generatingInstagram}
                  onClick={() => onGenerateInstagram?.(post, { style: igStyle })}
                >
                  {generatingInstagram ? <Loader2 size={14} className="smx-spin" /> : <Sparkles size={14} />}
                  {generatingInstagram ? 'Writing…' : igText.trim() ? 'Rewrite with AI' : 'Write caption with AI'}
                </button>
              </div>

              <div className="smx-textarea-wrap">
                <textarea
                  value={igText}
                  onChange={(e) => onChangeInstagramDraft?.(post.id, e.target.value)}
                  rows={14}
                  disabled={generatingInstagram && !igText}
                  placeholder={generatingInstagram ? 'Drafting @mediluxegulf caption…' : 'Write your visual-first Instagram caption (optional — auto-formatted from article if blank)…'}
                  aria-label="Instagram caption text"
                />
                {generatingInstagram && (
                  <div className="smx-textarea-overlay" aria-hidden="true">
                    <Loader2 size={18} className="smx-spin" /> Drafting @mediluxegulf caption…
                  </div>
                )}
              </div>

              <InstagramLengthMeter length={igText.length} />

              <div className="smx-checks">
                <button type="button" className="smx-checks-toggle" onClick={() => setChecksOpen((v) => !v)} aria-expanded={checksOpen}>
                  <span className={igPassed === igChecks.length ? 'smx-checks-ok' : 'smx-checks-warn'}>
                    Instagram format checks · {igPassed}/{igChecks.length}
                  </span>
                  <ChevronDown size={14} style={{ transform: checksOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
                </button>
                {checksOpen && (
                  <ul>
                    {igChecks.map((c) => (
                      <li key={c.id} className={c.ok ? 'is-ok' : 'is-warn'}>
                        {c.ok ? <CheckCircle2 size={13} /> : <Circle size={13} />} {c.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Self-explanatory 4:5 Card Editor & Live Preview */}
              <div style={{ marginTop: 12, padding: 12, borderRadius: 10, border: '1px solid #cbd5e1', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.8rem', color: '#003666' }}>
                    4:5 Self-Explanatory Card (1080×1350)
                    {igCardPreviewBytes ? ` · ${(igCardPreviewBytes / 1024).toFixed(0)} KB` : ''}
                  </strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="gcp-btn-secondary"
                      disabled={igCardPreviewLoading || !hasCoverImage}
                      onClick={() => previewIgCard(false)}
                      style={{ minHeight: 32, padding: '0 10px', fontSize: '0.75rem' }}
                    >
                      {igCardPreviewLoading ? 'Rendering…' : 'Preview 4:5 Card'}
                    </button>
                    <button
                      type="button"
                      className="gcp-btn-primary"
                      disabled={igCardPreviewLoading || !hasCoverImage}
                      onClick={() => previewIgCard(true)}
                      style={{ minHeight: 32, padding: '0 10px', fontSize: '0.75rem' }}
                    >
                      {igCardSavedUrl ? 'Update 4:5 Card' : 'Save 4:5 Card'}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={igCardHeadline}
                  onChange={(e) => setIgCardHeadline(e.target.value)}
                  placeholder="Card headline (≤ 7 words works best)"
                  style={{ padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '0.8rem' }}
                />
                {igCardBullets.map((val, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={val}
                    onChange={(e) =>
                      setIgCardBullets((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                    }
                    placeholder={`Bullet ${idx + 1} (short B2C takeaway)`}
                    style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '0.78rem' }}
                  />
                ))}
                {igCardPreviewError && (
                  <div style={{ fontSize: '0.74rem', color: '#b91c1c' }}>{igCardPreviewError}</div>
                )}
              </div>
            </div>

            {/* ── Instagram Preview ───────────────────────────────────────── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {igCardPreviewUrl && (
                <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
                  <div style={{ padding: '6px 10px', fontSize: '0.72rem', fontWeight: 700, color: '#003666', borderBottom: '1px solid #e2e8f0' }}>
                    Rendered 4:5 Card Preview (1080×1350)
                  </div>
                  <img src={igCardPreviewUrl} alt="Rendered 4:5 Instagram card preview" style={{ width: '100%', height: 'auto', display: 'block' }} />
                </div>
              )}
              <InstagramFeedPreview
                post={post}
                caption={igText}
                username={igUsername}
                generating={generatingInstagram}
              />
            </div>
          </>
        ) : channel === 'facebook' ? (
          <>
            <div className="smx-editor" style={{ gap: 12 }}>
              <div className="smx-editor-toolbar">
                <span className="smx-section-title">Facebook Page · Mediluxe (16:9 + direct link)</span>
                <button
                  type="button"
                  className="gcp-btn-primary"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(facebookCopyText);
                      setFbCopied(true);
                      setTimeout(() => setFbCopied(false), 2000);
                    }
                  }}
                >
                  {fbCopied ? '✓ Copied for Meta Business' : 'Copy text for Meta Business'}
                </button>
              </div>
              <textarea
                readOnly
                rows={7}
                value={facebookCopyText}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: '0.84rem', lineHeight: 1.5, background: '#f8fafc', color: '#0f172a' }}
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
                  src={resolvePreviewImage(post)}
                  alt={post.title || ''}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              ) : (
                <div style={{ padding: 20, borderRadius: 8, border: '1px dashed #cbd5e1', fontSize: '0.78rem', color: '#64748b' }}>
                  No cover image set for this article.
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* ── Multi-Channel Share Hub (`next-share`) ──────────────────── */}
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
                hashtags={Array.isArray(post?.tags) && post.tags.length > 0 ? post.tags.slice(0, 4).map((t) => String(t).replace(/[^a-zA-Z0-9]/g, '')) : ['AtlasHealth', 'Longevity']}
                lang={ogLang}
                copied={shareCopied}
                onCopy={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(publicShareUrl);
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  }
                }}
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

            {/* ── Live Scraped OG Card Preview (`open-graph-scraper`) ───── */}
            <div className="smx-preview">
              <div className="smx-preview-toolbar">
                <span className="smx-section-title">Live OpenGraph / WhatsApp card</span>
              </div>
              <AtlasSocialPreviewCard
                title={ogResult?.ogTitle || localizedTitle}
                description={ogResult?.ogDescription || localizedExcerpt}
                imageUrl={ogResult?.imageUrl || resolvePreviewImage(post) || `${PUBLIC_BASE_URL}/api/og?topic=peptides&lang=${ogLang}`}
                lang={ogLang}
              />
            </div>
          </>
        )}
      </div>

      {/* ── Action bar (one primary CTA per channel) ───────────────────────── */}
      <footer className="smx-actionbar">
        <div className="smx-actionbar-secondary">
          <a className="gcp-btn-secondary smx-icon-btn" href={blogUrl} target="_blank" rel="noopener noreferrer" title="Open article on the Blog">
            <ExternalLink size={14} /> <span>View article</span>
          </a>
          <button
            type="button"
            className="gcp-btn-secondary smx-icon-btn"
            disabled={togglingBlog}
            onClick={() => onToggleBlog(post)}
            title={post.publishToBlog ? 'Hide from the public Blog' : 'Make public on the Blog'}
          >
            {post.publishToBlog ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{togglingBlog ? '…' : post.publishToBlog ? 'Hide from Blog' : 'Show on Blog'}</span>
          </button>
          <button type="button" className="gcp-btn-secondary smx-icon-btn smx-danger" onClick={() => onDelete(post)} title="Delete article">
            <Trash2 size={14} /> <span>Delete</span>
          </button>
        </div>

        <div className="smx-actionbar-primary">
          {channel === 'linkedin' ? (
            <>
              {!post.linkedInShared && isNextInQueue && linkedInStatus.autopilot && linkedInStatus.connected && (
                <span className="smx-autopilot-note">
                  <Clock size={13} /> Auto-posts {nextScheduleLabel}
                </span>
              )}
              {linkedInStatus.connected && instagramStatus.connected && canPublish && canPublishIg && (
                <button
                  type="button"
                  className="gcp-btn-secondary smx-icon-btn"
                  disabled={publishing || publishingInstagram}
                  onClick={() => onPublish(post, { channel: 'both', linkInFirstComment })}
                >
                  <Send size={14} /> <span>Publish Both</span>
                </button>
              )}
              {linkedInStatus.connected ? (
                <button
                  type="button"
                  className="gcp-btn-primary smx-publish-btn"
                  disabled={!canPublish}
                  onClick={() => onPublish(post, { channel: 'linkedin', linkInFirstComment })}
                >
                  {publishing ? <Loader2 size={15} className="smx-spin" /> : <Send size={15} />}
                  {publishing ? 'Publishing…' : post.linkedInShared ? 'Repost to LinkedIn' : 'Publish to LinkedIn'}
                </button>
              ) : (
                <button type="button" className="gcp-btn-primary smx-publish-btn" onClick={onConnect}>
                  Connect LinkedIn to publish
                </button>
              )}
            </>
          ) : channel === 'instagram' ? (
            <>
              {!post.instagramShared && isNextInstagramInQueue && instagramStatus.autopilot && instagramStatus.connected && (
                <span className="smx-autopilot-note">
                  <Clock size={13} /> Auto-posts {nextInstagramScheduleLabel}
                </span>
              )}
              {linkedInStatus.connected && instagramStatus.connected && canPublish && canPublishIg && (
                <button
                  type="button"
                  className="gcp-btn-secondary smx-icon-btn"
                  disabled={publishing || publishingInstagram}
                  onClick={() => onPublish(post, { channel: 'both', linkInFirstComment })}
                >
                  <Send size={14} /> <span>Publish Both</span>
                </button>
              )}
              {instagramStatus.connected ? (
                <button
                  type="button"
                  className="gcp-btn-primary smx-publish-btn"
                  disabled={!canPublishIg}
                  onClick={() => onPublish(post, { channel: 'instagram' })}
                >
                  {publishingInstagram ? <Loader2 size={15} className="smx-spin" /> : <Camera size={15} />}
                  {publishingInstagram ? 'Publishing…' : post.instagramShared ? 'Repost to Instagram' : 'Publish to Instagram'}
                </button>
              ) : (
                <button type="button" className="gcp-btn-primary smx-publish-btn" onClick={onConnectInstagram}>
                  <Camera size={15} /> Connect Instagram
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              className="gcp-btn-primary smx-publish-btn"
              disabled={ogLoading}
              onClick={() => inspectLiveOg(ogLang)}
            >
              {ogLoading ? <Loader2 size={15} className="smx-spin" /> : <Globe size={15} />}
              {ogLoading ? 'Scraping OG…' : `Verify Live OG (${ogLang.toUpperCase()})`}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
