/**
 * Blog → detail page referral helpers (shared by server & client code).
 * Detail pages reached with `?from=blog` must never display prices.
 */
export const BLOG_REFERRAL_PARAM = 'from';
export const BLOG_REFERRAL_VALUE = 'blog';

export function isBlogReferral(searchParams) {
  const v = searchParams?.[BLOG_REFERRAL_PARAM];
  return (Array.isArray(v) ? v[0] : v) === BLOG_REFERRAL_VALUE;
}

/** Appends `?from=blog` to an internal URL (keeps existing query/hash). */
export function withBlogReferral(href = '') {
  if (!href || !href.startsWith('/')) return href;
  const [pathAndQuery, hash] = href.split('#');
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  return `${pathAndQuery}${sep}${BLOG_REFERRAL_PARAM}=${BLOG_REFERRAL_VALUE}${hash ? `#${hash}` : ''}`;
}
