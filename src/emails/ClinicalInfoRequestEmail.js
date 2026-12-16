import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function ClinicalInfoRequestEmail({
  productName = 'Clinical Compound',
  practitionerName = 'Practitioner',
  practitionerEmail = '',
  topic = 'Clinical Details',
  notes = '',
}) {
  const safeReplyHref = practitionerEmail
    ? `mailto:${practitionerEmail}?subject=${encodeURIComponent(`Clinical Documentation: ${productName}`)}&body=${encodeURIComponent(`Dear ${practitionerName},\n\nThank you for requesting clinical information on ${productName}.\n\n`)}`
    : 'https://www.atlashealth-services.com/admin';

  return h(
    AtlasEmailLayout,
    {
      previewText: `New Clinical Info Request: ${productName} — ${practitionerName}`,
      eyebrow: 'CLINICAL OPERATIONS · INFO REQUEST',
      heading: `Clinical Info Request: ${productName}`,
      ctaLabel: 'Reply to Practitioner',
      ctaHref: safeReplyHref,
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      'A practitioner requested clinical literature on a shared catalog product.'
    ),
    h(
      Section,
      {
        style: {
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          padding: '12px 16px',
          marginBottom: notes ? '12px' : '0',
        },
      },
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#0f172a', fontWeight: '700' } }, `Compound: ${productName}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Practitioner: ${practitionerName}`),
      h(Text, { style: { margin: '0 0 4px', fontSize: '12px', color: '#5f6368' } }, `Email: ${practitionerEmail || 'Not provided'}`),
      h(Text, { style: { margin: 0, fontSize: '12px', color: '#5f6368' } }, `Requested Topic: ${topic}`)
    ),
    notes
      ? h(
          Section,
          {
            style: {
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              padding: '12px 16px',
            },
          },
          h(Text, { style: { margin: '0 0 4px', fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' } }, 'Clinical Context / Notes'),
          h(Text, { style: { margin: 0, fontSize: '13px', color: '#1e293b', lineHeight: '1.5' } }, notes)
        )
      : null
  );
}
