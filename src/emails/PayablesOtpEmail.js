import React from 'react';
import { Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function PayablesOtpEmail({
  code = '000000',
  expiresMinutes = 10,
}) {
  return h(
    AtlasEmailLayout,
    {
      previewText: `Your verification code is ${code}`,
      eyebrow: 'ATLAS HEALTH ACCOUNTING · SECURITY',
      heading: 'Payables Statement Verification Code',
    },
    h(
      Text,
      { style: { margin: '0 0 12px', fontSize: '14px', lineHeight: '1.5', color: '#202124' } },
      'Your one-time verification code is:'
    ),
    h(
      Section,
      {
        style: {
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '6px',
          padding: '14px 18px',
          textAlign: 'center',
          margin: '0 0 14px',
        },
      },
      h(
        Text,
        {
          style: {
            margin: 0,
            fontSize: '28px',
            fontWeight: '700',
            letterSpacing: '6px',
            color: '#003666',
            fontFamily: "'JetBrains Mono', monospace",
          },
        },
        String(code)
      )
    ),
    h(
      Text,
      { style: { margin: 0, fontSize: '13px', lineHeight: '1.5', color: '#5f6368' } },
      `It expires in ${expiresMinutes} minutes. If you did not request it, ignore this email.`
    )
  );
}
