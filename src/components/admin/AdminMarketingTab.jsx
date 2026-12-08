"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Share2, FileText, Globe, Layers, AlertTriangle, Loader2 } from '@/lib/icons';
import PageHeader from '../ui/PageHeader';
import MetricCard from '../ui/MetricCard';
import GlobalSearchBar from '../ui/GlobalSearchBar';
import DataTable from '../ui/DataTable';
import StatusBadge from '../ui/StatusBadge';
import EmptyState from '../ui/EmptyState';
import notifier from '../../services/NotificationService';
import { fetchJson } from '@/lib/http/fetchJson';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useSocialMediaWorkspace } from './social/useSocialMediaWorkspace';
import LinkedInComposer from './social/LinkedInComposer';
import { linkedInStatusOf, resolvePreviewImage } from './social/socialHelpers';
import './social/SocialMedia.css';

const FN_BASE = 'https://us-central1-med-peptides-app.cloudfunctions.net';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'queued', label: 'Queued for LinkedIn' },
  { id: 'shared', label: 'Shared on LinkedIn' },
  { id: 'failed', label: 'Needs attention' },
  { id: 'blog_hidden', label: 'Blog drafts' },
];

function computeNextScheduleLabel() {
  const d = new Date();
  for (let i = 0; i < 8; i++) {
    const day = d.getDay(); // 2 = Tue, 4 = Thu
    if ((day === 2 || day === 4) && (i > 0 || d.getHours() < 9)) {
      return `${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · 09:00 CET`;
    }
    d.setDate(d.getDate() + 1);
  }
  return 'Tue / Thu · 09:00 CET';
}

/**
 * Admin → Content & Social Media
 * Editorial queue (left) + LinkedIn composer with live feed preview (right).
 * < 1100px: the composer opens inline under the selected row (Master-Detail).
 */
