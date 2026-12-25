/**
 * src/repositories/orderRepository.server.js
 * Server-only data-access layer for `orders` and `purchaseOrders` (uses `adminDb`).
 * Never re-export from src/repositories/index.js.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export async function getOrderByIdServer(orderId, { db = adminDb } = {}) {
  if (!db || !orderId) return null;
  const snap = await db.collection('orders').doc(String(orderId)).get();
  return snap.exists ? { id: snap.id, ...(snap.data() || {}) } : null;
}

export async function listRecentOrdersServer({ maxLimit = 50, status = null, db = adminDb } = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
  let ref = db.collection('orders');
  if (status) ref = ref.where('status', '==', String(status));
  const snap = await ref.limit(safeLimit).get();
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() || {}) }))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function getPurchaseOrderByIdServer(poId, { db = adminDb } = {}) {
  if (!db || !poId) return null;
  const snap = await db.collection('purchaseOrders').doc(String(poId)).get();
  return snap.exists ? { id: snap.id, ...(snap.data() || {}) } : null;
}

export async function updateOrderStatusServer(orderId, status, extra = {}, { db = adminDb } = {}) {
  if (!db || !orderId || !status) return;
  await db
    .collection('orders')
    .doc(String(orderId))
    .set({ ...extra, status: String(status), updatedAt: new Date().toISOString() }, { merge: true });
}
