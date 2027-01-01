/**
 * orderSubmitRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository for checkout order submission,
 * clinic commissions, dropship purchase orders, and user prescription records.
 */
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export function createOrderRecord(payload) {
  return addDoc(collection(db, 'orders'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export function createClinicCommissionRecord(payload) {
  return addDoc(collection(db, 'clinic_commissions'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export function createPurchaseOrderRecord(payload) {
  return addDoc(collection(db, 'purchase_orders'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export function createUserPrescriptionRecord(uid, payload) {
  return addDoc(collection(db, 'users', uid, 'prescriptions'), {
    ...payload,
    uploadedAt: serverTimestamp(),
  });
}
