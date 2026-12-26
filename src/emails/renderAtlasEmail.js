import React from 'react';
import { render } from '@react-email/render';
import { PrescriptionStatusEmail } from './PrescriptionStatusEmail.js';
import { B2BQuoteReadyEmail } from './B2BQuoteReadyEmail.js';
import { WelcomeUserEmail } from './WelcomeUserEmail.js';
import { AdminNewUserAlertEmail } from './AdminNewUserAlertEmail.js';
import { ClientConfirmationEmail } from './ClientConfirmationEmail.js';
import { OrderNotificationEmail } from './OrderNotificationEmail.js';
import { PayablesOtpEmail } from './PayablesOtpEmail.js';
import { ClinicalInfoRequestEmail } from './ClinicalInfoRequestEmail.js';
import { B2BOfficialQuoteProposalEmail } from './B2BOfficialQuoteProposalEmail.js';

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

export async function renderWelcomeUserEmail(props = {}) {
  const element = React.createElement(WelcomeUserEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderAdminNewUserAlertEmail(props = {}) {
  const element = React.createElement(AdminNewUserAlertEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderClientConfirmationEmail(props = {}) {
  const element = React.createElement(ClientConfirmationEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderOrderNotificationEmail(props = {}) {
  const element = React.createElement(OrderNotificationEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderPayablesOtpEmail(props = {}) {
  const element = React.createElement(PayablesOtpEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderClinicalInfoRequestEmail(props = {}) {
  const element = React.createElement(ClinicalInfoRequestEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}

export async function renderB2BOfficialQuoteProposalEmail(props = {}) {
  const element = React.createElement(B2BOfficialQuoteProposalEmail, props);
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}