export default function AdminMarketingTab({ isSubTab = false }) {
  const ws = useSocialMediaWorkspace();
  const { posts, kpis, linkedInStatus, loading, drafts, saveState, generatingIds, publishingId, togglingBlogId } = ws;

  const isWide = useMediaQuery('(min-width: 1100px)');
  const [authLoading, setAuthLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const nextScheduleLabel = useMemo(() => computeNextScheduleLabel(), []);
  const nextQueuedId = useMemo(() => posts.find((p) => !p.linkedInShared)?.id || null, [posts]);

  // ── LinkedIn OAuth (connect / callback) ─────────────────────────────────────
  const handleConnectLinkedIn = useCallback(async () => {
    setAuthLoading(true);
    try {
      const redirectUri = `${window.location.origin}${window.location.pathname}`;
      const data = await fetchJson(`${FN_BASE}/generateLinkedinAuthUrl?redirectUri=${encodeURIComponent(redirectUri)}`);
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      notifier.error('No LinkedIn authorization URL received');
    } catch (e) {
      notifier.error(e.message || 'Error reaching the LinkedIn OAuth service');
    }
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const oauthError = params.get('error_description') || params.get('error');
    if (!code && !oauthError) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    if (oauthError) {
      notifier.error(`LinkedIn authorization cancelled: ${oauthError}`);
      return;
    }
    setAuthLoading(true);
    fetchJson(`${FN_BASE}/handleLinkedinAuthCallback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, redirectUri: `${window.location.origin}${window.location.pathname}` }),
    })
      .then((data) => {
        if (data.success) notifier.success(data.memberName ? `LinkedIn connected as ${data.memberName}` : 'LinkedIn connected');
        else notifier.error(`LinkedIn connection failed: ${data.error || 'Unknown error'}`);
      })
      .catch((e) => notifier.error(e.message || 'Failed to complete the LinkedIn connection'))
      .finally(() => {
        setAuthLoading(false);
        ws.loadData({ silent: true });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Filtering ───────────────────────────────────────────────────────────────
  const filterCounts = useMemo(
    () => ({
      all: posts.length,
      queued: posts.filter((p) => !p.linkedInShared).length,
      shared: posts.filter((p) => p.linkedInShared).length,
      failed: posts.filter((p) => p.linkedInPublishStatus === 'failed').length,
      blog_hidden: posts.filter((p) => !p.publishToBlog).length,
    }),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (activeFilter === 'queued' && p.linkedInShared) return false;
      if (activeFilter === 'shared' && !p.linkedInShared) return false;
      if (activeFilter === 'failed' && p.linkedInPublishStatus !== 'failed') return false;
      if (activeFilter === 'blog_hidden' && p.publishToBlog) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, activeFilter]);

  const activeFilterChips = useMemo(() => {
    if (activeFilter === 'all') return [];
    const found = STATUS_FILTERS.find((f) => f.id === activeFilter);
    return found ? [{ key: 'channel', label: 'Status', value: found.label, onRemove: () => setActiveFilter('all') }] : [];
  }, [activeFilter]);

  // Default selection: the article that will be posted next (or the first visible).
  useEffect(() => {
    if (loading) return;
    if (selectedId && filteredPosts.some((p) => p.id === selectedId)) return;
    const fallback = filteredPosts.find((p) => p.id === nextQueuedId) || filteredPosts[0];
    setSelectedId(isWide ? fallback?.id || null : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, filteredPosts, nextQueuedId, isWide]);

  const selectedPost = useMemo(() => posts.find((p) => p.id === selectedId) || null, [posts, selectedId]);

  // Opening an article guarantees it has ready-to-publish copy.
  useEffect(() => {
    if (selectedPost) ws.ensureCopy(selectedPost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPost?.id]);

  const selectPost = useCallback(
    (post) => {
      if (selectedId && selectedId !== post.id) ws.flushDraft(selectedId);
      setSelectedId(post.id);
    },
    [selectedId, ws]
  );

  // ── Table (queue) ───────────────────────────────────────────────────────────
  const columns = [
    {
      key: 'title',
      header: 'Article',
      render: (post) => {
        const img = resolvePreviewImage(post);
        const hasCopy = Boolean(String(drafts[post.id] ?? post.linkedinPost ?? '').trim());
        return (
          <div className="smx-row">
            {img ? <img className="smx-thumb" src={img} alt="" loading="lazy" /> : <div className="smx-thumb" aria-hidden="true" />}
            <div style={{ minWidth: 0 }}>
              <div className="smx-row-title">{post.title}</div>
              <div className="smx-row-meta">
                <span>{post.category}</span>
                <span>·</span>
                <span>{post.publishDate || (post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '—')}</span>
                {!post.linkedInShared && post.id === nextQueuedId && <span className="smx-tag smx-tag--next">#1 Next</span>}
                {!post.linkedInShared &&
                  (generatingIds.has(post.id) ? (
                    <span className="smx-tag smx-tag--drafting">Drafting…</span>
                  ) : hasCopy ? (
                    <span className="smx-tag smx-tag--ready">Copy ready</span>
                  ) : null)}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      width: '150px',
      render: (post) => {
        const li = linkedInStatusOf(post, { publishingId });
        return (
          <div className="smx-status-stack">
            <StatusBadge status={li.status} customLabel={`LinkedIn · ${li.label}`} />
            <StatusBadge status={post.publishToBlog ? 'published' : 'draft'} customLabel={post.publishToBlog ? 'Blog live' : 'Blog draft'} />
          </div>
        );
      },
    },
  ];

  const renderComposer = (post) => (
    <LinkedInComposer
      key={post.id}
      post={post}
      draft={drafts[post.id] ?? post.linkedinPost ?? ''}
      hooks={ws.hooksByPost?.[post.id] || []}
      hooksLoading={ws.hooksLoadingId === post.id}
      saveState={saveState[post.id]}
      generating={generatingIds.has(post.id)}
      publishing={publishingId === post.id || post.linkedInPublishStatus === 'publishing'}
      togglingBlog={togglingBlogId === post.id}
      linkedInStatus={linkedInStatus}
      isNextInQueue={post.id === nextQueuedId}
      nextScheduleLabel={nextScheduleLabel}
      onChangeDraft={ws.updateDraft}
      onGenerate={ws.generateCopy}
      onGenerateHooks={ws.generateHooks}
      onPublish={ws.publish}
      onToggleBlog={ws.toggleBlog}
      onDelete={(p) => ws.deletePost(p, () => setSelectedId(null))}
      onConnect={handleConnectLinkedIn}
    />
  );

  // ── Header status cluster ───────────────────────────────────────────────────
  const chipClass = !linkedInStatus.connected ? 'is-off' : linkedInStatus.isExpiringSoon ? 'is-warn' : '';
  const headerActions = (
    <div className="smx-header-actions">
      <span className={`smx-li-chip ${chipClass}`} title={linkedInStatus.expiresAt ? `Token expires ${new Date(linkedInStatus.expiresAt).toLocaleDateString()}` : undefined}>
        <span className="dot" />
        {linkedInStatus.connected ? (
          <>
            LinkedIn{linkedInStatus.memberName ? ` · ${linkedInStatus.memberName}` : ''}
            <small>{linkedInStatus.daysRemaining != null ? `${linkedInStatus.daysRemaining}d` : ''}</small>
          </>
        ) : (
          <>LinkedIn {linkedInStatus.isExpired ? 'expired' : 'not connected'}</>
        )}
      </span>
      <button
        type="button"
        className="smx-switch"
        role="switch"
        aria-checked={linkedInStatus.autopilot}
        disabled={ws.savingSettings}
        onClick={ws.toggleAutopilot}
        title="Automatically publish the #1 queued article every Tue & Thu at 09:00 CET"
      >
        <span className="smx-switch-track" />
        Autopilot <small>{linkedInStatus.autopilot ? nextScheduleLabel : 'paused'}</small>
      </button>
      {(!linkedInStatus.connected || linkedInStatus.isExpiringSoon) && (
        <button type="button" className="gcp-btn-primary" disabled={authLoading} onClick={handleConnectLinkedIn} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {authLoading ? <Loader2 size={14} className="smx-spin" /> : <Share2 size={14} />}
          {authLoading ? 'Connecting…' : linkedInStatus.hasAccessToken ? 'Reconnect LinkedIn' : 'Connect LinkedIn'}
        </button>
      )}
    </div>
  );

  const scopeLabel =
    activeFilter === 'all' && !searchQuery
      ? `Entire Database (${kpis.total ?? 0} items)`
      : `Matching Active Filters (${filteredPosts.length} of ${kpis.total ?? 0})`;

  return (
    <div className="smx-page">
      {!isSubTab ? (
        <PageHeader
          title="Content & Social Media"
          subtitle="Review, polish and publish your clinical articles on LinkedIn"
          panel="admin"
          actions={headerActions}
        />
      ) : (
        headerActions
      )}

      <div className="smx-body" style={{ padding: isSubTab ? 0 : '0 24px' }}>
        {/* Alerts only when action is required */}
        {!loading && !linkedInStatus.connected && (
          <div className={`smx-alert ${linkedInStatus.isExpired ? 'smx-alert--error' : 'smx-alert--info'} smx-alert-row`} role="alert">
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <AlertTriangle size={16} />
              <div>
                <strong>{linkedInStatus.isExpired ? 'LinkedIn token expired.' : 'LinkedIn is not connected.'}</strong> Publishing and
                Autopilot are paused. Your drafts keep being prepared so you can publish as soon as you reconnect.
              </div>
            </div>
          </div>
        )}
        {!loading && linkedInStatus.connected && linkedInStatus.isExpiringSoon && (
          <div className="smx-alert smx-alert--warn">
            <AlertTriangle size={16} />
            <div>
              <strong>LinkedIn token expires in {linkedInStatus.daysRemaining} days.</strong> Reconnect now to avoid interrupting Autopilot.
            </div>
          </div>
        )}

        {/* KPIs (Rule #22) */}
        <div className="smx-kpis">
          <MetricCard title="Total Articles" value={kpis.total} subtitle="Entire blogPosts collection" icon={FileText} color="#003666" loading={loading} onClick={() => setActiveFilter('all')} />
          <MetricCard title="Queued for LinkedIn" value={kpis.readyInQueue} subtitle={`${kpis.copyReady ?? 0} with copy ready`} icon={Layers} color="#d97706" loading={loading} onClick={() => setActiveFilter('queued')} />
          <MetricCard title="Shared on LinkedIn" value={kpis.sharedLinkedIn} subtitle="Live on personal profile" icon={Share2} color="#0a66c2" loading={loading} onClick={() => setActiveFilter('shared')} />
          <MetricCard title="Published on Blog" value={kpis.publishedBlog} subtitle="Publicly accessible URLs" icon={Globe} color="#0d9488" loading={loading} onClick={() => setActiveFilter('all')} />
        </div>

        {/* Search + filters (Rules #7, #24) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <GlobalSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search articles by title, category, slug or tag…"
            resultCount={filteredPosts.length}
            isLoading={loading}
            namespace="admin-social-media"
            size="lg"
            filters={activeFilterChips}
          />
          <div className="smx-filter-row">
            {STATUS_FILTERS.filter((f) => f.id !== 'failed' || filterCounts.failed > 0).map((f) => (
              <button key={f.id} type="button" className={`smx-pill ${activeFilter === f.id ? 'is-active' : ''}`} onClick={() => setActiveFilter(f.id)}>
                {f.label}
                <span className="count">{filterCounts[f.id]}</span>
              </button>
            ))}
            <span className="smx-scope">{scopeLabel}</span>
          </div>
        </div>

        {/* Workspace: queue + composer */}
        {!loading && filteredPosts.length === 0 ? (
          <div className="smx-list">
            <EmptyState
              icon={FileText}
              title="No matching articles"
              subtitle="Clear your search or status filter to see every article."
              action={
                activeFilter !== 'all' || searchQuery
                  ? { label: 'Reset filters', onClick: () => { setActiveFilter('all'); setSearchQuery(''); } }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="smx-workspace">
            <div className="smx-list">
              <DataTable
                columns={columns}
                data={filteredPosts}
                isLoading={loading}
                initialRowsPerPage={25}
                onRowClick={(row, toggleExpand) => {
                  selectPost(row);
                  if (!isWide) toggleExpand?.();
                }}
                expandableRender={isWide ? undefined : renderComposer}
                hideExpandColumn={isWide}
                getRowProps={(row) => (isWide && row.id === selectedId ? { className: 'smx-row-selected' } : {})}
                emptyMessage="No blog articles found."
              />
            </div>

            {isWide && (
              <div className="smx-detail">
                {selectedPost ? (
                  renderComposer(selectedPost)
                ) : (
                  <div className="smx-detail-empty">
                    <EmptyState icon={Share2} title="Select an article" subtitle="Pick an article from the queue to review and publish its LinkedIn post." />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
