import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import {
  findWholesalerIdByZohoVendorId,
  upsertWholesalerBill,
  listWholesalerBillDocs,
  updatePayableStatementSummary,
} from '@/repositories/zohoBooksWebhookRepository.server';

/**
 * POST /api/webhooks/zoho-books-bills
 * ─────────────────────────────────────────────────────────────────────────────
 * Real-time webhook listener for Zoho Books:
 * - Bill Created / Updated
 * - Bill Paid / Payment Made
 *
 * Keeps the public statement and internal ledger synchronized automatically.
 */
export async function POST(request) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const contentType = request.headers.get('content-type') || '';
    let payload = {};

    if (contentType.includes('application/json')) {
      payload = await request.json();
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        try {
          payload[key] = JSON.parse(value);
        } catch {
          payload[key] = value;
        }
      });
    } else {
      payload = await request.json().catch(() => ({}));
    }

    const bill = payload.bill || payload;
    const billId = String(bill.bill_id || payload.bill_id || '').trim();
    const vendorId = String(bill.vendor_id || payload.vendor_id || '').trim();
    const status = (bill.status || payload.status || 'open').toLowerCase();
    const balance = Number(bill.balance ?? payload.balance ?? 0);
    const total = Number(bill.total ?? payload.total ?? 0);
    const now = new Date().toISOString();

    if (!billId || !vendorId) {
      return NextResponse.json({ message: 'No bill_id or vendor_id in payload, acknowledged' }, { status: 200 });
    }

    // Find wholesaler matching this vendorId
    const wholesalerId = await findWholesalerIdByZohoVendorId(vendorId);

    if (!wholesalerId) {
      console.log(`[zoho-books-bills webhook] Vendor ID ${vendorId} not linked to any Atlas wholesaler. Skipping.`);
      return NextResponse.json({ success: true, linked: false });
    }

    await upsertWholesalerBill(wholesalerId, billId, {
      id: billId,
      billId,
      billNumber: bill.bill_number || '',
      referenceNumber: bill.reference_number || '',
      date: bill.date || now.split('T')[0],
      dueDate: bill.due_date || '',
      status: balance === 0 ? 'paid' : status,
      currency: bill.currency_code || 'AED',
      total,
      balance,
      billType: bill.cf_cf_bill_type || 'Facilitator Commission',
      sourceInvoiceNumber: bill.cf_cf_source_invoice_number || '',
      updatedAt: now
    });

    // Recalculate summary totals
    const billDocs = await listWholesalerBillDocs(wholesalerId);
    let totalPending = 0;
    let openCount = 0;
    let paidCount = 0;

    billDocs.forEach((b) => {
      if (b.status === 'paid' || b.balance === 0) {
        paidCount++;
      } else {
        openCount++;
        totalPending += b.balance > 0 ? b.balance : b.total;
      }
    });

    await updatePayableStatementSummary(wholesalerId, {
      openBillsCount: openCount,
      paidBillsCount: paidCount,
      totalPendingAmount: Math.round(totalPending * 100) / 100,
      lastSyncedAt: now
    });

    return NextResponse.json({ success: true, updatedWholesaler: wholesalerId, billId, status });
  } catch (error) {
    console.error('[/api/webhooks/zoho-books-bills] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

