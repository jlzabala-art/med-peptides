import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {
  aggregateOrdersMetrics,
  aggregateQuotationsMetrics,
  convertAmountToAed,
  parseFirestoreTimestampMs,
  resolveUserDisplayName,
} from '../src/utils/dashboardMetricsHelpers.js';

test('parseFirestoreTimestampMs & convertAmountToAed handle mixed Firestore types and currencies cleanly', () => {
  assert.equal(parseFirestoreTimestampMs({ _seconds: 1796000000 }), 1796000000 * 1000);
  assert.equal(parseFirestoreTimestampMs('2026-11-25T10:00:00.000Z'), Date.parse('2026-11-25T10:00:00.000Z'));

  assert.equal(convertAmountToAed(100, 'AED'), 100);
  assert.equal(convertAmountToAed(100, 'USD'), 367.25);
});

test('aggregateOrdersMetrics keeps period scope honest (never silent All-Time fallback) and flags missing costTotal', () => {
  const now = Date.parse('2026-11-30T10:00:00.000Z');
  const cutoff30d = now - 30 * 86400000;

  const orders = [
    // Old USD order (should NOT enter 30d revenue!)
    { status: 'delivered', createdAt: { _seconds: Math.floor((now - 90 * 86400000) / 1000) }, total: 1000, currency: 'USD' },
    // Recent AED order without costTotal
    { status: 'pending', createdAt: '2026-11-25T10:00:00.000Z', total: 500, currency: 'AED' },
    // Cancelled order (excluded from everything)
    { status: 'cancelled', createdAt: '2026-11-29T10:00:00.000Z', total: 9999, currency: 'AED' },
  ];

  const agg = aggregateOrdersMetrics(orders, cutoff30d);
  assert.equal(agg.period.revenueAed, 500);
  assert.equal(agg.period.ordersCount, 1);
  assert.equal(agg.allTime.revenueAed, 500 + 3673); // 1000 * 3.6725 = 3672.5 + 500 = 4172.5 -> 4173
  assert.equal(agg.allTime.ordersCount, 2);
  assert.equal(agg.openOrdersCount, 1);
  assert.equal(agg.period.hasCostData, false);
  assert.equal(agg.period.grossProfitAed, null);

  // When costTotal is stored on an order, grossProfitAed is computed
  const withCost = aggregateOrdersMetrics([
    { status: 'delivered', createdAt: '2026-11-25T10:00:00.000Z', total: 1000, costTotal: 600, currency: 'AED' },
  ], cutoff30d);
  assert.equal(withCost.period.hasCostData, true);
  assert.equal(withCost.period.grossProfitAed, 400);
});

test('aggregateQuotationsMetrics computes open pipeline across period vs allTime', () => {
  const now = Date.parse('2026-11-30T10:00:00.000Z');
  const cutoff30d = now - 30 * 86400000;
  const quotes = [
    { status: 'sent', createdAt: '2026-11-28T10:00:00.000Z', grandTotal: 100, currency: 'USD' },
    { status: 'draft', createdAt: '2026-08-01T10:00:00.000Z', grandTotal: 200, currency: 'AED' },
  ];
  const agg = aggregateQuotationsMetrics(quotes, cutoff30d);
  assert.equal(agg.period.openQuotationsCount, 1);
  assert.equal(agg.period.pipelineValueAed, 367);
  assert.equal(agg.allTime.openQuotationsCount, 2);
  assert.equal(agg.allTime.pipelineValueAed, 567);
});

test('resolveUserDisplayName prevents false Unnamed Account when name/displayName exists', () => {
  assert.equal(resolveUserDisplayName({ name: 'Dr. Wajdi Albonji', email: undefined }), 'Dr. Wajdi Albonji');
  assert.equal(resolveUserDisplayName({ firstName: 'Rafael', lastName: 'Miranda' }), 'Rafael Miranda');
  assert.equal(resolveUserDisplayName({}), 'Unnamed Account');
});

test('PortalLayout removes colliding TopBar portal links and duplicate Atlas AI button', () => {
  const portalLayoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/PortalLayout.jsx'),
    'utf8'
  );
  assert.equal(portalLayoutSrc.includes('<PortalContextSwitcher'), false);
  assert.equal(portalLayoutSrc.includes('<PublicPortalsTopBarMenu'), false);
  assert.equal(portalLayoutSrc.includes('portal-header-sparkles-btn'), false);
});
