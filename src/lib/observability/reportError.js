const SENSITIVE_KEY_RE = /password|token|secret|authorization|cookie|apikey|api_key|email|phone/i;

/**
 * Recursively redacts sensitive PII/credential fields before logging.
 */
export function scrubSensitiveFields(value, depth = 0) {
  if (depth > 5) return '[TRUNCATED]';
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => scrubSensitiveFields(item, depth + 1));
  }

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = scrubSensitiveFields(val, depth + 1);
    }
  }
  return out;
}

/**
 * Emits structured Cloud Logging JSON (automatically indexed by Cloud Run & GCP Error Reporting).
 */
export function reportError(error, context = {}) {
  const errObj = error instanceof Error ? error : new Error(String(error || 'Unknown error'));
  const entry = {
    severity: 'ERROR',
    timestamp: new Date().toISOString(),
    message: errObj.message,
    stack: errObj.stack,
    context: scrubSensitiveFields(context),
  };

  console.error(JSON.stringify(entry));
  return entry;
}
