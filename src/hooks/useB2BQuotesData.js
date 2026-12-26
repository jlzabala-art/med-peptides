'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  customerRepository,
  documentsRepository,
  quotationRepository,
  supplierRepository,
} from '@/repositories';

const TEN_MIN = 10 * 60 * 1000;
const TWO_MIN = 2 * 60 * 1000;

export function useQuoteApprovalQuery(quoteId) {
  return useQuery({
    queryKey: ['b2b', 'quoteApproval', quoteId],
    queryFn: () => quotationRepository.getQuoteApproval(quoteId),
    enabled: Boolean(quoteId),
    staleTime: TWO_MIN,
  });
}

export function useLinkedSupplierRfqsQuery(sourceQuoteId, enabled = false) {
  return useQuery({
    queryKey: ['b2b', 'supplierRfqs', sourceQuoteId],
    queryFn: () => quotationRepository.listSupplierQuotationsBySourceQuote(sourceQuoteId, 20),
    enabled: Boolean(enabled && sourceQuoteId),
    staleTime: TWO_MIN,
  });
}

export function useActiveSuppliersQuery(enabled = false) {
  return useQuery({
    queryKey: ['b2b', 'activeSuppliers'],
    queryFn: () => supplierRepository.listActiveSuppliers({ limitCount: 50 }),
    enabled: Boolean(enabled),
    staleTime: TEN_MIN,
  });
}

export function useB2BCustomerProfileQuery(customerId = 'bioblend-compounding-pharmacy', enabled = true) {
  return useQuery({
    queryKey: ['b2b', 'customerProfile', customerId],
    queryFn: () => customerRepository.getCustomerById(customerId),
    enabled: Boolean(customerId) && Boolean(enabled),
    staleTime: TEN_MIN,
  });
}

export function useEntityDocumentCountsQuery(maxLimit = 100) {
  return useQuery({
    queryKey: ['b2b', 'docCounts', maxLimit],
    queryFn: async () => {
      const docs = await documentsRepository.listDocumentsByEntity({ maxLimit });
      const counts = {};
      (Array.isArray(docs) ? docs : []).forEach((d) => {
        if (!d?.entityId) return;
        counts[d.entityId] = (counts[d.entityId] || 0) + 1;
      });
      return counts;
    },
    staleTime: TEN_MIN,
  });
}

export function useInvalidateB2BQuotes() {
  const qc = useQueryClient();
  return {
    invalidateQuoteApproval: (quoteId) =>
      qc.invalidateQueries({ queryKey: ['b2b', 'quoteApproval', quoteId] }),
    invalidateSupplierRfqs: (sourceQuoteId) =>
      qc.invalidateQueries({ queryKey: ['b2b', 'supplierRfqs', sourceQuoteId] }),
    invalidateActiveSuppliers: () =>
      qc.invalidateQueries({ queryKey: ['b2b', 'activeSuppliers'] }),
  };
}
