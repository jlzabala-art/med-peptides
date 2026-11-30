"use server";

import { adminDb } from '../lib/firebaseAdmin';
import { unstable_cache, revalidateTag } from 'next/cache';
import {
  aggregateOrdersMetrics,
  aggregateQuotationsMetrics,
  resolveUserDisplayName,
} from '../utils/dashboardMetricsHelpers.js';

function getCutoffMs(dateRange) {
  if (!dateRange || dateRange === 'all') return null;
  const days = dateRange === '7d' ? 7 : dateRange === '90d' ? 90 : 30;
  return Date.now() - days * 86400000;
}

async function safeCount(queryRef, fallback = 0) {
  try {
    const snap = await queryRef.count().get();
    return snap.data().count || 0;
  } catch (err) {
    console.warn('[dashboardActions] safeCount fallback:', err.message);
    return fallback;
  }
}

async function fetchMetricsFromFirebase(dateRange = '30d') {
  const startedAt = Date.now();
  if (!adminDb) {
    return {
      metrics: null,
      globalMetrics: null,
      priorities: [],
      recentRegistrations: [],
      meta: { dateRange, syncedAt: new Date().toISOString(), serverLatencyMs: 0 },
    };
  }

  const cutoffMs = getCutoffMs(dateRange);

  const [
    usersCount,
    activePatientsCount,
    pendingApprovalsCount,
    rfqsCount,
    protocolsCount,
    pendingPrescriptionsCount,
    refillsDueCount,
    publishedProductsCount,
    activeSuppliersCount,
    ordersSnap,
    quotationsSnap,
    recentUsersSnap,
  ] = await Promise.all([
    safeCount(adminDb.collection('users')),
    safeCount(adminDb.collection('users').where('role', '==', 'patient')),
    safeCount(adminDb.collection('users').where('approved', '==', false).where('role', '!=', 'admin')),
    safeCount(adminDb.collection('purchase_rfqs')),
    safeCount(adminDb.collection('protocols')),
    safeCount(adminDb.collection('prescriptions').where('status', 'in', ['draft', 'pending', 'review_required'])),
    safeCount(adminDb.collection('prescriptions').where('refillRequested', '==', true)),
    safeCount(adminDb.collection('products').where('status', '==', 'published')),
    safeCount(adminDb.collection('suppliers')),
    adminDb.collection('orders').limit(500).get().catch(() => ({ docs: [] })),
    adminDb.collection('quotations').limit(300).get().catch(() => ({ docs: [] })),
    adminDb.collection('users').orderBy('createdAt', 'desc').limit(6).get().catch(() => ({ docs: [] })),
  ]);

  const orderDocs = (ordersSnap.docs || []).map((d) => d.data());
  const quotationDocs = (quotationsSnap.docs || []).map((d) => d.data());

  const ordersAgg = aggregateOrdersMetrics(orderDocs, cutoffMs);
  const quotationsAgg = aggregateQuotationsMetrics(quotationDocs, cutoffMs);

  const sharedCounts = {
    openOrders: ordersAgg.openOrdersCount,
    pendingApprovals: pendingApprovalsCount,
    openRFQs: rfqsCount,
    activeUsersCount: usersCount,
    activePatients: activePatientsCount,
    activeProtocols: protocolsCount,
    pendingPrescriptions: pendingPrescriptionsCount,
    dueFollowUps: refillsDueCount,
    publishedProducts: publishedProductsCount,
    activeSuppliers: activeSuppliersCount,
  };

  // Period-accurate metrics (no silent All-Time fallback when period volume is small!)
  const metrics = {
    ...sharedCounts,
    revenue: ordersAgg.period.revenueAed,
    ordersInPeriod: ordersAgg.period.ordersCount,
    pricedOrdersInPeriod: ordersAgg.period.pricedOrdersCount,
    hasCostData: ordersAgg.period.hasCostData,
    grossProfit: ordersAgg.period.grossProfitAed,
    pipelineValue: quotationsAgg.period.pipelineValueAed,
    openQuotations: quotationsAgg.period.openQuotationsCount,
  };

  // Explicit Global DB / All-Time metrics for Rule #22 Scope Switcher
  const globalMetrics = {
    ...sharedCounts,
    revenue: ordersAgg.allTime.revenueAed,
    ordersInPeriod: ordersAgg.allTime.ordersCount,
    pricedOrdersInPeriod: ordersAgg.allTime.pricedOrdersCount,
    hasCostData: ordersAgg.allTime.hasCostData,
    grossProfit: ordersAgg.allTime.grossProfitAed,
    pipelineValue: quotationsAgg.allTime.pipelineValueAed,
    openQuotations: quotationsAgg.allTime.openQuotationsCount,
  };

  const priorities = [];
  let pId = 1;
  if (pendingPrescriptionsCount > 0) {
    priorities.push({
      id: pId++,
      text: `${pendingPrescriptionsCount} prescriptions awaiting review`,
      type: 'prescription',
      priority: 'critical',
      link: '/admin/prescriptions',
      detail: `${pendingPrescriptionsCount} clinical prescriptions are pending review and approval.`,
    });
  }
  if (rfqsCount > 0) {
    priorities.push({
      id: pId++,
      text: `${rfqsCount} RFQs require attention`,
      type: 'rfq',
      priority: 'critical',
      link: '/admin/rfq',
      detail: `${rfqsCount} purchasing requests for quotation are open.`,
    });
  }
  if (pendingApprovalsCount > 0) {
    priorities.push({
      id: pId++,
      text: `${pendingApprovalsCount} users pending approval`,
      type: 'approval',
      priority: 'high',
      link: '/admin/users',
      detail: `${pendingApprovalsCount} registered accounts are awaiting verification.`,
    });
  }
  if (ordersAgg.openOrdersCount > 0) {
    priorities.push({
      id: pId++,
      text: `${ordersAgg.openOrdersCount} open orders require processing`,
      type: 'order',
      priority: 'high',
      link: '/admin/orders',
      detail: `${ordersAgg.openOrdersCount} orders are currently pending, processing, or in transit.`,
    });
  }
  if (refillsDueCount > 0) {
    priorities.push({
      id: pId,
      text: `${refillsDueCount} prescription refill requests`,
      type: 'refill',
      priority: 'high',
      link: '/admin/prescriptions',
      detail: `${refillsDueCount} patients or clinics requested a prescription refill.`,
    });
  }

  const recentRegistrations = (recentUsersSnap.docs || []).map((d) => {
    const data = d.data();
    const cleaned = {
      id: d.id,
      resolvedDisplayName: resolveUserDisplayName(data),
    };
    for (const [key, val] of Object.entries(data)) {
      if (val && typeof val.toDate === 'function') {
        cleaned[key] = val.toDate().toISOString();
      } else {
        cleaned[key] = val;
      }
    }
    return cleaned;
  });

  const serverLatencyMs = Math.max(1, Date.now() - startedAt);

  return {
    metrics,
    globalMetrics,
    priorities,
    recentRegistrations,
    meta: {
      dateRange,
      syncedAt: new Date().toISOString(),
      serverLatencyMs,
    },
  };
}

const getCachedDashboardMetrics = unstable_cache(
  async (dateRange = '30d') => {
    return await fetchMetricsFromFirebase(dateRange);
  },
  ['admin-dashboard-metrics-v3'],
  { revalidate: 60, tags: ['admin-dashboard'] }
);

export async function fetchDashboardMetricsAction(dateRange = '30d') {
  try {
    return await getCachedDashboardMetrics(dateRange);
  } catch (error) {
    console.error('Error fetching dashboard metrics securely:', error);
    return {
      metrics: null,
      globalMetrics: null,
      priorities: [],
      recentRegistrations: [],
      meta: { dateRange, syncedAt: new Date().toISOString(), serverLatencyMs: 0 },
    };
  }
}

export async function refreshDashboardMetricsAction(dateRange = '30d') {
  try {
    revalidateTag('admin-dashboard');
    return await fetchMetricsFromFirebase(dateRange);
  } catch (error) {
    console.error('Error refreshing dashboard metrics:', error);
    return {
      metrics: null,
      globalMetrics: null,
      priorities: [],
      recentRegistrations: [],
      meta: { dateRange, syncedAt: new Date().toISOString(), serverLatencyMs: 0 },
    };
  }
}
