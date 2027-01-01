/**
 * messagingWidgetRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing MessagingWidget.jsx.
 */
import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase';

export async function listAllUsersForMessaging() {
  const snap = await getDocs(query(collection(db, 'users')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeConversations({ isAdminView, effectiveId, onNext, onError }) {
  const q = isAdminView
    ? query(collection(db, 'conversations'), orderBy('lastMessageAt', 'desc'))
    : query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', effectiveId),
        orderBy('lastMessageAt', 'desc')
      );
  return onSnapshot(q, onNext, onError);
}

export function createConversationDoc(payload) {
  return addDoc(collection(db, 'conversations'), {
    ...payload,
    createdAt: serverTimestamp(),
    lastMessage: payload.lastMessage || 'Conversation started',
    lastMessageAt: serverTimestamp(),
    status: payload.status || 'open',
    unreadCount: payload.unreadCount || {},
  });
}
