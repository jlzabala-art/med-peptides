/**
 * functions/src/triggers/algoliaSync.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Real-Time Zero-Drift Firestore -> Algolia Synchronization Triggers (v2)
 *
 * Keeps ALL Algolia indices updated within <1s on every Firestore create,
 * update, or delete, using the single canonical serializer allow-list.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { getFirestore } = require('firebase-admin/firestore');
const {
  CANONICAL_INDICES,
  getAlgoliaAdminClient,
  serializeProduct,
  serializeProtocol,
  serializePrescription,
  serializePatient,
  serializeUser,
  serializeOrder,
  serializeSupplier,
  serializeClinic,
  serializePhysician,
  serializeRfq,
  serializeLead,
} = require('../lib/algoliaSerializers');

const REGION = 'europe-west1';

async function upsertOrDelete(indexName, objectID, afterData, serializerFn) {
  const client = getAlgoliaAdminClient();
  if (!client) return;

  try {
    if (!afterData || afterData.deleted === true || afterData.isDeleted === true) {
      await client.deleteObject({ indexName, objectID: String(objectID) });
      console.log(`🗑️ [AlgoliaSync] Deleted ${indexName}/${objectID}`);
      return;
    }

    const record = await serializerFn(objectID, afterData);
    await client.saveObject({ indexName, body: record });
    console.log(`✅ [AlgoliaSync] Upserted ${indexName}/${objectID}`);
  } catch (err) {
    console.error(`❌ [AlgoliaSync] Failed for ${indexName}/${objectID}:`, err.message);
  }
}

async function fetchProductVariants(productId) {
  try {
    const db = getFirestore();
    const varSnap = await db.collection('products').doc(productId).collection('variants').get();
    return varSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

// 1. Products (parent doc)
exports.syncProductToAlgolia = onDocumentWritten(
  { document: 'products/{productId}', region: REGION },
  async (event) => {
    const productId = event.params.productId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.products, productId, afterData, async (id, data) => {
      const subVariants = await fetchProductVariants(id);
      return serializeProduct(id, data, subVariants);
    });
  }
);

// 1b. Product Variants (cascade update parent product in Algolia!)
exports.syncProductVariantToAlgolia = onDocumentWritten(
  { document: 'products/{productId}/variants/{variantId}', region: REGION },
  async (event) => {
    const productId = event.params.productId;
    const db = getFirestore();
    const prodSnap = await db.collection('products').doc(productId).get();
    if (!prodSnap.exists) return;
    await upsertOrDelete(CANONICAL_INDICES.products, productId, prodSnap.data(), async (id, data) => {
      const subVariants = await fetchProductVariants(id);
      return serializeProduct(id, data, subVariants);
    });
  }
);

// 2. Protocols
exports.syncProtocolToAlgolia = onDocumentWritten(
  { document: 'protocols/{protocolId}', region: REGION },
  async (event) => {
    const protocolId = event.params.protocolId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.protocols, protocolId, afterData, serializeProtocol);
  }
);

// 3. Prescriptions (handles create, update, AND delete)
exports.syncPrescriptionToAlgolia = onDocumentWritten(
  { document: 'prescriptions/{rxId}', region: REGION },
  async (event) => {
    const rxId = event.params.rxId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.prescriptions, rxId, afterData, serializePrescription);
  }
);

// 4. Patients
exports.syncPatientToAlgolia = onDocumentWritten(
  { document: 'patients/{patientId}', region: REGION },
  async (event) => {
    const patientId = event.params.patientId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.patients, patientId, afterData, serializePatient);
  }
);

// 5. Users (syncs atlas_users + mirrors doctor/patient profiles cleanly)
exports.syncUserToAlgolia = onDocumentWritten(
  { document: 'users/{userId}', region: REGION },
  async (event) => {
    const userId = event.params.userId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.users, userId, afterData, serializeUser);

    if (afterData) {
      const role = String(afterData.role || '').toLowerCase().trim();
      const roles = Array.isArray(afterData.roles) ? afterData.roles.map((r) => String(r).toLowerCase()) : [role];
      if (role === 'doctor' || role === 'physician' || roles.includes('doctor')) {
        await upsertOrDelete(CANONICAL_INDICES.physicians, userId, afterData, serializePhysician);
      }
      if (role === 'patient' || roles.includes('patient')) {
        await upsertOrDelete(CANONICAL_INDICES.patients, userId, afterData, serializePatient);
      }
    }
  }
);

// 6. Clinics
exports.syncClinicToAlgolia = onDocumentWritten(
  { document: 'clinics/{clinicId}', region: REGION },
  async (event) => {
    const clinicId = event.params.clinicId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.clinics, clinicId, afterData, serializeClinic);
  }
);

// 7. Physicians (standalone collection if used)
exports.syncPhysicianToAlgolia = onDocumentWritten(
  { document: 'physicians/{physicianId}', region: REGION },
  async (event) => {
    const physicianId = event.params.physicianId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.physicians, physicianId, afterData, serializePhysician);
  }
);

// 8. Orders
exports.syncOrderToAlgolia = onDocumentWritten(
  { document: 'orders/{orderId}', region: REGION },
  async (event) => {
    const orderId = event.params.orderId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.orders, orderId, afterData, serializeOrder);
  }
);

// 9. Suppliers -> atlas_suppliers
exports.syncSupplierToAlgolia = onDocumentWritten(
  { document: 'suppliers/{supplierId}', region: REGION },
  async (event) => {
    const supplierId = event.params.supplierId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.suppliers, supplierId, afterData, serializeSupplier);
  }
);

// 10. Quotations -> atlas_rfqs
exports.syncQuotationToAlgolia = onDocumentWritten(
  { document: 'quotations/{quoteId}', region: REGION },
  async (event) => {
    const quoteId = event.params.quoteId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.rfqs, quoteId, afterData, (id, d) => serializeRfq(id, d, 'quotations'));
  }
);

// 11. Institutional Inquiries -> atlas_leads
exports.syncInquiryToAlgolia = onDocumentWritten(
  { document: 'institutional_inquiries/{inquiryId}', region: REGION },
  async (event) => {
    const inquiryId = event.params.inquiryId;
    const afterData = event.data?.after?.exists ? event.data.after.data() : null;
    await upsertOrDelete(CANONICAL_INDICES.leads, inquiryId, afterData, (id, d) => serializeLead(id, d, 'institutional_inquiries'));
  }
);
