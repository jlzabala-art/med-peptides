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

export async function listPublishedBlogIndexServer({ maxLimit = 150, db = adminDb } = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 150, 1), 200);
  const snap = await db
    .collection('blogPosts')
    .select(
      'title',
      'slug',
      'excerpt',
      'summary',
      'category',
      'readTime',
      'publishDate',
      'createdAt',
      'heroImageUrl',
      'imageUrl',
      'imageAlt',
      'tags',
      'status',
      'author',
      'translations'
    )
    .limit(safeLimit)
    .get();

  return snap.docs
    .map((doc) => {
      const d = doc.data() || {};
      return {
        id: doc.id,
        slug: d.slug || doc.id,
        title: d.title || '',
        excerpt: d.excerpt || d.summary || '',
        category: d.category || 'Longevity & Anti-Aging',
        readTime: Number(d.readTime) || 6,
        publishDate: d.publishDate || (typeof d.createdAt === 'string' ? d.createdAt : ''),
        heroImageUrl: d.heroImageUrl || d.imageUrl || '',
        imageUrl: d.imageUrl || d.heroImageUrl || '',
        imageAlt: d.imageAlt || d.title || '',
        tags: Array.isArray(d.tags) ? d.tags : [],
        status: d.status || 'published',
        author: d.author || 'Atlas',
        translations: d.translations?.es
          ? {
              es: {
                title: d.translations.es.title || '',
                excerpt: d.translations.es.excerpt || '',
              },
            }
          : undefined,
      };
    })
    .filter((p) => p.status !== 'draft')
    .sort((a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0));
}
