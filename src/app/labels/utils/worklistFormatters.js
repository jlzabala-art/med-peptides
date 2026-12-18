/**
 * Pure formatting helpers for Prescriptions & Label Studio worklist rows.
 */

export function formatWorklistDate(val, locale = 'en-US') {
  if (!val) return '—';
  let d = null;
  if (val instanceof Date) {
    d = val;
  } else if (typeof val === 'object' && (val.seconds !== undefined || val._seconds !== undefined)) {
    const sec = Number(val.seconds ?? val._seconds);
    if (Number.isFinite(sec)) d = new Date(sec * 1000);
  } else {
    d = new Date(val);
  }
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
}

export function resolveWorklistStatusMeta(row = {}, isEs = false) {
  const raw = String(row.approvalStatus || row.status || row.state || 'pending').toLowerCase().trim();
  if (raw === 'approved' || raw === 'completed' || raw === 'active') {
    return { status: 'approved', label: isEs ? 'Aprobada' : 'Approved' };
  }
  if (raw === 'cancelled' || raw === 'rejected') {
    return { status: 'cancelled', label: isEs ? 'Cancelada' : 'Cancelled' };
  }
  if (raw === 'processing' || raw === 'in_progress') {
    return { status: 'processing', label: isEs ? 'En proceso' : 'Processing' };
  }
  return { status: 'pending', label: isEs ? 'Pendiente' : 'Pending' };
}
