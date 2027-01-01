/**
 * zohoWebhookRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore operations for Zoho Books payment webhook ingestion.
 */

import { adminDb } from '@/lib/firebaseAdmin';

export async function getWebhookEvent(eventKey) {
  const ref = adminDb.collection('webhook_events').doc(eventKey);
  const snap = await ref.get();
  return { ref, exists: snap.exists, data: snap.exists ? snap.data() : null };
}

export async function upsertPatientFromZohoPayment({ customerEmail, customerName, customerId, now }) {
  if (!customerEmail) return null;
  const patientQuery = await adminDb.collection('patients')
    .where('email', '==', customerEmail)
    .limit(1)
    .get();

  if (!patientQuery.empty) {
    const patientRefId = patientQuery.docs[0].id;
    await adminDb.collection('patients').doc(patientRefId).set({
      clientType: 'b2c',
      zohoCustomerId: customerId || undefined,
      lastPaymentAt: now,
      updatedAt: now,
    }, { merge: true });
    return patientRefId;
  }

  const newPatient = await adminDb.collection('patients').add({
    name: customerName,
    email: customerEmail,
    clientType: 'b2c',
    role: 'patient',
    status: 'active',
    source: 'zoho_books_stripe',
    zohoCustomerId: customerId || undefined,
    createdAt: now,
    updatedAt: now,
  });
  return newPatient.id;
}

export async function findProductForZohoItem({ itemSku, itemName }) {
  if (itemSku) {
    const skuSnap = await adminDb.collection('products').where('sku', '==', itemSku).limit(1).get();
    if (!skuSnap.empty) {
      return { id: skuSnap.docs[0].id, ...skuSnap.docs[0].data() };
    }
  }
  if (itemName) {
    const nameSnap = await adminDb.collection('products')
      .where('canonicalName', '==', itemName)
      .limit(1)
      .get();
    if (!nameSnap.empty) {
      return { id: nameSnap.docs[0].id, ...nameSnap.docs[0].data() };
    }
  }
  return null;
}

export async function createSyncedZohoOrder(orderData) {
  const orderRef = await adminDb.collection('orders').add(orderData);
  return orderRef.id;
}

export async function createReconciliationAlertNotification(payload) {
  await adminDb.collection('notifications').add(payload);
}

export async function recordWebhookDlqError(payload) {
  if (!adminDb) return;
  await adminDb.collection('integrations_dlq').add(payload).catch(() => null);
}
