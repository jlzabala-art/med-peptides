/**
 * src/repositories/payablesRepository.js
 * Bounded client data-access wrapper for tokenized B2B payables statements & OTP verification.
 */
import { invalidateCache } from '../lib/cache';

export function invalidatePayablesCache(token = null) {
  invalidateCache(token ? `payables_${token}` : 'payables_');
}

export async function fetchPayablesStatement(token, { email = '', isQuicklinkVerified = false, forceRefresh = false } = {}) {
  const qParams = new URLSearchParams();
  if (email) qParams.set('email', email);
  if (isQuicklinkVerified) qParams.set('quicklink', 'verified');
  if (forceRefresh) qParams.set('refresh', 'true');
  const url = `/api/payables/${encodeURIComponent(token)}${qParams.toString() ? `?${qParams.toString()}` : ''}`;
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error || 'Failed to load payables statement');
  return json;
}

export async function requestPayablesOtp(token, email) {
  const res = await fetch(`/api/payables/${encodeURIComponent(token)}/otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return { status: res.status, ok: res.ok, json: await res.json().catch(() => ({})) };
}

export async function verifyPayablesOtp(token, email, code) {
  const res = await fetch(`/api/payables/${encodeURIComponent(token)}/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  return { status: res.status, ok: res.ok, json: await res.json().catch(() => ({})) };
}

export const payablesRepository = {
  invalidatePayablesCache,
  fetchPayablesStatement,
  requestPayablesOtp,
  verifyPayablesOtp,
};

export default payablesRepository;
