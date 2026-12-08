import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { getZohoAccessToken } from '@/lib/zoho/zohoClient';

export const dynamic = 'force-dynamic';

const ZOHO_ORG_ID = process.env.ZOHO_ORG_ID || '662274409';
const ZOHO_BOOKS_API = 'https://www.zohoapis.com/books/v3';

function matchInvoiceForRx(rxData, paidInvoices) {
  const pName = String(rxData?.patientName || rxData?.patient?.name || '').trim().toLowerCase();
  const rxCode = String(rxData?.rxCode || rxData?.prescriptionNumber || rxData?.sampleCode || '')
    .trim()
    .toLowerCase();
  const existingInv = String(rxData?.zohoInvoiceNumber || '').trim().toLowerCase();

  return paidInvoices.find((inv) => {
    const cname = String(inv.customer_name || '').trim().toLowerCase();
    const ref = String(inv.reference_number || '').trim().toLowerCase();
    const inum = String(inv.invoice_number || '').trim().toLowerCase();
    if (existingInv && inum === existingInv) return true;
    if (rxCode && rxCode.length > 3 && (ref.includes(rxCode) || inum.includes(rxCode))) return true;
    if (pName && pName.length > 4 && (cname === pName || cname.includes(pName) || pName.includes(cname))) {
      return true;
    }
    return false;
  });
}

async function fetchRecentPaidInvoices(daysBack = 62) {
  const token = await getZohoAccessToken();
  if (!token) {
    throw new Error('Zoho Books OAuth token unavailable');
  }
  const start = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const url = `${ZOHO_BOOKS_API}/invoices?organization_id=${encodeURIComponent(
    ZOHO_ORG_ID
  )}&status=paid&per_page=200&date_start=${encodeURIComponent(start)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Zoho-oauthtoken ${token}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Zoho Books API HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  return (data?.invoices || []).filter(
    (inv) => String(inv.status || '').toLowerCase() === 'paid' && Number(inv.balance || 0) === 0
  );
}

/**
 * POST /api/prescriptions/sync-zoho-payments
 * Checks Zoho Books paid invoices and updates matching Firestore prescriptions to `paymentStatus: 'paid'`.
 */
export const POST = withApiHandler(
  async ({ body, db }) => {
    const { prescriptionId = '', patientName = '', rxCode = '', syncAllRecent = false } = body || {};

    let paidInvoices;
    try {
      paidInvoices = await fetchRecentPaidInvoices(62);
    } catch (err) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Could not query Zoho Books invoices' },
        { status: 502 }
      );
    }

    const updated = [];

    if (prescriptionId && !syncAllRecent) {
      const ref = db.collection('prescriptions').doc(String(prescriptionId));
      const snap = await ref.get();
      if (snap.exists) {
        const rxData = snap.data() || {};
        const inv = matchInvoiceForRx(
          {
            ...rxData,
            patientName: rxData.patientName || patientName,
            rxCode: rxData.rxCode || rxCode,
          },
          paidInvoices
        );
        if (inv) {
          await ref.update({
            paymentStatus: 'paid',
            paid: true,
            zohoInvoiceNumber: inv.invoice_number,
            paidAmount: inv.total,
            paidCurrency: inv.currency_code || 'AED',
            paidAt: inv.date || '',
            updatedAt: new Date(),
          });
          updated.push({
            id: snap.id,
            code: rxData.rxCode || rxData.sampleCode || snap.id,
            patientName: rxData.patientName || patientName,
            invoiceNumber: inv.invoice_number,
            total: inv.total,
            currency: inv.currency_code || 'AED',
          });
        }
      }
      return NextResponse.json({
        ok: true,
        checkedInvoices: paidInvoices.length,
        updatedCount: updated.length,
        updated,
      });
    }

    // Reconcile all unpaid prescriptions from the last 62 days
    const twoMonthsAgo = new Date(Date.now() - 62 * 24 * 60 * 60 * 1000);
    const snap = await db.collection('prescriptions').orderBy('createdAt', 'desc').limit(150).get();

    for (const d of snap.docs) {
      const rxData = d.data() || {};
      const dt = rxData.createdAt?.toDate
        ? rxData.createdAt.toDate()
        : rxData.createdAt
        ? new Date(rxData.createdAt)
        : null;
      if (dt && dt < twoMonthsAgo) continue;
      if (rxData.paymentStatus === 'paid' && rxData.zohoInvoiceNumber) continue;

      const inv = matchInvoiceForRx(rxData, paidInvoices);
      if (inv) {
        await d.ref.update({
          paymentStatus: 'paid',
          paid: true,
          zohoInvoiceNumber: inv.invoice_number,
          paidAmount: inv.total,
          paidCurrency: inv.currency_code || 'AED',
          paidAt: inv.date || '',
          updatedAt: new Date(),
        });
        updated.push({
          id: d.id,
          code: rxData.rxCode || rxData.sampleCode || d.id,
          patientName: rxData.patientName || '',
          invoiceNumber: inv.invoice_number,
          total: inv.total,
          currency: inv.currency_code || 'AED',
        });
      }
    }

    return NextResponse.json({
      ok: true,
      checkedInvoices: paidInvoices.length,
      updatedCount: updated.length,
      updated,
    });
  },
  { auth: ['admin', 'doctor', 'pharmacy'], requireDb: true }
);
