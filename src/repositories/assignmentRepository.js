/**
 * assignmentRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Data-access layer for `doctor_patient_relationships` and user relationship
 * array synchronization.
 */

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../firebase';

const RELATIONSHIPS_COL = 'doctor_patient_relationships';
const USERS_COL = 'users';

export async function syncUserRelationshipArrays(patientId, doctorId) {
  if (!db) return;
  const patientRef = doc(db, USERS_COL, patientId);
  const doctorRef = doc(db, USERS_COL, doctorId);
  await Promise.all([
    updateDoc(patientRef, { assignedDoctorIds: arrayUnion(doctorId) }),
    updateDoc(doctorRef, { assignedPatientIds: arrayUnion(patientId) }),
  ]);
}

export async function addRelationshipDoc(rel) {
  const docRef = await addDoc(collection(db, RELATIONSHIPS_COL), rel);
  return docRef.id;
}

export async function getRelationshipDoc(relId) {
  const snap = await getDoc(doc(db, RELATIONSHIPS_COL, relId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateRelationshipDoc(relId, updates) {
  await updateDoc(doc(db, RELATIONSHIPS_COL, relId), updates);
}

export async function findActiveRelationship(patientId, doctorId) {
  const q = query(
    collection(db, RELATIONSHIPS_COL),
    where('patientId', '==', patientId),
    where('doctorId', '==', doctorId),
    where('status', 'in', ['pending', 'active'])
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

export async function listRelationshipsForPatient(patientId) {
  const q = query(collection(db, RELATIONSHIPS_COL), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listRelationshipsForDoctor(doctorId) {
  const q = query(collection(db, RELATIONSHIPS_COL), where('doctorId', '==', doctorId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listActivePatientIdsForDoctor(doctorId) {
  const q = query(
    collection(db, RELATIONSHIPS_COL),
    where('doctorId', '==', doctorId),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data().patientId);
}

export async function listActiveDoctorIdsForPatient(patientId) {
  const q = query(
    collection(db, RELATIONSHIPS_COL),
    where('patientId', '==', patientId),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data().doctorId);
}

export async function listAllRelationshipsBounded(maxCount = 200) {
  const snap = await getDocs(query(collection(db, RELATIONSHIPS_COL), limit(maxCount)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function findUserByEmailForInvite(cleanEmail) {
  const q = query(collection(db, USERS_COL), where('email', '==', cleanEmail), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

export async function hasDuplicateInviteOrRelationship({ doctorId, patientId, cleanEmail }) {
  const dupQ = patientId
    ? query(
        collection(db, RELATIONSHIPS_COL),
        where('doctorId', '==', doctorId),
        where('patientId', '==', patientId),
        where('status', 'in', ['pending', 'active'])
      )
    : query(
        collection(db, RELATIONSHIPS_COL),
        where('doctorId', '==', doctorId),
        where('patientEmail', '==', cleanEmail),
        where('status', 'in', ['pending', 'active'])
      );
  const snap = await getDocs(dupQ);
  return !snap.empty;
}
