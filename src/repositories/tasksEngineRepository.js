/**
 * tasksEngineRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing TasksEngine.jsx.
 */
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase';

export function subscribeTasks({ entityId = null, onNext, onError }) {
  const tasksRef = collection(db, 'tasks');
  const q = entityId
    ? query(tasksRef, where('relatedEntityId', '==', entityId), orderBy('createdAt', 'desc'))
    : query(tasksRef, orderBy('createdAt', 'desc'));
  return onSnapshot(q, onNext, onError);
}

export function createTaskRecord(payload) {
  return addDoc(collection(db, 'tasks'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export function updateTaskStatusDoc(taskId, newStatus) {
  return updateDoc(doc(db, 'tasks', taskId), {
    status: newStatus,
    completedAt: newStatus === 'Completed' ? serverTimestamp() : null,
  });
}
