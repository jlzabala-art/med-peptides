/**
 * entityInspector.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure URL parser/serializer & RBAC guard for Atlas OS Universal Entity Inspector.
 * Supports `?inspect=type:id` across any module without losing filter/scroll context.
 */

export const INSPECTABLE_ENTITY_TYPES = Object.freeze([
  'product',
  'supplier',
  'supplier_quotation',
  'protocol',
]);

export const ADMIN_ONLY_ENTITY_TYPES = new Set([
  'supplier',
  'supplier_quotation',
]);

export function parseInspectParam(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx <= 0) return null;
  const type = trimmed.slice(0, colonIdx).toLowerCase().trim();
  const id = trimmed.slice(colonIdx + 1).trim();
  if (!id || !INSPECTABLE_ENTITY_TYPES.includes(type)) return null;
  return { type, id };
}

export function formatInspectParam(type, id) {
  const cleanType = String(type || '').toLowerCase().trim();
  const cleanId = String(id || '').trim();
  if (!cleanId || !INSPECTABLE_ENTITY_TYPES.includes(cleanType)) return '';
  return `${cleanType}:${cleanId}`;
}

/**
 * Golden Rule #73 Confidentiality Enforcement:
 * Suppliers and supplier quotations are strictly admin-only.
 */
export function canInspectEntityType(type, { isAdmin = false } = {}) {
  const cleanType = String(type || '').toLowerCase().trim();
  if (!INSPECTABLE_ENTITY_TYPES.includes(cleanType)) return false;
  if (ADMIN_ONLY_ENTITY_TYPES.has(cleanType)) return Boolean(isAdmin);
  return true;
}
