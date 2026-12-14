import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function B2BQuoteReadyEmail({
  recipientName = 'Partner',
  quoteCode = 'QT-000000',
  totalLabel = 'See quote dossier',
  validUntil = '30 days',
  quoteUrl = 'https://www.atlashealth-services.com/quotation',
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `B2B Quotation ${quoteCode} is ready for review`,
      eyebrow: 'B2B PROCUREMENT & QUOTATIONS',
      heading: `Quotation #${quoteCode} Ready for Review`,
      ctaLabel: 'Open Quotation Dossier',
      ctaHref: quoteUrl,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      `Hello ${recipientName},`
    ),
    h(
      Text,
      { style: { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.5', color: '#334155' } },
      'Your institutional quotation has been prepared with verified EU GMP / HPLC batch documentation.'
    ),
    h(
      Section,
      {
        style: {
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          padding: '12px 16px',
        },
      },
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        `Quotation Reference: ${quoteCode}`
      ),
      h(
        Text,
        { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } },
        `Summary Total: ${totalLabel}`
      ),
      h(
        Text,
        { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#003666' } },
        `Validity: ${validUntil}`
      )
    )
  );
}
