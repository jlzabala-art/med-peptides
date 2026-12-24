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

  it('quotationRepository exposes sourcing cycle helpers and converters', () => {
    for (const fn of [
      'getQuoteApproval',
      'approveQuote',
      'requestSupplierQuote',
      'listSupplierQuotationsBySourceQuote',
      'publishClientQuoteFromSupplier',
      'convertApprovedQuoteToSupplierPO',
    ]) {
      expect(typeof repos.quotationRepository[fn], `Missing quotationRepository.${fn}`).toBe('function');
    }
    expect(repos.quotationRepository.supplierQuotationConverter).toBeDefined();
    expect(repos.quotationRepository.quotationApprovalConverter).toBeDefined();
  });

  it('supplierRepository exposes portal and active supplier helpers', () => {
    for (const fn of [
      'listActiveSuppliers',
      'updateSupplierPortalChecklist',
      'submitSupplierQuoteResponse',
    ]) {
      expect(typeof repos.supplierRepository[fn], `Missing supplierRepository.${fn}`).toBe('function');
    }
  });
});
