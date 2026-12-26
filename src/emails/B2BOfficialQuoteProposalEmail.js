import React from 'react';
import { Section, Text, Link } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

const fmtUsd = (n) =>
  `$${Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/**
 * Executive client-facing B2B quotation email (STRICTLY zero internal costs, discounts, or commissions).
 * Uses React.createElement + relative .js imports for Next.js / Node compatibility.
 */
export function B2BOfficialQuoteProposalEmail({
  recipientName = 'Lynn and team',
  quoteId = 'QT-MAG-20261224',
  supplierName = 'Lotusland Limited',
  clientName = 'Magenta Pharma Medicine Trading LLC',
  totalQuantityGrams = 65,
  grandTotalUSD = 0,
  incoterm = 'EXW (Ex-Works)',
  paymentTerms = '100% upon PO issuance (payment against Purchase Order)',
  validUntil = '2027-01-07',
  quoteUrl = 'https://www.atlashealth-services.com/b2b/quotes/magenta/QT-MAG-20261224',
  items = [],
  briefLinks = [],
}) {
  const safeItems = Array.isArray(items) ? items : [];
  const safeBriefs = Array.isArray(briefLinks) ? briefLinks : [];

  return h(
    AtlasEmailLayout,
    {
      previewText: `Official Quotation ${quoteId} from ${supplierName} — ${fmtUsd(grandTotalUSD)} USD (${totalQuantityGrams} g)`,
      eyebrow: `OFFICIAL QUOTATION · ${supplierName.toUpperCase()}`,
      heading: `${supplierName} · ${quoteId}`,
      ctaLabel: 'Review & Approve Offer Online',
      ctaHref: quoteUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 10px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `Dear ${recipientName},`
    ),
    h(
      Text,
      { style: { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.55', color: '#334155' } },
      `Please find below the economic summary of our official quotation (${quoteId}) prepared for ${clientName}. You may review full details and approve this offer directly online using the button below. A PDF copy (${quoteId}-commercial-proposal.pdf) is attached to this email for your records.`
    ),
    // KPI Summary Bar
    h(
      Section,
      {
        style: {
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '8px',
          padding: '12px 14px',
          marginBottom: '16px',
        },
      },
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '11px', fontWeight: '700', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' } },
        'Quotation Summary'
      ),
      h(
        Text,
        { style: { margin: 0, fontSize: '18px', fontWeight: '800', color: '#003666' } },
        `${fmtUsd(grandTotalUSD)} USD`
      ),
      h(
        Text,
        { style: { margin: '4px 0 0', fontSize: '12px', color: '#334155' } },
        `${totalQuantityGrams} g total · ${safeItems.length} line items · Valid until ${validUntil}`
      )
    ),
    // 7-item economic summary table
    h(
      Section,
      {
        style: {
          border: '1px solid #dadce0',
          borderRadius: '8px',
          padding: '10px 12px',
          marginBottom: '16px',
          backgroundColor: '#ffffff',
        },
      },
      h(
        Text,
        { style: { margin: '0 0 8px', fontSize: '11px', fontWeight: '700', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' } },
        `PDF Proposal Summary (${safeItems.length} Items)`
      ),
      ...safeItems.map((it, idx) =>
        h(
          Text,
          {
            key: `row-${it.itemNumber || idx + 1}`,
            style: {
              margin: 0,
              padding: '6px 0',
              fontSize: '12px',
              lineHeight: '1.45',
              color: '#0f172a',
              borderTop: idx === 0 ? 'none' : '1px solid #f1f5f9',
            },
          },
          h('strong', null, `${it.itemNumber || idx + 1}. ${it.apiName || it.name || 'Item'}`),
          ` (CAS: ${it.casNumber || 'On CoA'}) — ${it.quantityGrams} g × ${fmtUsd(it.unitPriceUSD)} = `,
          h('strong', { style: { color: '#003666' } }, fmtUsd(it.lineTotalUSD))
        )
      )
    ),
    // Terms Box
    h(
      Section,
      {
        style: {
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          padding: '10px 14px',
          marginBottom: '16px',
        },
      },
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#334155' } },
        h('strong', null, 'Supplier: '),
        supplierName
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#334155' } },
        h('strong', null, 'Incoterm: '),
        incoterm
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#334155' } },
        h('strong', null, 'Payment Terms: '),
        paymentTerms
      ),
      h(
        Text,
        { style: { margin: 0, fontSize: '12px', color: '#003666' } },
        h('strong', null, 'Approval: '),
        'You can approve this quotation directly online via the button below.'
      )
    ),
    // Related product / clinical briefs
    safeBriefs.length > 0
      ? h(
          Section,
          { style: { marginTop: '8px', marginBottom: '4px' } },
          h(
            Text,
            { style: { margin: '0 0 6px', fontSize: '11px', fontWeight: '700', color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' } },
            'Product & Clinical Information'
          ),
          ...safeBriefs.map((b, idx) =>
            h(
              Text,
              { key: `brief-${idx}`, style: { margin: '0 0 4px', fontSize: '12px' } },
              '• ',
              h(Link, { href: b.href, style: { color: '#1a73e8', textDecoration: 'underline' } }, b.label)
            )
          )
        )
      : null
  );
}
