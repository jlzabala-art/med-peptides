/**
 * Pure telemetry helpers for Labels Studio Queue Throughput & SLA strip.
 */

export function parsePrescriptionTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    const d = new Date(value.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number') {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function toDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildLabelsThroughputSeries(prescriptions = [], days = 14, now = new Date()) {
  const safeDays = Math.max(1, Math.min(90, Number(days) || 14));
  const end = new Date(now);
  end.setHours(0, 0, 0, 0);

  const dayKeys = [];
  const labels = [];
  const printedMap = new Map();
  const unprintedMap = new Map();

  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = toDayKey(d);
    dayKeys.push(key);
    labels.push(key.slice(5)); // MM-DD
    printedMap.set(key, 0);
    unprintedMap.set(key, 0);
  }

  for (const rx of Array.isArray(prescriptions) ? prescriptions : []) {
    if (!rx || typeof rx !== 'object') continue;
    const isPrinted = Boolean(rx.printedAt || rx.labelPrinted || rx.printStatus === 'printed');
    const ts =
      parsePrescriptionTimestamp(rx.printedAt) ||
      parsePrescriptionTimestamp(rx.createdAt) ||
      parsePrescriptionTimestamp(rx.importedAt) ||
      parsePrescriptionTimestamp(rx.updatedAt);
    if (!ts) continue;

    const key = toDayKey(ts);
    if (!printedMap.has(key)) continue;

    if (isPrinted) {
      printedMap.set(key, printedMap.get(key) + 1);
    } else {
      unprintedMap.set(key, unprintedMap.get(key) + 1);
    }
  }

  return {
    dayKeys,
    labels,
    printed: dayKeys.map((k) => printedMap.get(k) || 0),
    unprinted: dayKeys.map((k) => unprintedMap.get(k) || 0),
  };
}

export function buildLabelsQueueBreakdown(prescriptions = [], tabCounts = null) {
  let printed = 0;
  let unprinted = 0;
  let pendingApproval = 0;

  const list = Array.isArray(prescriptions) ? prescriptions : [];
  for (const rx of list) {
    if (!rx || typeof rx !== 'object') continue;
    const status = String(rx.status || '').toLowerCase();
    const isPrinted = Boolean(rx.printedAt || rx.labelPrinted || rx.printStatus === 'printed');
    if (status === 'pending' || status === 'draft') {
      pendingApproval += 1;
    } else if (isPrinted) {
      printed += 1;
    } else {
      unprinted += 1;
    }
  }

  if (list.length === 0 && tabCounts && typeof tabCounts === 'object') {
    printed = Number(tabCounts.printed || 0);
    unprinted = Number(tabCounts.unprinted || 0);
  }

  return [
    { name: 'Printed', value: printed, color: '#16a34a' },
    { name: 'Unprinted', value: unprinted, color: '#d97706' },
    { name: 'Pending Approval', value: pendingApproval, color: '#1a73e8' },
  ];
}
