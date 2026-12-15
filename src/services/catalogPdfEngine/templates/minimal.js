import { generateCatalogPdf } from '../index.js';

export async function renderMinimal(catalogData, publishOptions, tenantInfo = {}) {
  return generateCatalogPdf(catalogData, { ...publishOptions, pdfTemplate: 'minimal' }, tenantInfo);
}
