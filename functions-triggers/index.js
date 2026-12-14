const { initializeApp } = require("firebase-admin/app");
const { gmailUser, gmailAppPass } = require("./src/config");

// Initialize Firebase Admin
initializeApp();

// ── User & Auth Triggers ─────────────────────────────────────────────────────
exports.onUserCreated = require("./src/triggers/users")(gmailUser, gmailAppPass);
exports.syncProfileToBigin = require("./src/triggers/users_bigin_sync");

// ── Name Normalization Triggers ────────────────────────────────────────────────
try {
  const normalizeNames = require("./src/triggers/normalizeNames");
  exports.normalizeUserNames = normalizeNames.normalizeUserNames;
  exports.normalizePatientNames = normalizeNames.normalizePatientNames;
  exports.normalizePrescriptionNames = normalizeNames.normalizePrescriptionNames;
} catch (_) {
  // normalizeNames trigger module is not present in this codebase
}

// ── Order Triggers ───────────────────────────────────────────────────────────
exports.onNewOrder    = require("./src/triggers/orders")(gmailUser, gmailAppPass);

const prescriptionTriggers = require("./src/triggers/prescriptions");
exports.onOrderCreatedForRx   = prescriptionTriggers.onOrderCreatedForRx;   
exports.onPrescriptionCreated = prescriptionTriggers.onPrescriptionCreated; 

exports.onOrderDeliveredRefill = require("./src/triggers/refillReminder");
exports.onClinicalInfoRequest  = require("./src/triggers/onClinicalInfoRequest")(gmailUser, gmailAppPass);

// ── Physician Denormalized Stats Triggers ────────────────────────────────────
try {
  const physicianStats = require('./src/triggers/physicianStats');
  exports.onPatientRelationshipWritten      = physicianStats.onPatientRelationshipWritten;
  exports.onOrderWrittenForPhysician        = physicianStats.onOrderWrittenForPhysician;
  exports.onPrescriptionWrittenForPhysician = physicianStats.onPrescriptionWrittenForPhysician;
  exports.recalcPhysicianStats              = physicianStats.recalcPhysicianStats;
} catch (_) {}

// ── CRM & Product Triggers ───────────────────────────────────────────────────
exports.syncProductsSupplied = require("./src/triggers/supplierProductsSync").syncProductsSupplied;
exports.scoreNewLead = require('./src/triggers/on_lead_created').scoreNewLead;
try { exports.onLeadConverted = require('./src/triggers/onLeadConverted').onLeadConverted; } catch (_) {}
exports.onProductCreated = require('./src/triggers/products').onProductCreated;
exports.updateCatalogStats = require('./src/triggers/catalogStats').updateCatalogStats;
exports.protocolCompute = require('./src/triggers/protocolCompute').protocolCompute;

// ── Materialized View Triggers (Product Usage) ───────────────────────────────
try {
  const productUsage = require('./src/triggers/productUsage');
  exports.onProtocolWrittenProductUsage = productUsage.onProtocolWrittenProductUsage;
  exports.onPrescriptionWrittenProductUsage = productUsage.onPrescriptionWrittenProductUsage;
} catch (_) {}

// ── Materialized View Triggers (_meta/* documents) ───────────────────────────
try {
  const metaGoalsCoverage = require('./src/triggers/metaGoalsCoverage');
  exports.metaGoalsCoverageOnProduct = metaGoalsCoverage.metaGoalsCoverageOnProduct;
  exports.metaGoalsCoverageOnVariant = metaGoalsCoverage.metaGoalsCoverageOnVariant;
} catch (_) {}

try {
  const metaCatalogFacets = require('./src/triggers/metaCatalogFacets');
  exports.metaCatalogFacetsOnProduct = metaCatalogFacets.metaCatalogFacetsOnProduct;
  exports.metaCatalogFacetsOnVariant = metaCatalogFacets.metaCatalogFacetsOnVariant;
} catch (_) {}

try {
  const metaSupplierCoverage = require('./src/triggers/metaSupplierCoverage');
  exports.metaSupplierCoverageOnProduct = metaSupplierCoverage.metaSupplierCoverageOnProduct;
  exports.metaSupplierCoverageOnVariant = metaSupplierCoverage.metaSupplierCoverageOnVariant;
} catch (_) {}

// ── Algolia Sync Triggers (Zero-Drift Real-Time) ──────────────────────────────
const algoliaSync = require('./src/triggers/algoliaSync');
exports.syncProductToAlgolia = algoliaSync.syncProductToAlgolia;
exports.syncProductVariantToAlgolia = algoliaSync.syncProductVariantToAlgolia;
exports.syncProtocolToAlgolia = algoliaSync.syncProtocolToAlgolia;
exports.syncPrescriptionToAlgolia = algoliaSync.syncPrescriptionToAlgolia;
exports.syncPatientToAlgolia = algoliaSync.syncPatientToAlgolia;
exports.syncUserToAlgolia = algoliaSync.syncUserToAlgolia;
exports.syncClinicToAlgolia = algoliaSync.syncClinicToAlgolia;
exports.syncPhysicianToAlgolia = algoliaSync.syncPhysicianToAlgolia;
exports.syncOrderToAlgolia = algoliaSync.syncOrderToAlgolia;
exports.syncSupplierToAlgolia = algoliaSync.syncSupplierToAlgolia;
exports.syncQuotationToAlgolia = algoliaSync.syncQuotationToAlgolia;
exports.syncInquiryToAlgolia = algoliaSync.syncInquiryToAlgolia;

// ── Calendar Sync Triggers ───────────────────────────────────────────────────
const calendarSync = require("./src/triggers/calendarSync");
exports.syncToGoogleCalendar = calendarSync.syncToGoogleCalendar;
exports.protocolDaySync = calendarSync.protocolDaySync;

// ── Social & Timeline Triggers ───────────────────────────────────────────────
exports.linkedinAutoPost = require('./src/triggers/linkedinAutoPost').linkedinAutoPost;
exports.instagramAutoPost = require('./src/triggers/instagramAutoPost').instagramAutoPost;

const timelineTriggers = require("./src/triggers/timelineTriggers");
exports.onOrderCreatedForTimeline = timelineTriggers.onOrderCreated;
exports.onPatientCreatedForTimeline = timelineTriggers.onPatientCreated;
exports.onTaskCompletedForTimeline = timelineTriggers.onTaskCompleted;

// ── AI Document Processing Pipeline ─────────────────────────────────────────
// Handles uploaded prescription documents → Gemini extraction → comparison
const inboundEmailHandlers = require('./src/webhooks/inboundEmail');
exports.processInboundEmail     = inboundEmailHandlers.processInboundEmail;      // HTTP webhook (SendGrid)
exports.enqueueManualUpload     = inboundEmailHandlers.enqueueManualUpload;      // Firestore trigger → Task Queue
exports.triggerAiOnEmailWorker  = inboundEmailHandlers.triggerAiOnEmailWorker;   // Task Queue worker → Gemini

// ── Product Counters Triggers ────────────────────────────────────────────────
try {
  exports.maintainProductProtocolCounters = require('./src/triggers/productCounters').maintainProductProtocolCounters;
} catch (_) {}
