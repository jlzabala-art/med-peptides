import React from 'react';
import { AtlasClinicalBriefDocument, downloadReactPdfBlob } from '../pdf/index.js';

/**
 * Generates an official Clinical & Technical Datasheet PDF using AtlasPdfKit.
 */
export async function generateProductDatasheetPdf(product, options = {}) {
  if (!product) throw new Error('Product is required to generate a datasheet');

  const productName = product.canonicalName || product.displayName || product.name || 'Unknown Compound';
  const role = options.role || 'admin';
  const desc = product.description || product.objective || product.summary || 'Investigational research compound.';

  const takeaways = [
    product.cas ? `CAS: ${product.cas}` : null,
    product.molecularFormula ? `Formula: ${product.molecularFormula}` : null,
    product.molecularWeight ? `MW: ${product.molecularWeight}` : null,
    product.purity ? `Purity: ${product.purity}` : 'Purity: HPLC >= 99.0%',
  ].filter(Boolean);

  const body = [];
  if (product.mechanismOfAction || product.mechanism) {
    body.push({ type: 'heading', content: 'Mechanism of Action' });
    body.push({ type: 'paragraph', content: String(product.mechanismOfAction || product.mechanism) });
  }
  if (product.clinicalUses || product.clinicalFocus || product.benefits) {
    body.push({ type: 'heading', content: 'Clinical Applications' });
    body.push({
      type: 'paragraph',
      content: String(product.clinicalUses || product.clinicalFocus || product.benefits),
    });
  }
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    body.push({ type: 'heading', content: 'Available Presentations' });
    body.push({
      type: 'list',
      items: product.variants.map(
        (v) => `${v.dosage || v.dose || 'Standard'} · ${v.presentationName || v.presentation || 'Vial'}${role === 'admin' && v.sku ? ` (${v.sku})` : ''}`
      ),
    });
  }

  const filename = `${String(product.slug || product.id || productName).toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}-datasheet.pdf`;
  const docEl = React.createElement(AtlasClinicalBriefDocument, {
    title: productName,
    category: String(product.category || 'Technical Datasheet'),
    publishDate: new Date().toISOString().slice(0, 10),
    excerpt: desc,
    takeaways,
    body,
    documentCode: product.cas ? `CAS ${product.cas}` : `REF ${String(product.id || 'ATLAS').toUpperCase().slice(0, 12)}`,
  });

  await downloadReactPdfBlob(docEl, filename);
  return { success: true, filename };
}
