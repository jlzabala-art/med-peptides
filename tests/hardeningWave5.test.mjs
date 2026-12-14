import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, resetRateLimitStore } from '../src/lib/api/rateLimit.js';
import { scrubSensitiveFields } from '../src/lib/observability/reportError.js';
import { withApiHandler } from '../src/lib/api/withApiHandler.js';

test('checkRateLimit allows requests up to limit and blocks overflow with Retry-After', () => {
  resetRateLimitStore();
  const r1 = checkRateLimit('test-ip-1', { limit: 2, windowMs: 10_000 });
  const r2 = checkRateLimit('test-ip-1', { limit: 2, windowMs: 10_000 });
  const r3 = checkRateLimit('test-ip-1', { limit: 2, windowMs: 10_000 });

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSec >= 1);
  assert.ok(r3.headers['Retry-After']);
});

test('scrubSensitiveFields redacts PII and credentials while preserving operational metadata', () => {
  const scrubbed = scrubSensitiveFields({
    requestId: 'req-123',
    route: '/api/fhir/export',
    email: 'patient@example.com',
    phone: '+34600112233',
    authorization: 'Bearer secret-jwt',
    nested: { apiKey: 'AIza123', status: 'approved' },
  });

  assert.equal(scrubbed.requestId, 'req-123');
  assert.equal(scrubbed.route, '/api/fhir/export');
  assert.equal(scrubbed.email, '[REDACTED]');
  assert.equal(scrubbed.phone, '[REDACTED]');
  assert.equal(scrubbed.authorization, '[REDACTED]');
  assert.equal(scrubbed.nested.apiKey, '[REDACTED]');
  assert.equal(scrubbed.nested.status, 'approved');
});

test('withApiHandler returns 429 when rateLimit is exceeded', async () => {
  resetRateLimitStore();
  const handler = withApiHandler(
    async () => ({ ok: true }),
    {
      auth: 'public',
      rateLimit: { limit: 1, windowMs: 60_000, keyPrefix: 'test-429' },
      deps: {
        isAdminServerSession: async () => false,
        resolveSessionUser: async () => null,
        getDb: async () => ({}),
      },
    }
  );

  const req1 = new Request('http://localhost/api/test', {
    headers: { 'x-forwarded-for': '203.0.113.9' },
  });
  const res1 = await handler(req1);
  assert.equal(res1.status, 200);

  const req2 = new Request('http://localhost/api/test', {
    headers: { 'x-forwarded-for': '203.0.113.9' },
  });
  const res2 = await handler(req2);
  assert.equal(res2.status, 429);
});
