import { describe, it, expect } from 'vitest';
import * as repos from '../index';

describe('Core repositories contract (Golden Rule #2)', () => {
  const coreInvalidators = [
    ['productRepository', 'invalidateProductsCache'],
    ['userRepository', 'invalidateUsersCache'],
    ['prescriptionRepository', 'invalidatePrescriptionCache'],
    ['protocolRepository', 'invalidateProtocolCache'],
    ['orderRepository', 'invalidateOrderCache'],
    ['patientRepository', 'invalidatePatientCache'],
    ['quotationRepository', 'invalidateQuotationCache'],
    ['supplierRepository', 'invalidateSupplierCache'],
    ['wholesalerRepository', 'invalidateWholesalerCache'],
    ['conversationRepository', 'invalidateConversationCache'],
  ];

  it.each(coreInvalidators)('%s exposes working %s()', (repoName, fnName) => {
    const repo = repos[repoName];
    expect(repo, `Missing repo ${repoName}`).toBeDefined();
    expect(typeof repo[fnName], `Missing ${repoName}.${fnName}`).toBe('function');
    expect(() => repo[fnName]()).not.toThrow();
  });

  it('uiDataRepository exposes bounded helpers and core Firestore primitives', () => {
    const ui = repos.uiDataRepository;
    for (const fn of [
      'getDocByPath',
      'setDocByPath',
      'updateDocByPath',
      'deleteDocByPath',
      'createDocInCollection',
      'listCollectionBounded',
      'subscribeCollectionBounded',
      'deleteField',
      'runTransaction',
      'Timestamp',
    ]) {
      expect(ui[fn], `Missing uiDataRepository.${fn}`).toBeDefined();
    }
  });

  it('quotationRepository exposes getQuoteApproval and approveQuote helpers', () => {
    expect(typeof repos.quotationRepository.getQuoteApproval).toBe('function');
    expect(typeof repos.quotationRepository.approveQuote).toBe('function');
  });
});
