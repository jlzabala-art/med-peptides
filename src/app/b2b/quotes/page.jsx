import React from 'react';
import QuotesClientsDirectoryClient from './QuotesClientsDirectoryClient';
import { buildQuotesClientsDirectory } from './clientsRegistry';

export const metadata = {
  title: 'B2B Quotations by Client | Atlas Health',
  description: 'Internal directory of B2B clients, quotations, and supply history.',
};

export default function B2bQuotesClientsPage() {
  const clients = buildQuotesClientsDirectory();
  return <QuotesClientsDirectoryClient clients={clients} />;
}
