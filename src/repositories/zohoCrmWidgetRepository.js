/**
 * zohoCrmWidgetRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Data-access helpers for `AdminZohoCRMWidget.jsx`.
 */

import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

export function subscribePendingZohoAssignments(onData, onError) {
  const q = collection(db, 'pending_zoho_assignments');
  return onSnapshot(q, onData, onError);
}

export async function fetchAllUsersForCrmAssignment() {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function findUserByEmailForCrm(emailLower) {
  const q = query(collection(db, 'users'), where('email', '==', emailLower));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, data: snap.docs[0].data() };
}

export function generateNewUserUid() {
  return doc(collection(db, 'users')).id;
}

export async function upsertIncorporatedCrmUser({ targetUid, userFields }) {
  const userDocRef = doc(db, 'users', targetUid);
  await setDoc(userDocRef, { ...userFields, updatedAt: serverTimestamp() }, { merge: true });
}

export async function ensureActiveDoctorPatientRelationship({ patientId, doctorId }) {
  const relSnap = await getDocs(
    query(
      collection(db, 'doctor_patient_relationships'),
      where('patientId', '==', patientId),
      where('doctorId', '==', doctorId)
    )
  );
  if (relSnap.empty) {
    const relDocRef = doc(collection(db, 'doctor_patient_relationships'));
    await setDoc(relDocRef, {
      patientId,
      doctorId,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deletePendingZohoAssignment(contactId) {
  await deleteDoc(doc(db, 'pending_zoho_assignments', contactId));
}
