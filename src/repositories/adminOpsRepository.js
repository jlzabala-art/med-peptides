import { normalizeAndValidateProtocolPayload } from '../utils/protocolMathGuard';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';

/**
 * adminOpsRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Typed Firestore access for cross-panel operational entities: activities,
 * clinics, role permissions, workflow configs, doctor-patient relationships,
 * staff assistants, and user sidebar layout preferences.
 */
export async function logEntityActivity({
  relatedEntityId,
  entityType,
  entityName,
  type,
  title,
  description,
}) {
  if (!db) throw new Error('Database not initialized');
  const ref = await addDoc(collection(db, 'activities'), {
    relatedEntityId,
    entityType,
    entityName,
    type,
    title,
    description,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function createClinicRecord(data = {}) {
  if (!db) throw new Error('Database not initialized');
  const payload = {
    ...data,
    status: 'active',
    createdAt: serverTimestamp(),
    revenue: 0,
    patientCount: 0,
    physicianCount: 0,
    pendingApprovals: 0,
    lastActivity: new Date().toISOString().split('T')[0],
  };
  const docRef = await addDoc(collection(db, 'clinics'), payload);
  return { id: docRef.id, ...payload };
}

export async function getScreenPermissions() {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'system', 'role_permissions'));
  return snap.exists() ? snap.data() : null;
}

export async function saveScreenPermissions(permissions) {
  if (!db) throw new Error('Database not initialized');
  await setDoc(doc(db, 'system', 'role_permissions'), permissions);
}

export async function getWorkflowsConfig() {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'system_config', 'workflows'));
  return snap.exists() ? snap.data() : null;
}

export async function saveWorkflowsConfig(payload) {
  if (!db) throw new Error('Database not initialized');
  await setDoc(doc(db, 'system_config', 'workflows'), payload, { merge: true });
}

export async function getSidebarGroupPreferences(uid, storageKey) {
  if (!db || !uid) return null;
  const snap = await getDoc(doc(db, 'users', uid, 'preferences', storageKey));
  return snap.exists() ? snap.data() : null;
}

export async function saveSidebarGroupPreferences(uid, storageKey, payload) {
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid, 'preferences', storageKey), payload, { merge: true });
}

