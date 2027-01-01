/**
 * clinicalDispensingRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing ClinicalDispensingLifecycleHub.jsx.
 */
import {
  collection,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase';

export function subscribeLifecyclePrescriptions({ doctorId, clinicId, maxCount = 50, onNext, onError }) {
  let q;
  if (doctorId && doctorId !== 'all') {
    q = query(collection(db, 'prescriptions'), where('doctorId', '==', doctorId), limit(maxCount));
  } else if (clinicId) {
    q = query(collection(db, 'prescriptions'), where('clinicId', '==', clinicId), limit(maxCount));
  } else {
    q = query(collection(db, 'prescriptions'), limit(maxCount));
  }
  return onSnapshot(q, onNext, onError);
}

export async function fetchOrdersByIds(orderIds = []) {
  if (!Array.isArray(orderIds) || orderIds.length === 0) return {};
  const ordSnap = await getDocs(
    query(collection(db, 'orders'), where('__name__', 'in', orderIds.slice(0, 30)))
  );
  const oMap = {};
  ordSnap.docs.forEach((d) => {
    oMap[d.id] = { id: d.id, ...d.data() };
  });
  return oMap;
}
