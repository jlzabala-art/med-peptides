import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { importBiginWholesalerAction } from '@/actions/crmWholesalerActions';
import { biginRequest } from '@/lib/zoho/zohoClient';
import { processBiginWebhook } from '@/lib/zoho/biginWebhookService';

/**
 * GET /api/webhooks/zoho-bigin
 * Endpoint healthcheck and verification for Zoho Bigin webhook configuration.
 */
export async function GET() {
  return NextResponse.json({
    status: 'active',
    endpoint: '/api/webhooks/zoho-bigin',
    modulesSupported: ['Contacts', 'Pipelines', 'Deals'],
    timestamp: new Date().toISOString(),
  });
}

/**
 * POST /api/webhooks/zoho-bigin
 * Inbound webhook receiver for Zoho Bigin (Workflow Webhooks & Notification API).
 * Handles Contacts (Doctor / Wholesaler sync with anti-loop markers) and Pipelines/Deals,
 * with constant-time secret verification, idempotency, and DLQ fallback.
 */
export async function POST(request) {
  const result = await processBiginWebhook(request, {
    adminDb,
    importBiginWholesalerAction,
    biginRequest,
  });
  return NextResponse.json(result.body, { status: result.status });
}
