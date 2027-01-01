/**
 * serverValidation.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared Zod validation helper for server-side repositories.
 */
import { z } from 'zod';

/**
 * Validates `data` against a Zod schema. Throws a clear error with the
 * failing field paths when invalid (keeps callers fail-fast without leaking PII).
 */
export function parseRepoPayload(schema, data, context = 'repository') {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    const err = new Error(`[${context}] Invalid payload: ${issues}`);
    err.status = 400;
    err.validationIssues = result.error.issues;
    throw err;
  }
  return result.data;
}

/**
 * Non-throwing variant for read/legacy normalization paths.
 */
export function safeParseRepoPayload(schema, data) {
  return schema.safeParse(data);
}

export const nonEmptyString = (max = 500) => z.string().trim().min(1).max(max);
export const optionalNullableString = (max = 1000) =>
  z.string().max(max).nullable().optional();
