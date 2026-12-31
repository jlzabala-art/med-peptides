import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/payables/due-alerts?daysAhead=7
 * Returns overdue and upcoming payable bills across `payables_statements`,
 * deduplicated by canonical `billNumber` (preferring numeric Zoho `bill_id`).
 * Safe to invoke from Admin UI or a scheduled Cloud Scheduler job.
 */
export const GET = withApiHandler(
  async ({ req, db }) => {
    const url = new URL(req.url);
    const daysAhead = Math.min(Math.max(Number(url.searchParams.get('daysAhead')) || 7, 1), 60);

    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const cutoff = new Date(today.getTime() + daysAhead * 86400000);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    const statementsSnap = await db.collection('payables_statements').limit(25).get();
    const overdue = [];
    const dueSoon = [];

    for (const stmtDoc of statementsSnap.docs) {
      const stmt = stmtDoc.data() || {};
      const billsSnap = await stmtDoc.ref
        .collection('bills')
        .where('status', 'in', ['open', 'overdue', 'partially_paid'])
        .limit(100)
        .get();

      const deduped = new Map();
      for (const bDoc of billsSnap.docs) {
        const bill = { id: bDoc.id, ...bDoc.data() };
        const key = String(bill.billNumber || '').trim().toUpperCase() || bill.id;
        const prev = deduped.get(key);
        if (!prev || (/^\d+$/.test(bill.id) && !/^\d+$/.test(prev.id))) {
          deduped.set(key, bill);
        }
      }

      for (const bill of deduped.values()) {
        const balance = Number(bill.balance) > 0 ? Number(bill.balance) : Number(bill.total || 0);
        if (balance <= 0) continue;
        const dueDate = String(bill.dueDate || '').slice(0, 10);
        const item = {
          statementId: stmtDoc.id,
          vendorName: stmt.vendorName || stmtDoc.id,
          contactPerson: stmt.contactPerson || '',
          billId: bill.id,
          billNumber: bill.billNumber || bill.id,
          referenceNumber: bill.referenceNumber || '',
          date: bill.date || '',
          dueDate,
          balance,
          currency: bill.currency || stmt.currency || 'AED',
          status: bill.status || 'open',
        };
        if (dueDate && dueDate < todayStr) overdue.push(item);
        else if (dueDate && dueDate <= cutoffStr) dueSoon.push(item);
      }
    }

    overdue.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    dueSoon.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    return NextResponse.json({
      ok: true,
      checkedAt: today.toISOString(),
      today: todayStr,
      daysAhead,
      overdueCount: overdue.length,
      dueSoonCount: dueSoon.length,
      overdue,
      dueSoon,
    });
  },
  { auth: 'admin', requireDb: true }
);
