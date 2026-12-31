/** Pure helpers shared by the Social Media composer, preview and queue. */

export const PUBLIC_BASE_URL = 'https://www.atlashealth-services.com';

/** Mirrors the server publisher: CTA link is inserted right above the trailing hashtag line. */
export function composeFinalCommentary(text, url) {
  const clean = String(text || '').trim();
  const cta = `🔗 Full clinical brief: ${url}`;
  if (!clean) return '';
  if (clean.includes(url)) return clean;
  const lines = clean.split('\n');
  const lastIdx = lines.reduce((acc, line, idx) => (line.trim() ? idx : acc), -1);
  if (lastIdx >= 0 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lastIdx].trim())) {
    return `${lines.slice(0, lastIdx).join('\n').trimEnd()}\n\n${cta}\n\n${lines[lastIdx].trim()}`;
  }
  return `${clean}\n\n${cta}`;
}

export function resolvePreviewImage(post) {
  const raw = post?.heroImageUrl || '';
  if (!raw) return null;
  if (raw.startsWith('http')) return raw;
  return `${PUBLIC_BASE_URL}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

export function linkedInStatusOf(post, { publishingId } = {}) {
  if (publishingId === post.id || post.linkedInPublishStatus === 'publishing') return { status: 'processing', label: 'Publishing' };
  if (post.linkedInShared) return { status: 'active', label: 'Shared' };
  if (post.linkedInPublishStatus === 'failed') return { status: 'failed', label: 'Failed' };
  if (post.linkedInScheduledAt) {
    const d = new Date(post.linkedInScheduledAt);
    const label = Number.isNaN(d.getTime())
      ? 'Scheduled'
      : `Scheduled ${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`;
    return { status: 'pending', label };
  }
  return { status: 'pending', label: 'Queued' };
}

export function instagramStatusOf(post, { publishingId } = {}) {
  if (publishingId === post.id || post.instagramPublishStatus === 'publishing') return { status: 'processing', label: 'Publishing' };
  if (post.instagramShared) return { status: 'active', label: 'Shared' };
  if (post.instagramPublishStatus === 'failed') return { status: 'failed', label: 'Failed' };
  if (!resolvePreviewImage(post)) return { status: 'inactive', label: 'No cover' };
  if (post.instagramScheduledAt) {
    const d = new Date(post.instagramScheduledAt);
    const label = Number.isNaN(d.getTime())
      ? 'Scheduled'
      : `Scheduled ${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`;
    return { status: 'pending', label };
  }
  return { status: 'pending', label: 'Queued' };
}