export async function getActiveSuppliedWholesellers(limitCount = 50) {
  if (!db) return [];
  const q = query(
    collection(db, 'wholesellers'),
    where('productsSupplied', '>', 0),
    orderBy('productsSupplied', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getDoctorActivePatients(doctorId) {
  if (!db || !doctorId) return [];
  const relQ = query(
    collection(db, 'doctor_patient_relationships'),
    where('doctorId', '==', doctorId),
    where('status', '==', 'active')
  );
  const snapshot = await getDocs(relQ);
  return snapshot.docs.map((docSnap) => {
    const relData = docSnap.data();
    return {
      id: docSnap.id,
      patientId: relData.patientId,
      patientEmail: relData.patientEmail,
      patientName: relData.patientName || 'Anon Patient',
      assignedProtocols: relData.assignedProtocols || [],
      status: relData.status,
      activatedAt: relData.activatedAt,
    };
  });
}

export async function getDoctorAssistants(doctorId) {
  if (!db || !doctorId) return [];
  const q = query(
    collection(db, 'users'),
    where('role', '==', 'staff'),
    where('assignedDoctorIds', 'array-contains', doctorId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function linkOrCreateDoctorAssistant(doctorId, formData) {
  if (!db || !doctorId) throw new Error('Missing database or doctorId');
  const cleanEmail = formData.email.trim().toLowerCase();
  const qExist = query(collection(db, 'users'), where('email', '==', cleanEmail));
  const existSnap = await getDocs(qExist);
  if (!existSnap.empty) {
    const userDoc = existSnap.docs[0];
    await updateDoc(doc(db, 'users', userDoc.id), {
      role: 'staff',
      assignedDoctorIds: arrayUnion(doctorId),
    });
    return { msg: `Assistant linked: ${cleanEmail}` };
  }
  await addDoc(collection(db, 'users'), {
    email: cleanEmail,
    firstName: formData.firstName.trim(),
    lastName: formData.lastName.trim(),
    phone: (formData.phone || '').trim(),
    role: 'staff',
    assignedDoctorIds: [doctorId],
    approved: true,
    createdAt: new Date().toISOString(),
  });
  return { msg: `Assistant registered: ${cleanEmail}` };
}

export async function unlinkDoctorAssistant(doctorId, assistantId) {
  if (!db || !doctorId || !assistantId) throw new Error('Missing database or identifier');
  await updateDoc(doc(db, 'users', assistantId), {
    assignedDoctorIds: arrayRemove(doctorId),
  });
}

export async function getPendingLogisticsOrders(limitCount = 50) {
  if (!db) return [];
  const q = query(
    collection(db, 'orders'),
    where('status', 'in', ['awaiting payment', 'processing', 'en tránsito', 'draft']),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function updateOrderWorkflowFields(orderId, fields = {}) {
  if (!db || !orderId) throw new Error('Missing database or orderId');
  await updateDoc(doc(db, 'orders', orderId), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

export async function createCustomProtocolRecord(customProtocol = {}) {
  if (!db) throw new Error('Database not initialized');
  const { valid, errors, normalizedProtocol } = normalizeAndValidateProtocolPayload(customProtocol, { autoFixDiluent: true });
  if (!valid) {
    throw new Error(`Custom protocol math validation failed: ${errors.join('; ')}`);
  }
  const ref = await addDoc(collection(db, 'protocols'), normalizedProtocol);
  return ref.id;
}

export function subscribePendingLogisticsQueue(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'recommendations'), where('status', '==', 'pending'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function markRecommendationDispatched(recId) {
  if (!db || !recId) throw new Error('Missing database or recId');
  await updateDoc(doc(db, 'recommendations', recId), {
    status: 'dispatched',
    dispatchedAt: serverTimestamp(),
  });
}

export function subscribePendingBulkOrders(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'bulk_orders'), where('status', '==', 'pending_admin_approval'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function processBulkOrderApproval(orderId, action) {
  if (!db || !orderId) throw new Error('Missing database or orderId');
  await updateDoc(doc(db, 'bulk_orders', orderId), {
    status: action === 'approve' ? 'approved_and_shipping' : 'rejected',
    processedAt: serverTimestamp(),
  });
}

export async function getUserDraftBulkOrders(userId) {
  if (!db || !userId) return [];
  const q = query(
    collection(db, 'bulk_orders'),
    where('userId', '==', userId),
    where('status', '==', 'draft')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function appendItemsToBulkOrderDraft(draftId, newItems = []) {
  if (!db || !draftId) throw new Error('Missing database or draftId');
  await updateDoc(doc(db, 'bulk_orders', draftId), {
    items: arrayUnion(...newItems),
    updatedAt: new Date().toISOString(),
  });
}

export async function createBulkOrderDraftRecord(userId, referenceName, items = []) {
  if (!db || !userId) throw new Error('Missing database or userId');
  const now = new Date().toISOString();
  const ref = await addDoc(collection(db, 'bulk_orders'), {
    userId,
    referenceName: String(referenceName || '').trim(),
    status: 'draft',
    items,
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export async function getClinicalLogs(limitCount = 500) {
  if (!db) return [];
  const q = query(collection(db, 'clinical_logs'), orderBy('timestamp', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getClinicalAiDatasets() {
  if (!db) return { logs: [], products: [], supplements: [], protocols: [] };
  const [logsSnap, productsSnap, supplementsSnap, protocolsSnap] = await Promise.all([
    getDocs(query(collection(db, 'clinical_logs'), orderBy('timestamp', 'desc'), limit(500))),
    getDocs(query(collection(db, 'products'), limit(500))),
    getDocs(query(collection(db, 'supplements'), limit(300))),
    getDocs(query(collection(db, 'protocols'), limit(300))),
  ]);
  return {
    logs: logsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    products: productsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    supplements: supplementsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    protocols: protocolsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function getSystemBackups(dateRange = {}, limitCount = 20) {
  if (!db) return [];
  const constraints = [];
  if (dateRange?.start) {
    constraints.push(where('timestamp', '>=', new Date(dateRange.start)));
  }
  if (dateRange?.end) {
    const endDate = new Date(dateRange.end);
    endDate.setHours(23, 59, 59, 999);
    constraints.push(where('timestamp', '<=', endDate));
  }
  const q = query(collection(db, 'system_backups'), ...constraints, orderBy('timestamp', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
