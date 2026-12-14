import React from 'react';
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
} from '@react-email/components';

const h = React.createElement;

export function AtlasEmailLayout({
  previewText = 'Atlas Health Services Notification',
  eyebrow = 'CLINICAL WORKSPACE',
  heading = '',
  ctaLabel = '',
  ctaHref = 'https://www.atlashealth-services.com',
  children,
}) {
  return h(
    Html,
    { lang: 'en' },
    h(Head, null),
    h(Preview, null, previewText),
    h(
      Body,
      {
        style: {
          backgroundColor: '#f8f9fa',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          margin: 0,
          padding: '24px 12px',
          color: '#202124',
        },
      },
      h(
        Container,
        {
          style: {
            maxWidth: '580px',
            margin: '0 auto',
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '8px',
            overflow: 'hidden',
          },
        },
        h(
          Section,
          {
            style: {
              backgroundColor: '#003666',
              padding: '14px 24px',
            },
          },
          h(
            Text,
            {
              style: {
                margin: 0,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: '700',
                letterSpacing: '0.06em',
              },
            },
            'ATLAS HEALTH SERVICES'
          )
        ),
        h(
          Section,
          { style: { padding: '24px' } },
          eyebrow
            ? h(
                Text,
                {
                  style: {
                    margin: '0 0 6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    letterSpacing: '0.06em',
                    color: '#1a73e8',
                    textTransform: 'uppercase',
                  },
                },
                eyebrow
              )
            : null,
          heading
            ? h(
                Text,
                {
                  style: {
                    margin: '0 0 14px',
                    fontSize: '20px',
                    fontWeight: '700',
                    lineHeight: '1.3',
                    color: '#0f172a',
                  },
                },
                heading
              )
            : null,
          children,
          ctaLabel && ctaHref
            ? h(
                Section,
                { style: { marginTop: '20px' } },
                h(
                  Button,
                  {
                    href: ctaHref,
                    style: {
                      backgroundColor: '#1a73e8',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: '600',
                      textDecoration: 'none',
                      padding: '10px 20px',
                      borderRadius: '6px',
                      display: 'inline-block',
                    },
                  },
                  ctaLabel
                )
              )
            : null
        ),
        h(Hr, { style: { borderColor: '#dadce0', margin: 0 } }),
        h(
          Section,
          {
            style: {
              backgroundColor: '#f8f9fa',
              padding: '14px 24px',
            },
          },
          h(
            Text,
            {
              style: {
                margin: 0,
                fontSize: '11px',
                lineHeight: '1.45',
                color: '#5f6368',
              },
            },
            'Atlas Health Services · Precision Genomics, EU GMP Compounding & Clinical Protocols · https://www.atlashealth-services.com'
          )
        )
      )
    )
  );
}
