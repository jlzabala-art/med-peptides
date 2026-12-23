import { describe, it, expect } from 'vitest';
import {
  buildLabelsThroughputSeries,
  buildLabelsQueueBreakdown,
  parsePrescriptionTimestamp,
} from '@/app/labels/utils/throughputStats';
import { parseComparisonItems } from '@/components/diagnostic/ClinicalComparisonChart';

describe('throughputStats helpers', () => {
  it('parses Date, Firestore-like {seconds}, ISO string, and ms timestamps', () => {
    const d = new Date('2026-12-18T10:00:00.000Z');
    expect(parsePrescriptionTimestamp(d)?.getTime()).toBe(d.getTime());
    expect(parsePrescriptionTimestamp({ seconds: Math.floor(d.getTime() / 1000) })?.getTime()).toBe(
      Math.floor(d.getTime() / 1000) * 1000
    );
    expect(parsePrescriptionTimestamp('2026-12-18T10:00:00.000Z')?.getTime()).toBe(d.getTime());
    expect(parsePrescriptionTimestamp(null)).toBeNull();
  });

  it('builds stacked daily throughput series for printed vs unprinted prescriptions', () => {
    const now = new Date('2026-12-18T12:00:00.000Z');
    const items = [
      { id: '1', printedAt: '2026-12-18T09:00:00.000Z' },
      { id: '2', labelPrinted: true, createdAt: '2026-12-17T09:00:00.000Z' },
      { id: '3', createdAt: '2026-12-18T08:00:00.000Z' },
      { id: '4', createdAt: '2026-10-01T08:00:00.000Z' }, // outside 7d window
    ];

    const res = buildLabelsThroughputSeries(items, 7, now);
    expect(res.dayKeys).toHaveLength(7);
    expect(res.labels).toHaveLength(7);
    expect(res.printed.reduce((a, b) => a + b, 0)).toBe(2);
    expect(res.unprinted.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it('computes queue breakdown from prescriptions or tabCounts fallback', () => {
    const breakdown = buildLabelsQueueBreakdown([
      { status: 'approved', printedAt: '2026-12-18T10:00:00Z' },
      { status: 'approved' },
      { status: 'pending' },
    ]);
    expect(breakdown).toEqual([
      { name: 'Printed', value: 1, color: '#16a34a' },
      { name: 'Unprinted', value: 1, color: '#d97706' },
      { name: 'Pending Approval', value: 1, color: '#1a73e8' },
    ]);

    const fallback = buildLabelsQueueBreakdown([], { printed: 12, unprinted: 5 });
    expect(fallback[0].value).toBe(12);
    expect(fallback[1].value).toBe(5);
  });
});

describe('parseComparisonItems', () => {
  it('parses compact pipe format with optional highlight flag', () => {
    const parsed = parseComparisonItems('BPC-157:4.5:*|TB-500:72|GHK-Cu:1.0:true');
    expect(parsed).toEqual([
      { label: 'BPC-157', value: 4.5, highlight: true },
      { label: 'TB-500', value: 72, highlight: false },
      { label: 'GHK-Cu', value: 1, highlight: true },
    ]);
  });

  it('parses JSON array string and ignores invalid entries', () => {
    const parsed = parseComparisonItems('[{"label":"GLP-1","value":168,"highlight":true},{"label":"Bad","value":"NaN"}]');
    expect(parsed).toEqual([{ label: 'GLP-1', value: 168, highlight: true }]);
  });
});
