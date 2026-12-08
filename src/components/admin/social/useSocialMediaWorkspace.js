"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchJson } from '@/lib/http/fetchJson';
import notifier from '../../../services/NotificationService';

const API = '/api/admin/social-media';
const AUTOSAVE_DELAY_MS = 1200;
const IDLE_REFRESH_MS = 60_000;
const PUBLISHING_POLL_MS = 4_000;
const AUTO_PREPARE_LIMIT = 3; // max queued posts auto-drafted in the background per session

const DEFAULT_STATUS = {
  connected: false,
  hasAccessToken: false,
  isExpired: false,
  isExpiringSoon: false,
  daysRemaining: null,
  expiresAt: null,
  memberName: null,
  autopilot: true,
  postLang: 'en',
};

/**
 * useSocialMediaWorkspace — data + mutations for Admin → Social Media
 * ─────────────────────────────────────────────────────────────────────────────
 * - No manual "Refresh": silent refetch on window focus, every 60 s while the
 *   tab is visible, and every 4 s while a LinkedIn publish is in flight.
 * - No "Save Copy" button: edits autosave (debounced) to Firestore.
 * - Copy is always ready: queued articles without copy are auto-drafted.
 */
export function useSocialMediaWorkspace() {
  const [posts, setPosts] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, publishedBlog: 0, sharedLinkedIn: 0, readyInQueue: 0, copyReady: 0, failed: 0 });
  const [linkedInStatus, setLinkedInStatus] = useState(DEFAULT_STATUS);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [drafts, setDrafts] = useState({}); // postId → text
  const [hooksByPost, setHooksByPost] = useState({}); // postId → [{ style, hook }]
  const [hooksLoadingId, setHooksLoadingId] = useState(null);
  const [saveState, setSaveState] = useState({}); // postId → { status: 'saving'|'saved'|'error', at }
  const [generatingIds, setGeneratingIds] = useState(() => new Set());
  const [publishingId, setPublishingId] = useState(null);
  const [togglingBlogId, setTogglingBlogId] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const saveTimers = useRef({});
  const dirtyIds = useRef(new Set());
  const autoPrepared = useRef(new Set());
  const generatingRef = useRef(new Set());

  // ── Load ────────────────────────────────────────────────────────────────────
  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await fetchJson(API, { cache: 'no-store' });
      setLinkedInStatus(data.linkedinStatus || DEFAULT_STATUS);
      setKpis(data.kpis || {});
      setPosts(data.posts || []);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const p of data.posts || []) {
          // Never clobber text the admin is currently editing.
          if (!dirtyIds.current.has(p.id)) next[p.id] = p.linkedinPost || '';
        }
        return next;
      });
      setLastSyncedAt(new Date());
    } catch (err) {
      if (!silent) notifier.error(err.message || 'Could not load blog & LinkedIn data');
      console.error('[SocialMedia] loadData', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Live sync (replaces the Refresh button) ─────────────────────────────────
  const anyPublishing = useMemo(
    () => Boolean(publishingId) || posts.some((p) => p.linkedInPublishStatus === 'publishing'),
    [posts, publishingId]
  );

  useEffect(() => {
    const onFocus = () => loadData({ silent: true });
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadData({ silent: true });
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadData({ silent: true });
    }, anyPublishing ? PUBLISHING_POLL_MS : IDLE_REFRESH_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, [loadData, anyPublishing]);

  // ── Autosave (replaces the Save Copy button) ────────────────────────────────
  const persistCopy = useCallback(async (postId, text) => {
    setSaveState((s) => ({ ...s, [postId]: { status: 'saving', at: new Date() } }));
    try {
      await fetchJson(API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updatePost', postId, linkedinPost: text }),
      });
      dirtyIds.current.delete(postId);
      setSaveState((s) => ({ ...s, [postId]: { status: 'saved', at: new Date() } }));
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, linkedinPost: text.trim() } : p)));
    } catch (err) {
      setSaveState((s) => ({ ...s, [postId]: { status: 'error', at: new Date(), message: err.message } }));
    }
  }, []);

  const updateDraft = useCallback(
    (postId, text) => {
      dirtyIds.current.add(postId);
      setDrafts((d) => ({ ...d, [postId]: text }));
      setSaveState((s) => ({ ...s, [postId]: { status: 'pending', at: new Date() } }));
      clearTimeout(saveTimers.current[postId]);
      saveTimers.current[postId] = setTimeout(() => persistCopy(postId, text), AUTOSAVE_DELAY_MS);
    },
    [persistCopy]
  );

  const flushDraft = useCallback(
    async (postId) => {
      if (!dirtyIds.current.has(postId)) return;
      clearTimeout(saveTimers.current[postId]);
      await persistCopy(postId, drafts[postId] ?? '');
    },
    [drafts, persistCopy]
  );

  useEffect(() => () => Object.values(saveTimers.current).forEach(clearTimeout), []);

  // ── AI generation ───────────────────────────────────────────────────────────
  const generateCopy = useCallback(async (post, { tone, auto = false } = {}) => {
    if (!post?.id || generatingRef.current.has(post.id)) return;
    generatingRef.current.add(post.id);
    setGeneratingIds(new Set(generatingRef.current));
    try {
      const data = await fetchJson(`${API}/generate-copy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id, tone, onlyIfEmpty: auto }),
      });
      if (!dirtyIds.current.has(post.id) || !auto) {
        dirtyIds.current.delete(post.id);
        clearTimeout(saveTimers.current[post.id]);
        setDrafts((d) => ({ ...d, [post.id]: data.linkedinPost }));
      }
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, linkedinPost: data.linkedinPost, linkedinTone: data.tone || p.linkedinTone } : p))
      );
      setSaveState((s) => ({ ...s, [post.id]: { status: 'saved', at: new Date() } }));
      if (!auto) notifier.success(`New ${data.tone || ''} LinkedIn draft ready for "${post.title}"`.replace('  ', ' '));
    } catch (err) {
      if (!auto) notifier.error(err.message || 'Could not generate AI copy');
      console.warn('[SocialMedia] generateCopy', err);
    } finally {
      generatingRef.current.delete(post.id);
      setGeneratingIds(new Set(generatingRef.current));
    }
  }, []);

  /** Ensure a post has ready-to-publish copy (idempotent, background). */
  const ensureCopy = useCallback(
    (post) => {
      if (!post || post.linkedInShared) return;
      if (String(post.linkedinPost || '').trim() || String(drafts[post.id] || '').trim()) return;
      if (autoPrepared.current.has(post.id)) return;
      autoPrepared.current.add(post.id);
      generateCopy(post, { auto: true });
    },
    [drafts, generateCopy]
  );

  // Background: pre-draft the head of the queue so there is always something to publish.
  useEffect(() => {
    if (loading) return;
    const missing = posts.filter((p) => !p.linkedInShared && !String(p.linkedinPost || '').trim()).slice(0, AUTO_PREPARE_LIMIT);
    (async () => {
      for (const p of missing) {
        if (autoPrepared.current.has(p.id)) continue;
        autoPrepared.current.add(p.id);
        // Sequential to respect Gemini quotas.
        await generateCopy(p, { auto: true });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // ── Publish ─────────────────────────────────────────────────────────────────
  const publish = useCallback(
    async (post, { linkInFirstComment = false } = {}) => {
      if (!linkedInStatus.connected) {
        notifier.error('LinkedIn is disconnected or the token expired. Click "Reconnect LinkedIn" first.');
        return false;
      }
      clearTimeout(saveTimers.current[post.id]);
      setPublishingId(post.id);
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, linkedInPublishStatus: 'publishing', linkedInError: null } : p)));
      try {
        const data = await fetchJson(`${API}/publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            postId: post.id,
            linkedinPost: drafts[post.id] ?? post.linkedinPost ?? '',
            linkInFirstComment: Boolean(linkInFirstComment),
          }),
        });
        dirtyIds.current.delete(post.id);
        notifier.success(
          `"${post.title}" published on LinkedIn${data.linkedInCommentId ? ' + link in 1st comment' : data.mediaMode === 'IMAGE' ? ' with native image' : ''}`
        );
        return true;
      } catch (err) {
        if (err.code === 'TIMEOUT') {
          notifier.info('LinkedIn is taking longer than usual. The status will update automatically in a few seconds.');
        } else {
          notifier.error(err.message || 'LinkedIn publish failed');
        }
        return false;
      } finally {
        setPublishingId(null);
        loadData({ silent: true });
      }
    },
    [drafts, linkedInStatus.connected, loadData]
  );

  // ── Blog visibility / delete / settings ─────────────────────────────────────
  const toggleBlog = useCallback(
    async (post) => {
      const next = !post.publishToBlog;
      setTogglingBlogId(post.id);
      try {
        await fetchJson(API, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'updatePost', postId: post.id, publishToBlog: next }),
        });
        notifier.success(next ? `"${post.title}" is now public on the Blog` : `"${post.title}" hidden from the Blog (draft)`);
        await loadData({ silent: true });
      } catch (err) {
        notifier.error(err.message);
      } finally {
        setTogglingBlogId(null);
      }
    },
    [loadData]
  );

  const deletePost = useCallback(
    (post, onDeleted) => {
      notifier.confirmCritical(`Delete article "${post.title}" permanently from Firestore?`, async () => {
        try {
          await fetchJson(`${API}?postId=${encodeURIComponent(post.id)}`, { method: 'DELETE' });
          notifier.success(`Article "${post.title}" deleted`);
          onDeleted?.();
          await loadData({ silent: true });
        } catch (err) {
          notifier.error(err.message || 'Error deleting article');
        }
      });
    },
    [loadData]
  );

  const toggleAutopilot = useCallback(async () => {
    const nextVal = !linkedInStatus.autopilot;
    setSavingSettings(true);
    try {
      const data = await fetchJson(API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateSettings', autopilot: nextVal, postLang: 'en' }),
      });
      setLinkedInStatus(data.linkedinStatus);
      notifier.success(nextVal ? 'Autopilot ON — next queued article posts Tue/Thu 09:00 CET' : 'Autopilot paused — manual publishing only');
    } catch (err) {
      notifier.error(err.message || 'Could not update autopilot');
    } finally {
      setSavingSettings(false);
    }
  }, [linkedInStatus.autopilot]);

  const generateHooks = useCallback(async (post) => {
    if (!post?.id) return;
    setHooksLoadingId(post.id);
    try {
      const data = await fetchJson(`${API}/generate-hooks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      });
      setHooksByPost((prev) => ({ ...prev, [post.id]: data.hooks || [] }));
    } catch (err) {
      notifier.error(err.message || 'Could not generate hooks');
    } finally {
      setHooksLoadingId(null);
    }
  }, []);

  return {
    posts,
    kpis,
    linkedInStatus,
    loading,
    lastSyncedAt,
    drafts,
    hooksByPost,
    hooksLoadingId,
    saveState,
    generatingIds,
    publishingId,
    togglingBlogId,
    savingSettings,
    loadData,
    updateDraft,
    flushDraft,
    generateCopy,
    generateHooks,
    ensureCopy,
    publish,
    toggleBlog,
    deletePost,
    toggleAutopilot,
  };
}

export default useSocialMediaWorkspace;
