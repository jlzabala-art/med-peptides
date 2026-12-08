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
} from '@/lib/icons';
import StatusBadge from '../../ui/StatusBadge';
import CopyableId from '../../ui/CopyableId';
import LinkedInFeedPreview from './LinkedInFeedPreview';
import { linkedInStatusOf } from './socialHelpers';
import { LINKEDIN_TONES, DEFAULT_TONE, lintLinkedInCopy } from '@/lib/social/linkedinCopy';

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


/**
 * LinkedInComposer — single place to review, edit and publish a post.
 * One primary CTA ("Publish to LinkedIn"), autosave, AI tones, quality checks
 * and a faithful LinkedIn feed preview.
 */
export default function LinkedInComposer({
  post,
  draft,
  hooks = [],
  hooksLoading = false,
  saveState,
  generating,
  publishing,
  togglingBlog,
  linkedInStatus,
  isNextInQueue,
  nextScheduleLabel,
  onChangeDraft,
  onGenerate,
  onGenerateHooks,
  onPublish,
  onToggleBlog,
  onDelete,
  onConnect,
}) {
  // Parent remounts this component per article (key={post.id}), so initial state is enough.
  const [tone, setTone] = useState(post?.linkedinTone || DEFAULT_TONE);
  const [checksOpen, setChecksOpen] = useState(false);
  // Always include the direct Atlas article link in the LinkedIn post body by default.
  const [linkInFirstComment, setLinkInFirstComment] = useState(false);

  const text = draft ?? '';
  const checks = useMemo(() => lintLinkedInCopy(text), [text]);
  const passed = checks.filter((c) => c.ok).length;
  const li = linkedInStatusOf(post, { publishingId: publishing ? post.id : null });
  const blogUrl = `/blog/${post.slug}`;
  const canPublish = linkedInStatus.connected && !publishing && !generating && text.trim().length > 0;

  return (
    <section className="smx-composer" aria-label={`LinkedIn composer for ${post.title}`}>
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
        </div>
      </header>

      {post.linkedInPublishStatus === 'failed' && post.linkedInError && !publishing && (
        <div className="smx-alert smx-alert--error" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Last publish attempt failed.</strong> {post.linkedInError}
          </div>
        </div>
      )}

      {post.linkedInShared && post.linkedInPostId && (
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

      <div className="smx-composer-grid">
        {/* ── Editor ───────────────────────────────────────────────────────── */}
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

        {/* ── Preview ──────────────────────────────────────────────────────── */}
        <LinkedInFeedPreview
          post={post}
          text={text}
          memberName={linkedInStatus.memberName}
          generating={generating}
          linkInFirstComment={linkInFirstComment}
        />
      </div>

      {/* ── Action bar (one primary CTA) ───────────────────────────────────── */}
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
          {!post.linkedInShared && isNextInQueue && linkedInStatus.autopilot && linkedInStatus.connected && (
            <span className="smx-autopilot-note">
              <Clock size={13} /> Auto-posts {nextScheduleLabel}
            </span>
          )}
          {linkedInStatus.connected ? (
            <button type="button" className="gcp-btn-primary smx-publish-btn" disabled={!canPublish} onClick={() => onPublish(post, { linkInFirstComment })}>
              {publishing ? <Loader2 size={15} className="smx-spin" /> : <Send size={15} />}
              {publishing ? 'Publishing…' : post.linkedInShared ? 'Repost to LinkedIn' : 'Publish to LinkedIn'}
            </button>
          ) : (
            <button type="button" className="gcp-btn-primary smx-publish-btn" onClick={onConnect}>
              Connect LinkedIn to publish
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
