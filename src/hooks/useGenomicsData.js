'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { buildDnaReportViewModel } from '@/lib/genomics/buildDnaReportViewModel';

const TEN_MIN = 10 * 60 * 1000;

/**
 * Shared React Query hook for Online DNA portals (`/patient/dna-report`, `/nutritionist/[slug]`).
 * Reads from the canonical API endpoint (which delegates to Firestore / genomicsRepository).
 */
export function useGenomicReportQuery(sampleId, enabled = true) {
  return useQuery({
    queryKey: ['genomics', 'report', sampleId],
    queryFn: async () => {
      const res = await fetch(`/api/genomics/patient-state?sample=${encodeURIComponent(sampleId)}`);
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || json?.report || json || null;
    },
    enabled: Boolean(sampleId) && Boolean(enabled),
    staleTime: TEN_MIN,
  });
}

/**
 * Memoized ViewModel hook ensuring Online UI and PDF generators share identical V1/V2 rules.
 */
export function useDnaReportViewModel(report, { version = 'v2', audience = 'patient', lang = 'en' } = {}) {
  return useMemo(
    () => buildDnaReportViewModel(report || {}, { version, audience, lang }),
    [report, version, audience, lang]
  );
}
