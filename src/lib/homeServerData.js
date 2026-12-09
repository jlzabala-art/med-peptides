import { adminDb } from './firebaseAdmin';
import { serializeFirestoreData } from './serializeFirestore';

/**
 * Fetches lightweight blog summaries (metadata only, NO heavy body[] or full translations)
 * for Home ISR rendering so LatestArticles paints immediately with zero client Firestore reads.
 */
export async function getHomeBlogSummariesServer(maxItems = 24) {
  try {
    const snap = await adminDb
      .collection('blogPosts')
      .select(
        'slug',
        'title',
        'excerpt',
        'category',
        'publishDate',
        'readTime',
        'heroImageUrl',
        'imageUrl',
        'imageTitle',
        'imageAlt',
        'tags',
        'status',
        'translations.es.title',
        'translations.es.excerpt',
        'translations.es.category'
      )
      .orderBy('publishDate', 'desc')
      .limit(maxItems)
      .get();

    const list = snap.docs
      .map((d) => ({ slug: d.id, ...serializeFirestoreData(d.data()) }))
      .filter((p) => p.status !== 'draft');
    return list;
  } catch (err) {
    console.warn('[getHomeBlogSummariesServer] Fallback empty list:', err?.message);
    return [];
  }
}

/**
 * Fetches config/homeLayout on the server during ISR so HomeView renders full layout
 * on First Contentful Paint without blocking behind HomeLayoutSkeleton.
 */
export async function getHomeLayoutServer() {
  try {
    const snap = await adminDb.collection('config').doc('homeLayout').get();
    if (!snap.exists) return null;
    return serializeFirestoreData(snap.data());
  } catch (err) {
    console.warn('[getHomeLayoutServer] Fallback default layout:', err?.message);
    return null;
  }
}
