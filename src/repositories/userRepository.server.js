/**
 * src/repositories/userRepository.server.js
 * Server-only data-access layer for `users` and `settings/permissions` (uses `adminDb`).
 * Never re-export from src/repositories/index.js.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export async function getUserByUidServer(uid, { db = adminDb } = {}) {
  if (!db || !uid) return null;
  const snap = await db.collection('users').doc(String(uid)).get();
  return snap.exists ? { id: snap.id, ...(snap.data() || {}) } : null;
}

export async function getUserByEmailServer(email, { db = adminDb } = {}) {
  if (!db || !email) return null;
  const cleanEmail = String(email).trim().toLowerCase();
  const snap = await db.collection('users').where('email', '==', cleanEmail).limit(1).get();
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...(snap.docs[0].data() || {}) };
}

export async function upsertUserProfileServer(uid, profile = {}, { db = adminDb } = {}) {
  if (!db || !uid) return;
  await db
    .collection('users')
    .doc(String(uid))
    .set({ ...profile, updatedAt: new Date().toISOString() }, { merge: true });
}

export async function getRolePermissionsServer({ db = adminDb } = {}) {
  if (!db) return null;
  const snap = await db.collection('settings').doc('permissions').get();
  return snap.exists ? snap.data() : null;
}
