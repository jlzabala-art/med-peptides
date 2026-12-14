import React from 'react';
import { render } from '@react-email/render';
import { PrescriptionStatusEmail } from './PrescriptionStatusEmail.js';
import { B2BQuoteReadyEmail } from './B2BQuoteReadyEmail.js';

export async function renderPrescriptionStatusEmail(props = {}) {
  const element = React.createElement(PrescriptionStatusEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderB2BQuoteReadyEmail(props = {}) {
  const element = React.createElement(B2BQuoteReadyEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}
