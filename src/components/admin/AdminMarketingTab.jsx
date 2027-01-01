"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { Share2, FileText, Layers, AlertTriangle, Loader2, Camera, X, Settings2, ChevronDown } from '@/lib/icons';
import PageHeader from '../ui/PageHeader';
import FacebookSettingsPanel from './social/FacebookSettingsPanel';
import { socialMediaRepository, resolvePublishedChannelUrl } from '@/repositories/socialMediaRepository';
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
import { linkedInStatusOf, instagramStatusOf, resolvePreviewImage } from './social/socialHelpers';
import GcpSideDrawer from '../ui/GcpSideDrawer';
import AtlasBlogEditor from '../blog/AtlasBlogEditor';
import { saveBlogPost } from '@/repositories/blogRepository';
import { auth } from '@/firebase';
import {
  slugifyHeading,
  estimateReadingTimeMinutes,
  convertBlogBlocksToMdx,
} from '@/lib/blog/mdxClinicalUtils';
import toast from '@/lib/toast';
import './social/SocialMedia.css';

const FN_BASE = 'https://us-central1-med-peptides-app.cloudfunctions.net';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'missing_channel', label: 'Missing channel (1–2/3)' },
  { id: 'queued', label: 'Queued LinkedIn' },
  { id: 'ig_queued', label: 'Queued Instagram' },
  { id: 'shared', label: 'Shared LinkedIn' },
  { id: 'ig_shared', label: 'Shared Instagram' },
  { id: 'fb_shared', label: 'Shared Facebook' },
  { id: 'failed', label: 'Needs attention' },
  { id: 'blog_hidden', label: 'Blog drafts' },
];

function computeNextScheduleLabel(minute = 0) {
  const mm = String(minute).padStart(2, '0');
  const d = new Date();
  for (let i = 0; i < 8; i++) {
    const day = d.getDay(); // 2 = Tue, 4 = Thu
    if ((day === 2 || day === 4) && (i > 0 || d.getHours() < 9 || (d.getHours() === 9 && d.getMinutes() < minute))) {
      return `${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · 09:${mm} CET`;
    }
    d.setDate(d.getDate() + 1);
  }
  return `Tue / Thu · 09:${mm} CET`;
}

/**
 * Admin → Content & Social Media
 * Editorial queue (left) + LinkedIn & Instagram composer with live feed previews (right).
 * < 1100px: the composer opens inline under the selected row (Master-Detail).
 */
