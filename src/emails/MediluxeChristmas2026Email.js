import React from 'react';
import { Img, Link, Section, Text } from '@react-email/components';
import { AtlasEmailLayout } from './AtlasEmailLayout.js';

const h = React.createElement;

export function MediluxeChristmas2026Email({
  firstName = '${Contacts.First Name}',
  videoUrl = 'YOUR_VIDEO_URL_HERE',
  previewGifUrl = 'YOUR_GIF_URL_HERE',
  mediluxeLogoUrl = 'https://www.atlashealth-services.com/images/mediluxe-logo-email.png',
} = {}) {
  return h(
    AtlasEmailLayout,
    {
      previewText:
        'From Dubai, a Christmas wish for peace and good health — Mediluxe Health Solutions & Atlas Platform.',
      eyebrow: "SEASON'S GREETINGS · DUBAI 2026",
      heading: 'From Dubai, a Christmas wish for peace and good health',
      ctaLabel: '▶ Watch Full 15-Second Film with Sound',
      ctaHref: videoUrl,
    },
    // Champagne Gold Holiday Accent Bar + Official Mediluxe Logo Strip
    h(
      Section,
      {
        style: {
          borderTop: '3px solid #c9a24b',
          paddingTop: '16px',
          marginBottom: '18px',
        },
      },
      h(Img, {
        src: mediluxeLogoUrl,
        alt: 'Mediluxe Health Solutions',
        width: 172,
        style: { display: 'block', height: 'auto', border: 0 },
      })
    ),

    // Instant-Play Holiday Film Frame (plays automatically on email open)
    h(
      Section,
      {
        style: {
          margin: '0 0 22px',
          border: '1px solid #c9a24b',
          borderRadius: '10px',
          overflow: 'hidden',
          backgroundColor: '#002244',
        },
      },
      h(
        Link,
        {
          href: videoUrl,
          target: '_blank',
          style: { display: 'block', textDecoration: 'none' },
        },
        h(Img, {
          src: previewGifUrl,
          alt: 'From Dubai, with care — 15-second Christmas film by Mediluxe Health Solutions',
          width: 532,
          style: {
            display: 'block',
            width: '100%',
            height: 'auto',
            border: 0,
          },
        }),
        h(
          Section,
          {
            style: {
              backgroundColor: '#003666',
              padding: '10px 16px',
              borderTop: '1px solid rgba(201, 162, 75, 0.45)',
            },
          },
          h(
            Text,
            {
              style: {
                margin: 0,
                fontSize: '12px',
                fontWeight: '600',
                color: '#f8fafc',
                letterSpacing: '0.03em',
                textAlign: 'center',
              },
            },
            '▶  Instant Preview · Tap to open 15-second HD film with sound (Dubai, 2026)'
          )
        )
      )
    ),

    // Salutation & Executive Healthcare Copy (Option A — concise, human, connected to the film)
    h(
      Text,
      {
        style: {
          margin: '0 0 14px',
          fontSize: '14px',
          lineHeight: '1.65',
          color: '#202124',
        },
      },
      `Dear ${firstName},`
    ),
    h(
      Text,
      {
        style: {
          margin: '0 0 14px',
          fontSize: '14px',
          lineHeight: '1.65',
          color: '#3c4043',
        },
      },
      'As dusk settles over Dubai, a quiet moment repeats itself every day: someone carefully checks a medicine and places it into the hands of a patient who needs it.'
    ),
    h(
      Text,
      {
        style: {
          margin: '0 0 14px',
          fontSize: '14px',
          lineHeight: '1.65',
          color: '#3c4043',
        },
      },
      'That small, human gesture is what brings us all together. Thank you for walking alongside us in 2026 — it has been a privilege to support your work from ',
      h('strong', { style: { color: '#003666' } }, 'Mediluxe Health Solutions'),
      ' and the ',
      h(
        Link,
        {
          href: 'https://www.atlashealth-services.com',
          target: '_blank',
          style: { color: '#1a73e8', fontWeight: '600', textDecoration: 'none' },
        },
        'Atlas Platform'
      ),
      '.'
    ),
    h(
      Text,
      {
        style: {
          margin: '0 0 18px',
          fontSize: '14px',
          lineHeight: '1.65',
          color: '#3c4043',
        },
      },
      'Wishing you, your team, and your loved ones peace and good health in 2027.'
    ),

    // Champagne Gold Signature Card
    h(
      Section,
      {
        style: {
          borderTop: '1px solid #c9a24b',
          paddingTop: '14px',
          marginTop: '6px',
        },
      },
      h(
        Text,
        {
          style: {
            margin: 0,
            fontSize: '14px',
            lineHeight: '1.55',
            color: '#0f172a',
          },
        },
        'Warm regards,',
        h('br', null),
        h('strong', { style: { color: '#003666' } }, 'José Luis Zabala'),
        h('br', null),
        h(
          'span',
          { style: { fontSize: '12px', color: '#5f6368' } },
          'Mediluxe Health Solutions & Atlas · Dubai'
        )
      )
    )
  );
}

export default MediluxeChristmas2026Email;
