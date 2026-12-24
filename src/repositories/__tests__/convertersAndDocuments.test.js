import { describe, it, expect } from 'vitest';
import {
  productConverter,
  patientConverter,
  prescriptionConverter,
  orderConverter,
  quotationConverter,
  protocolConverter,
  customerConverter,
} from '../converters';
import { documentsRepository } from '../documentsRepository';

describe('Canonical Firestore Zod converters', () => {
  const all = [
    ['productConverter', productConverter],
    ['patientConverter', patientConverter],
    ['prescriptionConverter', prescriptionConverter],
    ['orderConverter', orderConverter],
    ['quotationConverter', quotationConverter],
    ['protocolConverter', protocolConverter],
    ['customerConverter', customerConverter],
  ];

  it.each(all)('%s normalizes timestamps and attaches snapshot id on fromFirestore', (_name, conv) => {
    const fakeDate = new Date('2026-01-15T10:00:00.000Z');
    const result = conv.fromFirestore({
      id: 'doc-123',
      data: () => ({
        name: 'Test Record',
        createdAt: { toDate: () => fakeDate },
        updatedAt: { seconds: 1736935200 },
      }),
    });

    expect(result.id).toBe('doc-123');
    expect(result.createdAt).toBe('2026-01-15T10:00:00.000Z');
    expect(typeof result.updatedAt).toBe('string');
  });

  it('toFirestore preserves payload safely with strictWrite: false', () => {
    const payload = { customLegacyField: 'ok' };
    expect(productConverter.toFirestore(payload)).toEqual(payload);
  });
});

describe('documentsRepository contract', () => {
  it('exposes bounded CRUD methods and non-throwing cache invalidator', () => {
    for (const fn of [
      'invalidateDocumentsCache',
      'getDocumentById',
      'listDocumentsByEntity',
      'createDocumentRecord',
      'updateDocumentRecord',
      'deleteDocumentRecord',
    ]) {
      expect(typeof documentsRepository[fn]).toBe('function');
    }
    expect(() => documentsRepository.invalidateDocumentsCache()).not.toThrow();
    expect(() => documentsRepository.invalidateDocumentsCache('entity-1')).not.toThrow();
  });
});
