/**
 * src/repositories/socialMediaRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical client repository for Admin Social Media operations
 * (LinkedIn, Instagram @mediluxegulf, Facebook · Mediluxe).
 * Eliminates duplicated `getIdToken()` + `fetch('/api/admin/social-media/*')` calls in UI.
 */
import { auth } from '@/firebase';

async function getAuthHeaders(withJson = false) {
  const token = await auth?.currentUser?.getIdToken?.();
  return {
    ...(withJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function requestJson(url, options = {}) {
  const res = await fetch(url, { cache: 'no-store', ...options });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok && json?.ok !== false, status: res.status, data: json };
}

export const socialMediaRepository = {
  async getFacebookStatus() {
    const headers = await getAuthHeaders(false);
    return requestJson('/api/admin/social-media/facebook-settings', { headers });
  },

  async saveFacebookSettings({ pageId, pageName, accessToken }) {
    const headers = await getAuthHeaders(true);
    return requestJson('/api/admin/social-media/facebook-settings', {
      method: 'POST',
      headers,
      body: JSON.stringify({ pageId, pageName, accessToken }),
    });
  },

  async refreshMetaToken() {
    const headers = await getAuthHeaders(true);
    return requestJson('/api/admin/social-media/meta-token-refresh', {
      method: 'POST',
      headers,
    });
  },

  async publishToChannel(postId, channel) {
    const headers = await getAuthHeaders(true);
    return requestJson('/api/admin/social-media/publish', {
      method: 'POST',
      headers,
      body: JSON.stringify({ postId, channel }),
    });
  },
};

export function resolvePublishedChannelUrl(post, channel) {
  if (!post) return null;
  if (channel === 'facebook' && post.facebookPostId) {
    const raw = String(post.facebookPostId);
    if (raw.includes('_')) {
      const [pageId, pid] = raw.split('_');
      return `https://www.facebook.com/${pageId}/posts/${pid}`;
    }
    return `https://www.facebook.com/${post.facebookPageId || '110754161447905'}/posts/${raw}`;
  }
  if (channel === 'instagram') {
    return post.instagramPermalink || 'https://www.instagram.com/mediluxegulf/';
  }
  if (channel === 'linkedin' && post.linkedInPostUrn) {
    return `https://www.linkedin.com/feed/update/${encodeURIComponent(post.linkedInPostUrn)}`;
  }
  return null;
}
