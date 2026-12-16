export {
  atlasPdfStyles,
  AtlasPdfBadge,
  AtlasPdfHeader,
  AtlasPdfCallout,
  AtlasPdfSection,
  AtlasPdfTable,
  AtlasPdfDocument,
  AtlasClinicalBriefDocument,
  AtlasInvoiceDocument,
  AtlasPackingListDocument,
  AtlasCustomsPackDocument,
  AtlasPriceScheduleDocument,
  AtlasDoctorProtocolDocument,
  AtlasPatientWelcomeDocument,
  AtlasGenericReportDocument,
  AtlasGeneticConsentDocument,
  AtlasProductMonographDocument,
} from './AtlasPdfKit';

export {
  buildPdfmeLabelTemplate,
  renderPdfmeLabelBlob,
  buildVialLabelFields,
  buildPdfmeVialTemplate,
  renderPdfmeVialLabelBytes,
  buildPdfmeQrOnlyVialTemplate,
  renderPdfmeQrOnlyVialBytes,
} from './pdfmeLabelRenderer';

/**
 * Renders a React-PDF <Document> element to a Blob on either the client (pdf().toBlob)
 * or Next.js server Route Handlers (renderToBuffer).
 */
export async function renderReactPdfBlob(documentElement) {
  if (typeof window === 'undefined') {
    const { renderToBuffer } = await import('@react-pdf/renderer');
    const buf = await renderToBuffer(documentElement);
    return new Blob([buf], { type: 'application/pdf' });
  }
  const { pdf } = await import('@react-pdf/renderer');
  return pdf(documentElement).toBlob();
}

/**
 * Generates a PDF Blob from a React-PDF <Document> element on the client
 * and triggers an immediate file download.
 */
export async function downloadReactPdfBlob(documentElement, filename = 'atlas-document.pdf') {
  const blob = await renderReactPdfBlob(documentElement);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return blob;
}

/**
 * Renders a React-PDF <Document> element and opens it in a new browser tab.
 */
export async function openReactPdfInNewTab(documentElement) {
  const blob = await renderReactPdfBlob(documentElement);
  const url = URL.createObjectURL(blob);
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return url;
}
