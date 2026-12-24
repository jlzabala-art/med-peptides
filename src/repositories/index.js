/**
 * repositories/index.js — Punto de entrada centralizado para todos los repositorios cliente.
 *
 * REGLA DE ORO (#2): Importa siempre desde aquí (o desde el módulo específico en src/repositories/)
 * en vez de desde Firestore directamente.
 *
 * Nota: Los repositorios server-only (*.server.js) NO se reexportan aquí para evitar
 * arrastrar `firebase-admin` al bundle cliente.
 *
 * @example
 *   import { patientRepository, productRepository, prescriptionRepository } from '@/repositories';
 */

// ── Default-exported object repositories ─────────────────────────────────────
export { default as biomarkersRepository } from './biomarkersRepository';
export { default as blogRepository } from './blogRepository';
export { default as configRepository } from './configRepository';
export { default as conversationRepository } from './conversationRepository';
export { default as converters } from './converters';
export { default as documentsRepository } from './documentsRepository';
export { default as inventoryRepository } from './inventoryRepository';
export { default as ivDripsRepository } from './ivDripsRepository';
export { default as labelsRepository } from './labelsRepository';
export { default as orderRepository } from './orderRepository';
export { default as patientRepository } from './patientRepository';
export { default as payablesRepository } from './payablesRepository';
export { default as quotationRepository } from './quotationRepository';
export { default as recommendationRepository } from './recommendationRepository';
export { default as userRepository } from './userRepository';
export { default as wholesalerRepository } from './wholesalerRepository';

// ── Named-exported object repositories ───────────────────────────────────────
export { appointmentRepository } from './appointmentRepository';
export { catalogRepository } from './catalogRepository';
export { customerRepository } from './customerRepository';
export { emailCampaignRepository } from './emailCampaignRepository';
export { faqRepository } from './faqRepository';
export { prescriptionRepository } from './prescriptionRepository';

// ── Function-module repositories (namespace exports) ─────────────────────────
export * as adminOpsRepository from './adminOpsRepository';
export * as categoriesRepository from './categoriesRepository';
export * as commercialAgreementsRepository from './commercialAgreementsRepository';
export * as doctorLeadsRepository from './doctorLeadsRepository';
export * as importsRepository from './importsRepository';
export * as labResultsRepository from './labResultsRepository';
export * as navigationRepository from './navigationRepository';
export * as productRepository from './productRepository';
export * as protocolRepository from './protocolRepository';
export * as supplementRepository from './supplementRepository';
export * as supplierRepository from './supplierRepository';
export * as uiDataRepository from './uiDataRepository';
export * as ultramanApiRepository from './ultramanApiRepository';
export * as workspaceDraftRepository from './workspaceDraftRepository';
export * as workspaceSearchRepository from './workspaceSearchRepository';
