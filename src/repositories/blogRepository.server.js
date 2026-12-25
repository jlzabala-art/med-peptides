/**
 * src/repositories/blogRepository.server.js
 * Server-only data-access layer for `blogPosts` / `blog_posts` (uses `adminDb`).
 * Never re-export from src/repositories/index.js.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export async function getBlogPostByIdOrSlugServer(idOrSlug, { db = adminDb } = {}) {
  if (!db || !idOrSlug) return null;
  const key = String(idOrSlug).trim();
  const primary = await db.collection('blogPosts').doc(key).get();
  if (primary.exists) return { id: primary.id, col: 'blogPosts', ...(primary.data() || {}) };

  const bySlug = await db.collection('blogPosts').where('slug', '==', key).limit(1).get();
  if (!bySlug.empty) return { id: bySlug.docs[0].id, col: 'blogPosts', ...(bySlug.docs[0].data() || {}) };

  const alt = await db.collection('blog_posts').doc(key).get();
  if (alt.exists) return { id: alt.id, col: 'blog_posts', ...(alt.data() || {}) };
  return null;
}

export async function listRecentBlogPostsServer({ maxLimit = 30, db = adminDb } = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 30, 1), 100);
  const snap = await db.collection('blogPosts').orderBy('publishedAt', 'desc').limit(safeLimit).get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
}

export async function listUnsharedLinkedInPostsServer({ maxLimit = 40, db = adminDb } = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 40, 1), 100);
  const snap = await db.collection('blogPosts').limit(safeLimit).get();
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() || {}) }))
    .filter((p) => p.linkedInShared !== true && String(p.heroImageUrl || p.imageUrl || '').includes('blog-assets/atlas-v2/'))
    .sort((a, b) => String(b.publishedAt || b.createdAt || '').localeCompare(String(a.publishedAt || a.createdAt || '')));
}

export async function updateBlogSocialStateServer(postId, updates = {}, { collectionName = 'blogPosts', db = adminDb } = {}) {
  if (!db || !postId) return;
  await db
    .collection(collectionName)
    .doc(String(postId))
    .set({ ...updates, updatedAt: new Date() }, { merge: true });
}
