import { describe, it, expect } from 'vitest';
import * as repos from '../index';

describe('repositories/index.js barrel', () => {
  const expectedRepos = [
    'biomarkersRepository',
    'blogRepository',
    'configRepository',
    'conversationRepository',
    'converters',
    'documentsRepository',
    'inventoryRepository',
    'ivDripsRepository',
    'labelsRepository',
    'orderRepository',
    'patientRepository',
    'quotationRepository',
    'recommendationRepository',
    'userRepository',
    'wholesalerRepository',
    'appointmentRepository',
    'catalogRepository',
    'customerRepository',
    'emailCampaignRepository',
    'faqRepository',
    'prescriptionRepository',
    'adminOpsRepository',
    'categoriesRepository',
    'commercialAgreementsRepository',
    'doctorLeadsRepository',
    'importsRepository',
    'labResultsRepository',
    'navigationRepository',
    'productRepository',
    'protocolRepository',
    'supplementRepository',
    'supplierRepository',
    'uiDataRepository',
    'ultramanApiRepository',
    'workspaceDraftRepository',
    'workspaceSearchRepository',
  ];

  it('exports all 33 active client repositories as defined objects', () => {
    for (const name of expectedRepos) {
      expect(repos[name], `Missing repository export: ${name}`).toBeDefined();
      expect(typeof repos[name]).toBe('object');
    }
  });
});