export default function AdminMarketingTab({ isSubTab = false }) {
  const ws = useSocialMediaWorkspace();
  const [blogEditorOpen, setBlogEditorOpen] = useState(false);
  const [blogDraftMdx, setBlogDraftMdx] = useState('');
  const [blogDraftTitle, setBlogDraftTitle] = useState('');
  const [blogDraftCategory, setBlogDraftCategory] = useState('Clinical Science');
  const [blogDraftExcerpt, setBlogDraftExcerpt] = useState('');
  const [blogDraftHeroUrl, setBlogDraftHeroUrl] = useState('');
  const [blogDraftImageStyle, setBlogDraftImageStyle] = useState(0);
  const [generatingHeroImage, setGeneratingHeroImage] = useState(false);
  const [blogDraftTakeaways, setBlogDraftTakeaways] = useState('');
  const [blogDraftPayload, setBlogDraftPayload] = useState(null);
  const [savingBlogDraft, setSavingBlogDraft] = useState(false);

  const handleGenerateEditorialHero = useCallback(
    async ({ silent = false, titleOverride, slugOverride } = {}) => {
      const targetTitle = (titleOverride ?? blogDraftTitle).trim();
      if (!targetTitle) {
        if (!silent) toast.error('Enter an article title first to generate an editorial photo.');
        return null;
      }
      const targetSlug = (slugOverride ?? slugifyHeading(targetTitle)) || `article-${Date.now()}`;
      setGeneratingHeroImage(true);
      try {
        const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
        const data = await fetchJson('/api/admin/social-media/generate-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            title: targetTitle,
            slug: targetSlug,
            styleIndex: blogDraftImageStyle,
          }),
        });
        if (data?.imageUrl) {
          setBlogDraftHeroUrl(data.imageUrl);
          if (!silent) toast.success('16:9 editorial hero photo generated.');
          return data.imageUrl;
        }
        return null;
      } catch (err) {
        if (!silent) {
          toast.error(err?.message || 'Failed to generate editorial hero photo.');
        }
        return null;
      } finally {
        setGeneratingHeroImage(false);
      }
    },
    [blogDraftTitle, blogDraftImageStyle]
  );
  const {
    posts,
    kpis,
    linkedInStatus,
    instagramStatus,
    loading,
    drafts,
    instagramDrafts,
    saveState,
    instagramSaveState,
    generatingIds,
    generatingIgIds,
    publishingId,
    publishingIgId,
    togglingBlogId,
    savingIgSettings,
  } = ws;

  const isWide = useMediaQuery('(min-width: 1100px)');
  const [authLoading, setAuthLoading] = useState(false);
  const [igSetupOpen, setIgSetupOpen] = useState(false);
  const [igAdvancedOpen, setIgAdvancedOpen] = useState(false);
  const [showFbSettings, setShowFbSettings] = useState(false);
  const [fbLiveStatus, setFbLiveStatus] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { ok, data: json } = await socialMediaRepository.getFacebookStatus();
        if (active && ok && json?.ok) setFbLiveStatus(json);
      } catch {
        // Non-blocking
      }
    })();
    return () => { active = false; };
  }, []);
  const [igForm, setIgForm] = useState({
    igUserId: '',
    accessToken: '',
    username: 'mediluxegulf',
    appId: '',
    appSecret: '',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const nextScheduleLabel = useMemo(() => computeNextScheduleLabel(0), []);
  const nextIgScheduleLabel = useMemo(() => computeNextScheduleLabel(15), []);
  const nextQueuedId = useMemo(() => posts.find((p) => !p.linkedInShared)?.id || null, [posts]);
  const nextIgQueuedId = useMemo(
    () => posts.find((p) => p.publishToBlog && !p.instagramShared && Boolean(p.heroImageUrl))?.id || null,
    [posts]
  );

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
    safeReplaceState(window.location.pathname);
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
      missing_channel: posts.filter((p) => {
        const count = (p.linkedInShared ? 1 : 0) + (p.instagramShared ? 1 : 0) + (p.facebookShared ? 1 : 0);
        return count > 0 && count < 3;
      }).length,
      queued: posts.filter((p) => !p.linkedInShared).length,
      ig_queued: posts.filter((p) => p.publishToBlog && !p.instagramShared && Boolean(p.heroImageUrl)).length,
      shared: posts.filter((p) => p.linkedInShared).length,
      ig_shared: posts.filter((p) => p.instagramShared).length,
      fb_shared: posts.filter((p) => p.facebookShared).length,
      failed: posts.filter((p) => p.linkedInPublishStatus === 'failed' || p.instagramPublishStatus === 'failed' || p.facebookPublishStatus === 'failed').length,
      blog_hidden: posts.filter((p) => !p.publishToBlog).length,
    }),
    [posts]
  );

  const [channelFilter, setChannelFilter] = useState('all'); // 'all' | 'linkedin' | 'instagram' | 'facebook'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'missing' | 'queued' | 'published' | 'failed' | 'drafts'
  const [scheduleChannel, setScheduleChannel] = useState('all'); // 'all' | 'LI' | 'IG'
  const [scheduleCollapsed, setScheduleCollapsed] = useState(true);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const done = (p.linkedInShared ? 1 : 0) + (p.instagramShared ? 1 : 0) + (p.facebookShared ? 1 : 0);
      if (statusFilter === 'missing' && !(done > 0 && done < 3)) return false;
      if (statusFilter === 'drafts' && p.publishToBlog) return false;
      if (statusFilter === 'failed') {
        const failLi = p.linkedInPublishStatus === 'failed';
        const failIg = p.instagramPublishStatus === 'failed';
        const failFb = p.facebookPublishStatus === 'failed';
        if (channelFilter === 'linkedin' && !failLi) return false;
        if (channelFilter === 'instagram' && !failIg) return false;
        if (channelFilter === 'facebook' && !failFb) return false;
        if (channelFilter === 'all' && !(failLi || failIg || failFb)) return false;
      }
      if (statusFilter === 'queued') {
        if (channelFilter === 'linkedin' && p.linkedInShared) return false;
        if (channelFilter === 'instagram' && (p.instagramShared || !p.heroImageUrl)) return false;
        if (channelFilter === 'facebook' && p.facebookShared) return false;
        if (channelFilter === 'all' && done === 3) return false;
      }
      if (statusFilter === 'published') {
        if (channelFilter === 'linkedin' && !p.linkedInShared) return false;
        if (channelFilter === 'instagram' && !p.instagramShared) return false;
        if (channelFilter === 'facebook' && !p.facebookShared) return false;
        if (channelFilter === 'all' && done === 0) return false;
      }
      if (statusFilter === 'all' && channelFilter !== 'all') {
        if (channelFilter === 'linkedin' && p.linkedInShared) return false;
        if (channelFilter === 'instagram' && p.instagramShared) return false;
        if (channelFilter === 'facebook' && p.facebookShared) return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, channelFilter, statusFilter]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (channelFilter !== 'all') {
      chips.push({ key: 'ch', label: 'Channel', value: channelFilter.toUpperCase(), onRemove: () => setChannelFilter('all') });
    }
    if (statusFilter !== 'all') {
      chips.push({ key: 'st', label: 'Status', value: statusFilter, onRemove: () => setStatusFilter('all') });
    }
    return chips;
  }, [channelFilter, statusFilter]);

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
      if (selectedId && selectedId !== post.id) {
        ws.flushDraft(selectedId);
        ws.flushInstagramDraft(selectedId);
      }
      setSelectedId(post.id);
    },
    [selectedId, ws]
  );

  const openIgSetup = useCallback(() => {
    setIgForm((prev) => ({
      ...prev,
      igUserId: instagramStatus.igUserId || prev.igUserId || '',
      username: instagramStatus.username || prev.username || 'mediluxegulf',
      accessToken: '',
    }));
    setIgSetupOpen((v) => !v);
  }, [instagramStatus.igUserId, instagramStatus.username]);

  const handleSubmitIgSetup = async (e) => {
    e.preventDefault();
    const ok = await ws.connectInstagram(igForm);
    if (ok) {
      setIgSetupOpen(false);
      setIgForm((prev) => ({ ...prev, accessToken: '', appSecret: '' }));
    }
  };

  // ── Full-width GCP Table (fits comfortably on laptop, zero clipped badges, 1-click Publish) ──
  const renderChannelCell = (post, ch, isLive, isFailed, statusObj, busy) => {
    const canQuickPublish = (ch === 'linkedin' || ch === 'instagram') && !isLive;
    const shortLabel = statusObj
      ? String(statusObj.label || '').replace(/^Scheduled\s+/i, 'Sched. ')
      : isLive
        ? 'Published'
        : isFailed
          ? 'Failed'
          : 'Pending';
    const liveUrl = isLive ? resolvePublishedChannelUrl(post, ch) : null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
        {liveUrl ? (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ textDecoration: 'none' }}
            title={`Open live ${ch} post`}
          >
            <StatusBadge status="published" customLabel="Published ↗" />
          </a>
        ) : (
          <StatusBadge
            status={isLive ? 'published' : isFailed ? 'error' : statusObj?.status || 'pending'}
            customLabel={isLive ? 'Published' : shortLabel}
          />
        )}
        {canQuickPublish && (
          <button
            type="button"
            disabled={busy || (ch === 'instagram' && !post.heroImageUrl)}
            onClick={(e) => {
              e.stopPropagation();
              ws.publish(post, { channel: ch });
            }}
            style={{
              minHeight: 22,
              padding: '0 7px',
              borderRadius: 5,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#003666',
              fontSize: '0.67rem',
              fontWeight: 700,
              cursor: busy || (ch === 'instagram' && !post.heroImageUrl) ? 'not-allowed' : 'pointer',
              opacity: busy || (ch === 'instagram' && !post.heroImageUrl) ? 0.55 : 1,
              whiteSpace: 'nowrap',
            }}
          >
            {busy ? 'Publishing…' : 'Publish →'}
          </button>
        )}
      </div>
    );
  };

  const columns = [
    {
      key: 'title',
      header: channelFilter === 'instagram' ? 'Article · IG 4:5' : channelFilter === 'facebook' ? 'Article · FB 4:5' : 'Article',
      render: (_val, post) => {
        if (!post) return null;
        const isIgView = channelFilter === 'instagram';
        const isFbView = channelFilter === 'facebook';
        const hasIgCard = Boolean(post.instagramImageUrl);
        const hasFbImg = Boolean(post.facebookImageUrl);
        const isPortrait4x5 = (isIgView && hasIgCard) || (isFbView && (hasFbImg || hasIgCard));
        const img = isIgView
          ? (post.instagramImageUrl || resolvePreviewImage(post))
          : isFbView
            ? (post.facebookImageUrl || post.instagramImageUrl || resolvePreviewImage(post))
            : resolvePreviewImage(post);
        const thumbStyle = isPortrait4x5
          ? { width: 48, height: 60, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid #c4b5fd' }
          : isIgView
            ? { width: 48, height: 60, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px dashed #f59e0b' }
            : { width: 64, height: 38, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid #e2e8f0' };
        const badgeLabel = isIgView ? (hasIgCard ? '4:5' : '16:9') : isFbView ? (hasFbImg ? 'FB' : hasIgCard ? '4:5' : '16:9') : null;
        const badgeStyle = isIgView
          ? { position: 'absolute', bottom: 2, right: 2, fontSize: '0.52rem', fontWeight: 800, padding: '1px 3px', borderRadius: 3, background: hasIgCard ? 'rgba(15,23,42,0.82)' : 'rgba(217,119,6,0.92)', color: '#fff', lineHeight: 1.1 }
          : { position: 'absolute', bottom: 2, right: 2, fontSize: '0.52rem', fontWeight: 800, padding: '1px 3px', borderRadius: 3, background: 'rgba(24,119,242,0.9)', color: '#fff', lineHeight: 1.1 };
        const hasCopy = Boolean(String(drafts[post.id] ?? post.linkedinPost ?? '').trim());
        return (
          <div className="smx-row" style={{ gap: 10 }}>
            {img ? (
              <div style={{ position: 'relative', flexShrink: 0, lineHeight: 0 }}>
                <img
                  className="smx-thumb"
                  src={img}
                  alt={post.title || ''}
                  loading="lazy"
                  style={thumbStyle}
                />
                {badgeLabel && <span style={badgeStyle}>{badgeLabel}</span>}
              </div>
            ) : (
              <div
                className="smx-thumb"
                aria-hidden="true"
                style={{ width: isIgView ? 48 : 64, height: isIgView ? 60 : 38, borderRadius: 6, flexShrink: 0, background: '#f1f5f9', border: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: '#64748b' }}
              >
                No img
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div className="smx-row-title" style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.84rem', lineHeight: 1.28 }}>
                {post.title || post.id}
              </div>
              <div className="smx-row-meta" style={{ marginTop: 2 }}>
                {!post.linkedInShared && post.id === nextQueuedId && <span className="smx-tag smx-tag--next">#1 Next</span>}
                {!post.linkedInShared &&
                  (generatingIds.has(post.id) ? (
                    <span className="smx-tag smx-tag--drafting">Drafting…</span>
                  ) : hasCopy ? (
                    <span style={{ fontSize: '0.67rem', fontWeight: 600, color: '#15803d' }}>● Copy ready</span>
                  ) : null)}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      width: '138px',
      render: (_val, post) => {
        if (!post) return null;
        const dateLabel = post.publishDate || (post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '—');
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: '0.75rem' }}>
            <span style={{ fontWeight: 600, color: '#334155', lineHeight: 1.25 }}>{post.category || 'Clinical'}</span>
            <span style={{ color: '#64748b', fontSize: '0.69rem' }}>{dateLabel}</span>
          </div>
        );
      },
    },
    {
      key: 'linkedInShared',
      header: 'LinkedIn',
      width: '142px',
      render: (_val, post) => {
        if (!post) return null;
        const li = linkedInStatusOf(post, { publishingId });
        return renderChannelCell(
          post,
          'linkedin',
          Boolean(post.linkedInShared),
          post.linkedInPublishStatus === 'failed',
          li,
          publishingId === post.id || post.linkedInPublishStatus === 'publishing'
        );
      },
    },
    {
      key: 'instagramShared',
      header: 'Instagram',
      width: '134px',
      render: (_val, post) => {
        if (!post) return null;
        const ig = instagramStatusOf(post, { publishingId: publishingIgId });
        return renderChannelCell(
          post,
          'instagram',
          Boolean(post.instagramShared),
          post.instagramPublishStatus === 'failed',
          ig,
          publishingIgId === post.id || post.instagramPublishStatus === 'publishing'
        );
      },
    },
    {
      key: 'facebookShared',
      header: 'Facebook',
      width: '132px',
      render: (_val, post) => {
        if (!post) return null;
        const fbStatus = post.facebookShared
          ? null
          : post.facebookScheduledAt
            ? {
                status: 'pending',
                label: `Scheduled ${new Date(post.facebookScheduledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`,
              }
            : null;
        return renderChannelCell(
          post,
          'facebook',
          Boolean(post.facebookShared),
          post.facebookPublishStatus === 'failed',
          fbStatus,
          post.facebookPublishStatus === 'publishing'
        );
      },
    },
    {
      key: 'publishToBlog',
      header: 'Coverage',
      width: '84px',
      render: (_val, post) => {
        if (!post) return null;
        const done = (post.linkedInShared ? 1 : 0) + (post.instagramShared ? 1 : 0) + (post.facebookShared ? 1 : 0);
        const color = done === 3 ? '#15803d' : done > 0 ? '#b45309' : '#64748b';
        const bg = done === 3 ? '#dcfce7' : done > 0 ? '#fef3c7' : '#f1f5f9';
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color, background: bg, padding: '2px 8px', borderRadius: 999 }}>
              {done}/3
            </span>
            <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
              {post.publishToBlog ? 'Live' : 'Draft'}
            </span>
          </div>
        );
      },
    },
  ];

  const renderComposer = (post) => (
    <LinkedInComposer
      key={`${post.id}-${channelFilter}`}
      post={post}
      defaultChannel={channelFilter === 'instagram' ? 'instagram' : channelFilter === 'facebook' ? 'facebook' : 'linkedin'}
      draft={drafts[post.id] ?? post.linkedinPost ?? ''}
      instagramDraft={instagramDrafts[post.id] ?? post.instagramCaption ?? ''}
      hooks={ws.hooksByPost?.[post.id] || []}
      hooksLoading={ws.hooksLoadingId === post.id}
      saveState={saveState[post.id]}
      instagramSaveState={instagramSaveState[post.id]}
      generating={generatingIds.has(post.id)}
      generatingInstagram={generatingIgIds.has(post.id)}
      publishing={publishingId === post.id || post.linkedInPublishStatus === 'publishing'}
      publishingInstagram={publishingIgId === post.id || post.instagramPublishStatus === 'publishing'}
      togglingBlog={togglingBlogId === post.id}
      linkedInStatus={linkedInStatus}
      instagramStatus={instagramStatus}
      isNextInQueue={post.id === nextQueuedId}
      nextScheduleLabel={nextScheduleLabel}
      isNextInstagramInQueue={post.id === nextIgQueuedId}
      nextInstagramScheduleLabel={nextIgScheduleLabel}
      onChangeDraft={ws.updateDraft}
      onChangeInstagramDraft={ws.updateInstagramDraft}
      onGenerate={ws.generateCopy}
      onGenerateInstagram={ws.generateInstagramCopy}
      onGenerateHooks={ws.generateHooks}
      onPublish={ws.publish}
      onToggleBlog={ws.toggleBlog}
      onDelete={(p) => ws.deletePost(p, () => setSelectedId(null))}
      onConnect={handleConnectLinkedIn}
      onConnectInstagram={() => setIgSetupOpen(true)}
    />
  );

  // ── Clean Google Cloud UX Header (single primary CTA, zero squished subtitle) ──
  const chipClass = !linkedInStatus.connected ? 'is-off' : linkedInStatus.isExpiringSoon ? 'is-warn' : '';
  const igChipClass = !instagramStatus.connected ? 'is-off' : instagramStatus.isExpiringSoon ? 'is-warn' : '';
  const igHandle = instagramStatus.username || 'mediluxegulf';
  const headerActions = (
    <div className="smx-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
      <button
        type="button"
        className="gcp-btn-secondary"
        onClick={openIgSetup}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
      >
        <Settings2 size={14} />
        Channels
      </button>
      <button
        type="button"
        className="gcp-btn-primary"
        onClick={() => setBlogEditorOpen(true)}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
      >
        <FileText size={14} />
        Draft Article
      </button>
    </div>
  );

  const channelsStrip = (
    <>
    <div
      className="smx-channels-bar"
      aria-label="Social channels and KPIs"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}
    >
      {/* Card 1: Total Articles KPI */}
      <button
        type="button"
        className="smx-channel-card"
        onClick={() => { setChannelFilter('all'); setStatusFilter('all'); }}
        style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
      >
        <div className="smx-channel-head">
          <span className="smx-li-chip" style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
            <FileText size={14} color="#003666" />
            <strong>Articles</strong>
          </span>
          <small>{loading ? '…' : `${kpis.publishedBlog ?? 0} live`}</small>
        </div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
          {loading ? '—' : kpis.total}
        </div>
        <div className="smx-channel-sub">
          {filterCounts.missing_channel ?? 0} missing a channel
        </div>
      </button>

      {/* Card 2: LinkedIn KPI + Auto Switch */}
      <div className="smx-channel-card">
        <div className="smx-channel-head">
          <span className={`smx-li-chip ${chipClass}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
            <span className="dot" />
            <strong>LinkedIn</strong>
          </span>
          <small>{linkedInStatus.connected && linkedInStatus.daysRemaining != null ? `${linkedInStatus.daysRemaining}d left` : linkedInStatus.isExpired ? 'Expired' : 'Offline'}</small>
        </div>
        <button
          type="button"
          onClick={() => { setChannelFilter('linkedin'); setStatusFilter('published'); }}
          style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
        >
          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0a66c2', lineHeight: 1.1 }}>
            {loading ? '—' : (kpis.sharedLinkedIn ?? 0)}
          </span>
          <span className="smx-channel-sub">{kpis.readyInQueue ?? 0} queued</span>
        </button>
        <div className="smx-channel-foot">
          <button
            type="button"
            className="smx-switch"
            role="switch"
            aria-checked={linkedInStatus.autopilot}
            disabled={ws.savingSettings}
            onClick={ws.toggleAutopilot}
          >
            <span className="smx-switch-track" />
            Auto <small>{linkedInStatus.autopilot ? 'Tue/Thu' : 'paused'}</small>
          </button>
          {(!linkedInStatus.connected || linkedInStatus.isExpiringSoon) && (
            <button type="button" className="gcp-btn-secondary" disabled={authLoading} onClick={handleConnectLinkedIn} style={{ minHeight: 30, padding: '0 10px', fontSize: '0.75rem' }}>
              {authLoading ? '…' : linkedInStatus.hasAccessToken ? 'Reconnect' : 'Connect'}
            </button>
          )}
        </div>
      </div>

      {/* Card 3: Instagram KPI + Auto Switch + Settings */}
      <div className="smx-channel-card">
        <div className="smx-channel-head">
          <span className={`smx-li-chip ${igChipClass}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
            <span className="dot" />
            <strong>Instagram @{igHandle}</strong>
          </span>
          <small>{instagramStatus.connected && instagramStatus.daysRemaining != null ? `${instagramStatus.daysRemaining}d left` : instagramStatus.isExpired ? 'Expired' : 'Offline'}</small>
        </div>
        <button
          type="button"
          onClick={() => { setChannelFilter('instagram'); setStatusFilter('published'); }}
          style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
        >
          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#be185d', lineHeight: 1.1 }}>
            {loading ? '—' : (kpis.sharedInstagram ?? 0)}
          </span>
          <span className="smx-channel-sub">{kpis.readyInstagramQueue ?? 0} ready · 4:5</span>
        </button>
        <div className="smx-channel-foot">
          <button
            type="button"
            className="smx-switch"
            role="switch"
            aria-checked={instagramStatus.autopilot}
            disabled={savingIgSettings}
            onClick={ws.toggleInstagramAutopilot}
          >
            <span className="smx-switch-track" />
            Auto <small>{instagramStatus.autopilot ? 'Tue/Thu/Sat' : 'paused'}</small>
          </button>
          <button type="button" className="gcp-btn-secondary" onClick={openIgSetup} style={{ padding: '0 10px', fontSize: '0.74rem' }}>
            {instagramStatus.connected ? 'Settings' : 'Connect'}
          </button>
        </div>
      </div>

      {/* Card 4: Facebook KPI + Accurate Amber/Green Dot + Settings */}
      <div className="smx-channel-card">
        <div className="smx-channel-head">
          <span className={`smx-li-chip ${fbLiveStatus?.hasManagePosts ? 'is-connected' : 'is-warn'}`} style={{ border: 'none', padding: 0, minHeight: 'auto', background: 'transparent' }}>
            <span className="dot" />
            <strong>Facebook · {fbLiveStatus?.pageName || 'Mediluxe'}</strong>
          </span>
          <small>{fbLiveStatus?.hasManagePosts ? (fbLiveStatus?.isPermanentPageToken ? 'Permanent' : 'Ready') : (fbLiveStatus?.hasSeparateToken ? 'Missing scope' : 'Shared')}</small>
        </div>
        <button
          type="button"
          onClick={() => { setChannelFilter('facebook'); setStatusFilter('all'); }}
          style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 8 }}
        >
          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1d4ed8', lineHeight: 1.1 }}>
            {loading ? '—' : (filterCounts.fb_shared ?? 0)}
          </span>
          <span className="smx-channel-sub">Page {fbLiveStatus?.pageId || '110754161447905'}</span>
        </button>
        <div className="smx-channel-foot">
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: fbLiveStatus?.hasManagePosts ? '#15803d' : '#b45309' }}>
            {fbLiveStatus?.hasManagePosts ? 'API ready' : 'Needs pages_manage_posts'}
          </span>
          <button type="button" className="gcp-btn-secondary" onClick={() => setShowFbSettings((v) => !v)} style={{ padding: '0 12px', fontSize: '0.74rem' }}>
            Settings
          </button>
        </div>
      </div>
    </div>
    {showFbSettings && (
      <div style={{ marginTop: '10px' }}>
        <FacebookSettingsPanel
          onClose={() => setShowFbSettings(false)}
          onSaved={(s) => setFbLiveStatus(s)}
        />
      </div>
    )}
    </>
  );

  const scopeLabel =
    channelFilter === 'all' && statusFilter === 'all' && !searchQuery
      ? `Entire Database (${kpis.total ?? 0} items)`
      : `Matching Active Filters (${filteredPosts.length} of ${kpis.total ?? 0})`;

  return (
    <div className="smx-page">
      {!isSubTab ? (
        <PageHeader
          title="Content & Social Media"
          subtitle="Review, polish and publish across LinkedIn, Instagram & Facebook"
          panel="admin"
          actions={headerActions}
        />
      ) : (
        headerActions
      )}

      <GcpSideDrawer
        isOpen={blogEditorOpen}
        onClose={() => setBlogEditorOpen(false)}
        title="Clinical Journal Authoring (Tiptap / MDX)"
        width="760px"
      >
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
            <input
              type="text"
              value={blogDraftTitle}
              onChange={(e) => setBlogDraftTitle(e.target.value)}
              placeholder="Article title (e.g., BPC-157 & Tendon Remodeling)"
              style={{ padding: '8px 12px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.88rem' }}
            />
            <input
              type="text"
              value={blogDraftCategory}
              onChange={(e) => setBlogDraftCategory(e.target.value)}
              placeholder="Category"
              style={{ padding: '8px 12px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.88rem' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input
              type="text"
              value={blogDraftExcerpt}
              onChange={(e) => setBlogDraftExcerpt(e.target.value)}
              placeholder="Clinical summary / OG description (auto-filled if empty)"
              style={{ padding: '8px 12px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.82rem' }}
            />
            <input
              type="url"
              value={blogDraftHeroUrl}
              onChange={(e) => setBlogDraftHeroUrl(e.target.value)}
              placeholder="Editorial cover URL (16:9 JPG — auto-generated on Save if blank)"
              style={{ padding: '8px 12px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.82rem' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={blogDraftImageStyle}
              onChange={(e) => setBlogDraftImageStyle(Number(e.target.value))}
              aria-label="Editorial photo style"
              style={{ padding: '7px 10px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.8rem', background: '#fff' }}
            >
              <option value={0}>Style 0: Laboratory Macro (Leica SL2)</option>
              <option value={1}>Style 1: Medical Suite (Hasselblad)</option>
              <option value={2}>Style 2: Optical Microscopy (Nature/NEJM)</option>
              <option value={3}>Style 3: Cleanroom Workbench</option>
            </select>
            <button
              type="button"
              className="gcp-btn-secondary"
              disabled={generatingHeroImage || !blogDraftTitle.trim()}
              onClick={() => handleGenerateEditorialHero()}
            >
              {generatingHeroImage ? 'Generating 16:9 Photo…' : 'Generate Editorial Photo (16:9)'}
            </button>
          </div>
          {blogDraftHeroUrl.trim() && (
            <div>
              <img
                src={blogDraftHeroUrl.trim()}
                alt="Editorial cover preview"
                style={{
                  width: '100%',
                  maxWidth: 280,
                  aspectRatio: '16 / 9',
                  objectFit: 'cover',
                  borderRadius: 8,
                  border: '1px solid #dadce0',
                  display: 'block',
                }}
              />
            </div>
          )}
          <textarea
            rows={2}
            value={blogDraftTakeaways}
            onChange={(e) => setBlogDraftTakeaways(e.target.value)}
            placeholder="30-second clinical takeaways (one per line)..."
            style={{ padding: '8px 12px', border: '1px solid #dadce0', borderRadius: 6, fontSize: '0.82rem', resize: 'vertical' }}
          />
          <AtlasBlogEditor
            initialContent={blogDraftMdx}
            onChange={(payload) => {
              setBlogDraftPayload(payload);
              if (typeof payload?.html === 'string') setBlogDraftMdx(payload.html);
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTop: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            <button type="button" className="gcp-btn-secondary" onClick={() => setBlogEditorOpen(false)}>
              Cancel
            </button>
            {[
              { publishNow: false, label: 'Save Draft to Queue', cls: 'gcp-btn-secondary' },
              { publishNow: true, label: 'Publish Live to Blog', cls: 'gcp-btn-primary' },
            ].map(({ publishNow, label, cls }) => (
              <button
                key={label}
                type="button"
                className={cls}
                disabled={savingBlogDraft || !blogDraftTitle.trim()}
                onClick={async () => {
                  const title = blogDraftTitle.trim();
                  if (!title) return;
                  setSavingBlogDraft(true);
                  try {
                    const slug = slugifyHeading(title) || `draft-${Date.now()}`;
                    const blocks = Array.isArray(blogDraftPayload?.blocks) ? blogDraftPayload.blocks : [];
                    const bodyMdx = convertBlogBlocksToMdx(blocks);
                    const firstParagraph = blocks.find((b) => b.type === 'paragraph')?.content || '';
                    const excerpt = blogDraftExcerpt.trim() || firstParagraph.slice(0, 220) || title;
                    const takeaways = blogDraftTakeaways
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    let heroImageUrl = blogDraftHeroUrl.trim();
                    if (!heroImageUrl) {
                      const generatedUrl = await handleGenerateEditorialHero({
                        silent: true,
                        titleOverride: title,
                        slugOverride: slug,
                      });
                      if (generatedUrl) {
                        heroImageUrl = generatedUrl;
                      } else {
                        heroImageUrl = 'https://www.atlashealth-services.com/api/og?topic=peptides&lang=en';
                        toast.warning('Editorial photo generator unavailable; saved with fallback OG cover.');
                      }
                    }
                    const readTime = estimateReadingTimeMinutes(bodyMdx || blogDraftPayload?.html || blogDraftMdx || title);
                    const today = new Date().toISOString().slice(0, 10);
                    await saveBlogPost(
                      slug,
                      {
                        id: slug,
                        slug,
                        title,
                        category: blogDraftCategory.trim() || 'Clinical Science',
                        excerpt,
                        seoTitle: `${title} | Atlas Clinical Journal`,
                        seoDescription: excerpt,
                        heroImageUrl,
                        imageUrl: heroImageUrl,
                        body: blocks,
                        bodyMdx,
                        clinicalTakeaways: takeaways,
                        takeaways,
                        readTime,
                        status: publishNow ? 'published' : 'draft',
                        publishToBlog: publishNow,
                        linkedInShared: false,
                        instagramShared: false,
                        publishDate: today,
                        author: 'Atlas Editorial Board',
                      },
                      { merge: true, withUpdatedAt: true }
                    );
                    toast.success(
                      publishNow
                        ? `Published "${title}" live on /blog/${slug}`
                        : `Draft "${title}" saved to Social Media queue`
                    );
                    setBlogDraftTitle('');
                    setBlogDraftExcerpt('');
                    setBlogDraftHeroUrl('');
                    setBlogDraftTakeaways('');
                    setBlogDraftMdx('');
                    setBlogDraftPayload(null);
                    setBlogEditorOpen(false);
                    await ws.loadData({ silent: true });
                    setSelectedId(slug);
                  } catch (err) {
                    toast.error(err?.message || 'Failed to save article');
                  } finally {
                    setSavingBlogDraft(false);
                  }
                }}
              >
                {savingBlogDraft ? 'Saving…' : label}
              </button>
            ))}
          </div>
        </div>
      </GcpSideDrawer>

      <div className="smx-body" style={{ padding: isSubTab ? 0 : '0 24px' }}>
        {channelsStrip}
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

        {igSetupOpen && (
          <form className="smx-ig-panel" onSubmit={handleSubmitIgSetup} aria-label="Connect Instagram account">
            <div className="smx-ig-panel-head">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#202124' }}>
                  Instagram Business Connection (@{igHandle})
                </div>
                <div style={{ fontSize: '0.78rem', color: '#5f6368', marginTop: 2 }}>
                  Requires a Meta Professional / Business Instagram account linked to a Facebook Page with{' '}
                  <code>instagram_basic</code>, <code>instagram_content_publish</code>, and <code>pages_show_list</code>.
                </div>
              </div>
              <button
                type="button"
                className="gcp-btn-secondary"
                onClick={() => setIgSetupOpen(false)}
                aria-label="Close Instagram settings"
                style={{ padding: 6, minHeight: 32 }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="smx-ig-form-grid">
              <label className="smx-ig-field">
                <span>Instagram Business / Creator User ID</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. 17841400000000000"
                  value={igForm.igUserId}
                  onChange={(e) => setIgForm((p) => ({ ...p, igUserId: e.target.value }))}
                />
              </label>
              <label className="smx-ig-field">
                <span>Meta Long-Lived Access Token</span>
                <input
                  type="password"
                  required={!instagramStatus.connected}
                  placeholder="EAAG..."
                  value={igForm.accessToken}
                  onChange={(e) => setIgForm((p) => ({ ...p, accessToken: e.target.value }))}
                />
              </label>
              <label className="smx-ig-field">
                <span>Instagram Handle</span>
                <input
                  type="text"
                  placeholder="mediluxegulf"
                  value={igForm.username}
                  onChange={(e) => setIgForm((p) => ({ ...p, username: e.target.value }))}
                />
              </label>
            </div>

            <div>
              <button
                type="button"
                className="smx-checks-toggle"
                style={{ width: 'auto', padding: '4px 0', color: '#5f6368' }}
                onClick={() => setIgAdvancedOpen((v) => !v)}
              >
                <ChevronDown size={14} style={{ transform: igAdvancedOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
                <span>Auto-refresh credentials (optional, for monthly Meta token renewal cron)</span>
              </button>
              {igAdvancedOpen && (
                <div className="smx-ig-form-grid" style={{ marginTop: 8 }}>
                  <label className="smx-ig-field">
                    <span>Meta App ID</span>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={igForm.appId}
                      onChange={(e) => setIgForm((p) => ({ ...p, appId: e.target.value }))}
                    />
                  </label>
                  <label className="smx-ig-field">
                    <span>Meta App Secret</span>
                    <input
                      type="password"
                      placeholder="Optional"
                      value={igForm.appSecret}
                      onChange={(e) => setIgForm((p) => ({ ...p, appSecret: e.target.value }))}
                    />
                  </label>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                {(instagramStatus.connected || instagramStatus.hasAccessToken) && (
                  <button
                    type="button"
                    className="gcp-btn-secondary smx-danger"
                    disabled={savingIgSettings}
                    onClick={ws.disconnectInstagram}
                  >
                    Disconnect
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="gcp-btn-secondary" onClick={() => setIgSetupOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="gcp-btn-primary" disabled={savingIgSettings}>
                  {savingIgSettings ? 'Verifying…' : `Verify & Connect @${igHandle}`}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* KPIs merged directly into the unified 4-card row above (zero duplicate vertical height) */}

        {/* Symmetrical 3×2 Upcoming Schedule (Google Cloud UX — zero orphan cards, thumbnails, quick channel filter) */}
        {(() => {
          const allUpcoming = [];
          for (const p of posts) {
            if (!p.linkedInShared && p.linkedInScheduledAt) {
              allUpcoming.push({
                id: `li-${p.id}`,
                postId: p.id,
                channel: 'LI',
                color: '#0a66c2',
                bg: '#eff6ff',
                when: p.linkedInScheduledAt,
                timeLabel: '09:00 CET',
                title: p.title,
                thumb: resolvePreviewImage(p),
              });
            }
            if (!p.instagramShared && p.instagramScheduledAt) {
              allUpcoming.push({
                id: `ig-${p.id}`,
                postId: p.id,
                channel: 'IG',
                color: '#be185d',
                bg: '#fdf2f8',
                when: p.instagramScheduledAt,
                timeLabel: '09:15 CET',
                title: p.title,
                thumb: p.instagramImageUrl || resolvePreviewImage(p),
              });
            }
            if (!p.facebookShared && p.facebookScheduledAt) {
              allUpcoming.push({
                id: `fb-${p.id}`,
                postId: p.id,
                channel: 'FB',
                color: '#1d4ed8',
                bg: '#eff6ff',
                when: p.facebookScheduledAt,
                timeLabel: '09:30 CET',
                title: p.title,
                thumb: p.facebookImageUrl || resolvePreviewImage(p),
              });
            }
          }
          const filteredUpcoming = scheduleChannel === 'all'
            ? allUpcoming
            : allUpcoming.filter((u) => u.channel === scheduleChannel);
          filteredUpcoming.sort((a, b) => new Date(a.when).getTime() - new Date(b.when).getTime());
          const top6 = filteredUpcoming.slice(0, 6);
          if (!allUpcoming.length) return null;
          return (
            <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.78rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {scheduleCollapsed ? 'Next' : `Upcoming Schedule (${top6.length})`}
                  </strong>
                  {scheduleCollapsed && top6.slice(0, 2).map((s) => (
                    <span key={s.id} style={{ fontSize: '0.73rem', color: '#334155', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: '0.62rem', fontWeight: 800, color: s.color, background: s.bg, padding: '1px 5px', borderRadius: 4 }}>{s.channel}</span>
                      <span>{new Date(s.when).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} · {s.timeLabel.replace(' CET', '')}</span>
                    </span>
                  ))}
                  <div className="smx-segmented" role="radiogroup" aria-label="Schedule channel filter">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'LI', label: 'LI' },
                      { id: 'IG', label: 'IG' },
                      { id: 'FB', label: 'FB' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={scheduleChannel === opt.id}
                        className={scheduleChannel === opt.id ? 'is-active' : ''}
                        onClick={() => setScheduleChannel(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.71rem', color: '#64748b' }}>LI Tue/Thu · IG Tue/Thu/Sat · FB Mon/Wed/Fri</span>
                  <button
                    type="button"
                    onClick={() => setScheduleCollapsed((v) => !v)}
                    style={{ border: '1px solid #dadce0', background: '#f8fafc', color: '#334155', borderRadius: 6, padding: '3px 9px', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    {scheduleCollapsed ? `Show (${top6.length})` : 'Hide'}
                  </button>
                </div>
              </div>
              {!scheduleCollapsed && (
                <div className="smx-schedule-grid">
                  {top6.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      className="smx-schedule-card"
                      onClick={() => {
                        setChannelFilter('all');
                        setStatusFilter('all');
                        setSearchQuery(slot.title.slice(0, 28));
                      }}
                    >
                      {slot.thumb ? (
                        <img
                          src={slot.thumb}
                          alt=""
                          loading="lazy"
                          style={{ width: 52, height: 34, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid #e2e8f0' }}
                        />
                      ) : (
                        <div style={{ width: 52, height: 34, borderRadius: 6, flexShrink: 0, background: '#f1f5f9', border: '1px dashed #cbd5e1' }} />
                      )}
                      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: slot.color, background: slot.bg, padding: '1px 6px', borderRadius: 999 }}>
                            {slot.channel}
                          </span>
                          <span style={{ fontSize: '0.69rem', fontWeight: 600, color: '#475569' }}>
                            {new Date(slot.when).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} · {slot.timeLabel}
                          </span>
                        </div>
                        <span className="smx-schedule-title">{slot.title}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: '1 1 320px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>
                <span>Channel</span>
                <select
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  style={{ minHeight: 36, padding: '0 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  <option value="all">All channels</option>
                  <option value="linkedin">LinkedIn (B2B)</option>
                  <option value="instagram">Instagram (@{igHandle})</option>
                  <option value="facebook">Facebook (Mediluxe)</option>
                </select>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>
                <span>Status</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ minHeight: 36, padding: '0 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  <option value="all">All statuses</option>
                  <option value="missing">Missing channel (1–2/3 · {filterCounts.missing_channel})</option>
                  <option value="queued">Not published yet</option>
                  <option value="published">Published</option>
                  <option value="failed">Needs attention ({filterCounts.failed})</option>
                  <option value="drafts">Blog drafts ({filterCounts.blog_hidden})</option>
                </select>
              </label>

              {(channelFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
                <button
                  type="button"
                  className="gcp-btn-secondary"
                  onClick={() => { setChannelFilter('all'); setStatusFilter('all'); setSearchQuery(''); }}
                  style={{ minHeight: 36, padding: '0 10px', fontSize: '0.76rem' }}
                >
                  Reset
                </button>
              )}
            </div>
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
                channelFilter !== 'all' || statusFilter !== 'all' || searchQuery
                  ? { label: 'Reset filters', onClick: () => { setChannelFilter('all'); setStatusFilter('all'); setSearchQuery(''); } }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="smx-list" style={{ width: '100%' }}>
            <DataTable
              columns={columns}
              data={filteredPosts}
              isLoading={loading}
              initialRowsPerPage={25}
              onRowClick={(row, toggleExpand) => {
                selectPost(row);
                toggleExpand?.();
              }}
              expandableRender={(row) => renderComposer(row)}
              emptyMessage="No blog articles found."
            />
          </div>
        )}
      </div>
    </div>
  );
}
