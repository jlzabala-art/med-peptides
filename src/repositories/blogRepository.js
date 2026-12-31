/**
 * repositories/blogRepository.js
 *
 * Data-access layer for the Firestore `blogPosts` collection.
 * 4-layer cache (Golden Rule #2): RAM → localStorage (30 min) → Firestore.
 */

import { collection, doc, getDocs, query, limit, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const COLLECTION = 'blogPosts';
const CACHE_KEY = 'atlas_blog_posts_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

let memCache = null; // { posts, ts }
let inflight = null;

function readStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.posts) && Date.now() - (parsed.ts || 0) < CACHE_TTL_MS) {
      return parsed;
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

function writeStorage(entry) {
  if (typeof window === 'undefined') return;
  try {
    // Keep localStorage payload light (skip full HTML/body blocks so quota stays clean).
    const slim = entry.posts.map(({ body, content, aiContent, ...meta }) => meta);
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: entry.ts, posts: slim }));
  } catch {
    // Ignore storage quota errors
  }
}

export function invalidateBlogCache() {
  memCache = null;
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  }
}

/**
 * Obtiene los artículos del blog acotados con límite seguro (Golden Rule #1).
 * @param {number} [limitCount=50]
 * @param {{ forceRefresh?: boolean, slimOnly?: boolean }} [options]
 * @returns {Promise<object[]>}
 */
export async function getAllBlogPosts(limitCount = 50, { forceRefresh = false, slimOnly = false } = {}) {
  if (!forceRefresh && memCache && Date.now() - memCache.ts < CACHE_TTL_MS) {
    return memCache.posts;
  }

  // Sidebars only need metadata (title, slug, category, tags, publishDate) and can use localStorage directly.
  if (!forceRefresh && slimOnly) {
    const stored = readStorage();
    if (stored) return stored.posts;
  }

  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const q = query(collection(db, COLLECTION), limit(limitCount));
      const snapshot = await getDocs(q);
      const fetchedPosts = [];
      snapshot.forEach((doc) => {
        fetchedPosts.push({ slug: doc.id, ...doc.data() });
      });
      memCache = { ts: Date.now(), posts: fetchedPosts };
      writeStorage(memCache);
      return fetchedPosts;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export async function saveBlogPost(slug, data, { merge = true } = {}) {
  if (!slug || typeof slug !== 'string') {
    throw new Error('saveBlogPost requires a valid slug');
  }
  await setDoc(doc(db, COLLECTION, slug), data, { merge });
  invalidateBlogCache();
  return slug;
}

const blogRepository = {
  getAllBlogPosts,
  saveBlogPost,
  invalidateBlogCache,
};

export default blogRepository;
