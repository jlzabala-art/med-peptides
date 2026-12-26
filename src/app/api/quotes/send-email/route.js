import React from 'react';
import { z } from 'zod';
import { renderReactPdfBuffer } from '@/pdf/index.js';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { markQuoteSentServer } from '@/repositories/quotationRepository.server';
import { renderB2BOfficialQuoteProposalEmail } from '@/emails/renderAtlasEmail';
import { AtlasCommercialQuoteDocument } from '@/pdf/AtlasCommercialQuoteDocument';

const SendQuoteEmailSchema = z.object({
  to: z.array(z.string().trim().email()).min(1).max(10),
  cc: z.array(z.string().trim().email()).max(10).optional().default([]),
  recipientName: z.string().trim().max(120).optional().default('Lynn and team'),
  record: z.object({
    recordId: z.string().trim().min(2).max(120),
    date: z.string().optional().default(''),
    validUntil: z.string().optional().default(''),
    supplierName: z.string().optional().default('Lotusland Limited'),
    totalQuantityGrams: z.number().optional().default(0),
    grandTotalUSD: z.number().optional().default(0),
    client: z.record(z.any()).optional().default({}),
    commercialTerms: z.record(z.any()).optional().default({}),
    items: z.array(z.record(z.any())).min(1),
  }),
});

/**
 * Admin-only endpoint that sends the declarative React Email commercial proposal
 * with the real economic-proposal PDF attached via Resend API.
 */
export const POST = withApiHandler(
  async ({ body }) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        status: 503,
        data: { error: 'RESEND_API_KEY is not configured on the server yet.' },
      };
    }

    const { to, cc, recipientName, record } = body;
    const quoteUrl = `https://www.atlashealth-services.com/b2b/quotes/magenta/${encodeURIComponent(record.recordId)}`;
    const briefLinks = [
      {
        label: 'Short Peptide Bioregulators: Cartalax, Thymogen, Testagen & Cardiogen',
        href: 'https://www.atlashealth-services.com/blog/khavinson-short-peptide-bioregulators-cartalax-thymogen-testagen-cardiogen',
      },
      {
        label: 'Thymic Peptides: Thymosin Alpha-1 & Thymulin',
        href: 'https://www.atlashealth-services.com/blog/thymic-peptides-immunity',
      },
    ];

    const [{ html, text }, pdfBuffer] = await Promise.all([
      renderB2BOfficialQuoteProposalEmail({
        recipientName,
        quoteId: record.recordId,
        supplierName: record.supplierName || 'Lotusland Limited',
        clientName: record.client?.companyName || 'Magenta Pharma Medicine Trading LLC',
        totalQuantityGrams: Number(record.totalQuantityGrams || 0),
        grandTotalUSD: Number(record.grandTotalUSD || 0),
        incoterm: record.commercialTerms?.incoterm || 'EXW (Ex-Works)',
        paymentTerms: record.commercialTerms?.paymentTerms || '100% upon PO issuance (payment against Purchase Order)',
        validUntil: record.validUntil || 'Subject to confirmation',
        quoteUrl,
        items: record.items,
        briefLinks,
      }),
      renderReactPdfBuffer(React.createElement(AtlasCommercialQuoteDocument, { record })),
    ]);

    const fromAddress =
      process.env.RESEND_FROM_EMAIL || 'Atlas Health Services <orders@atlashealth-services.com>';
    const itemCount = Array.isArray(record.items) ? record.items.length : 0;
    const validUntilLabel = record.validUntil || '2027-03-24';
    const supplierLabel = record.supplierName || 'Lotusland Limited';
    const subject = `Quotation ${record.recordId} | ${supplierLabel} — ${itemCount} Bulk Peptide APIs (${record.totalQuantityGrams || 0} g) | Valid until ${validUntilLabel}`;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to,
        ...(cc.length > 0 ? { cc } : {}),
        reply_to: 'jose@mediluxeme.com',
        subject,
        html,
        text,
        attachments: [
          {
            filename: `${record.recordId}-commercial-proposal.pdf`,
            content: Buffer.from(pdfBuffer).toString('base64'),
          },
        ],
      }),
    });

    const data = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      return {
        status: resendRes.status || 502,
        data: { error: data?.message || 'Resend rejected the email request' },
      };
    }

    let approval = null;
    try {
      approval = await markQuoteSentServer(
        {
          quoteId: record.recordId,
          clientSlug: record.clientSlug || 'magenta',
          channel: 'email_official',
          recipientSummary: [...to, ...cc].join(', ').slice(0, 180),
        },
        { actor: 'resend_official' }
      );
    } catch {
      // Non-fatal: email was already sent successfully
    }

    return {
      ok: true,
      id: data?.id || null,
      to,
      cc,
      filename: `${record.recordId}-commercial-proposal.pdf`,
      approval,
    };
  },
  {
    auth: 'admin',
    requireDb: false,
    bodySchema: SendQuoteEmailSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 10, windowMs: 60_000, keyPrefix: 'quotes_send_email' },
  }
);
