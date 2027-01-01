/**
 * notificationRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Bounded Firestore queries powering role-scoped in-app notifications.
 */

import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../firebase';

export async function fetchRoleNotifications(roleContext) {
  if (!db) return [];
  const promises = [];

  if (roleContext === 'doctor') {
    promises.push(
      getDocs(query(collection(db, 'prescriptions'), where('status', 'in', ['pending', 'draft']), limit(10)))
        .then((snap) => snap.docs.map((d) => ({
          id: d.id,
          type: 'PRESCRIPTION',
          title: `Prescription Awaiting Review: #${d.id.slice(0, 6)}`,
          description: `Patient: ${d.data().patient?.name || d.data().patientName || 'Patient'}. Sign-off required.`,
          severity: 'warning',
          timeLabel: 'Pending',
          actionPath: 'prescriptions',
        })))
        .catch(() => [])
    );

    promises.push(
      getDocs(query(collection(db, 'leads'), where('status', '==', 'new'), limit(5)))
        .then((snap) => snap.docs.map((d) => ({
          id: d.id,
          type: 'CONSULTATION',
          title: `New Intake: ${d.data().name || d.data().fullName || 'New Patient'}`,
          description: 'Patient consultation intake submitted.',
          severity: 'info',
          timeLabel: 'Today',
          actionPath: 'patients',
        })))
        .catch(() => [])
    );

    return (await Promise.all(promises)).flat();
  }

  if (roleContext === 'patient') {
    promises.push(
      getDocs(query(collection(db, 'orders'), where('status', 'in', ['processing', 'shipped', 'en tránsito']), limit(5)))
        .then((snap) => snap.docs.map((d) => ({
          id: d.id,
          type: 'ORDER',
          title: `Order Shipment #${d.id.slice(0, 6)}`,
          description: `Status: ${d.data().status}. Tracking updated.`,
          severity: 'info',
          timeLabel: 'Active',
          actionPath: 'orders',
        })))
        .catch(() => [])
    );

    return (await Promise.all(promises)).flat();
  }

  if (roleContext === 'wholesaler' || roleContext === 'supplier') {
    promises.push(
      getDocs(query(collection(db, 'agency_rfqs'), where('status', 'in', ['NEW', 'PENDING_REVIEW']), limit(10)))
        .then((snap) => snap.docs.map((d) => ({
          id: d.id,
          type: 'RFQ',
          title: `New B2B RFQ Inquiry: #${d.id.slice(0, 6)}`,
          description: 'Commercial quotation request awaiting review.',
          severity: 'critical',
          timeLabel: 'Action Required',
          actionPath: 'orders',
        })))
        .catch(() => [])
    );

    promises.push(
      getDocs(query(collection(db, 'bulk_orders'), where('status', '==', 'pending_admin_approval'), limit(5)))
        .then((snap) => snap.docs.map((d) => ({
          id: d.id,
          type: 'BULK',
          title: `Bulk Order Awaiting Approval: #${d.id.slice(0, 6)}`,
          description: 'Volume discount order pending verification.',
          severity: 'warning',
          timeLabel: 'Review',
          actionPath: 'orders',
        })))
        .catch(() => [])
    );

    return (await Promise.all(promises)).flat();
  }

  // Admin role (default)
  promises.push(
    getDocs(query(collection(db, 'users'), where('role', '==', 'doctor'), where('approved', '==', false), limit(15)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'VERIFICATION',
        title: `Doctor Verification Required: ${d.data().fullName || 'Medical Professional'}`,
        description: 'Medical license credentials require review.',
        severity: 'critical',
        timeLabel: 'Pending',
        actionPath: `doctors?search=${encodeURIComponent(d.data().fullName || d.id)}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'orders'), where('status', '==', 'pending'), limit(15)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'ORDER',
        title: `Order Awaiting Dispatch: #${d.id.slice(0, 6)}`,
        description: 'Order paid, awaiting fulfillment and tracking ID.',
        severity: 'warning',
        timeLabel: 'Pending',
        actionPath: `orders?orderId=${d.id}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'products'), where('status', '==', 'active'), limit(25)))
      .then((snap) => {
        const lowStock = [];
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          (Array.isArray(data.variants) ? data.variants : []).forEach((v, index) => {
            if ((v?.stock ?? v?.quantity ?? 100) <= 10) {
              lowStock.push({
                id: `${docSnap.id}_${index}`,
                type: 'STOCK',
                title: `Low Stock Alert: ${data.displayName || data.name}`,
                description: `Only ${v?.stock ?? v?.quantity ?? 0} units remaining in inventory.`,
                severity: 'critical',
                timeLabel: 'Low Stock',
                actionPath: `catalog?search=${encodeURIComponent(data.displayName || data.name || '')}`,
              });
            }
          });
        });
        return lowStock.slice(0, 5);
      })
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'leads'), where('status', '==', 'new'), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'LEAD',
        title: `New Inbound Lead: ${d.data().name || d.data().email || d.id}`,
        description: 'Inbound patient or clinic lead awaiting initial contact.',
        severity: 'warning',
        timeLabel: 'New',
        actionPath: `leads?search=${d.id}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'invitations'), where('status', '==', 'pending'), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'INVITE',
        title: `Pending Invitation: ${d.data().email}`,
        description: 'User invitation unaccepted after 48 hours.',
        severity: 'info',
        timeLabel: 'Sent',
        actionPath: `invitations?search=${encodeURIComponent(d.data().email || '')}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'agency_rfqs'), where('status', 'in', ['NEW', 'PENDING_REVIEW']), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'RFQ',
        title: `New B2B Agency RFQ: #${d.id.slice(0, 6)}`,
        description: 'High-volume wholesale RFQ awaiting review.',
        severity: 'critical',
        timeLabel: 'RFQ',
        actionPath: `agency-deals?rfqId=${d.id}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'bulk_orders'), where('status', '==', 'pending_admin_approval'), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'BULK',
        title: `Bulk Order Awaiting Approval: #${d.id.slice(0, 6)}`,
        description: 'Volume discount requires administrative sign-off.',
        severity: 'warning',
        timeLabel: 'Review',
        actionPath: `bulk-orders?search=${d.id}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'users'), where('role', '==', 'wholesaler'), where('approved', '==', false), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'WHOLESALER',
        title: `Wholesaler Verification: ${d.data().fullName || 'Partner'}`,
        description: 'B2B reseller credentials require administrative approval.',
        severity: 'critical',
        timeLabel: 'Pending',
        actionPath: `wholesellers?search=${encodeURIComponent(d.data().fullName || d.id)}`,
      })))
      .catch(() => [])
  );

  promises.push(
    getDocs(query(collection(db, 'orders'), where('status', '==', 'payment_failed'), limit(10)))
      .then((snap) => snap.docs.map((d) => ({
        id: d.id,
        type: 'PAYMENT',
        title: `Payment Failed: #${d.id.slice(0, 6)}`,
        description: 'Card declined or payment intent cancelled.',
        severity: 'critical',
        timeLabel: 'Failed',
        actionPath: `orders?orderId=${d.id}`,
      })))
      .catch(() => [])
  );

  return (await Promise.all(promises)).flat();
}
