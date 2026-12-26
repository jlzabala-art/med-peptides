'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  customerRepository,
  documentsRepository,
  quotationRepository,
  supplierRepository,
} from '@/repositories';

const TEN_MIN = 10 * 60 * 1000;
const TWO_MIN = 2 * 60 * 1000;
const ONE_MIN = 60 * 1000;

export function useQuoteApprovalQuery(quoteId) {
  return useQuery({
    queryKey: ['b2b', 'quoteApproval', quoteId],
    queryFn: () => quotationRepository.getQuoteApproval(quoteId),
    enabled: Boolean(quoteId),
    staleTime: TWO_MIN,
  });
}

export function useMarkQuoteSentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => quotationRepository.markQuoteSent(payload),
    onSuccess: (updated, vars) => {
      if (vars?.quoteId && updated) {
        qc.setQueryData(['b2b', 'quoteApproval', vars.quoteId], updated);
      }
      if (vars?.quoteId) {
        qc.invalidateQueries({ queryKey: ['b2b', 'quoteApproval', vars.quoteId] });
      }
    },
  });
}

export function useInboundQuoteInboxQuery(enabled = true) {
  return useQuery({
    queryKey: ['b2b', 'inboundQuoteInbox'],
    queryFn: () => quotationRepository.listInboundQuoteInbox(),
    enabled: Boolean(enabled),
    staleTime: ONE_MIN,
  });
}

export function useSubmitInboundQuoteEmailMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => quotationRepository.submitInboundQuoteEmail(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['b2b', 'inboundQuoteInbox'] });
    },
  });
}

export function useResolveInboundQuoteInboxMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => quotationRepository.resolveInboundQuoteInboxItem(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['b2b', 'inboundQuoteInbox'] });
    },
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
