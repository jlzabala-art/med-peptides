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

function resolveElementForNodeReact(node, nodeReact) {
  if (
    node === null ||
    node === undefined ||
    typeof node === 'boolean' ||
    typeof node === 'string' ||
    typeof node === 'number'
  ) {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((child) => resolveElementForNodeReact(child, nodeReact));
  }
  if (typeof node === 'object' && node.$$typeof) {
    const type = node.type;
    if (typeof type === 'function') {
      const rendered = type(node.props || {});
      return resolveElementForNodeReact(rendered, nodeReact);
    }
    const symDesc = typeof type === 'symbol' ? type.toString() : '';
    const resolvedType = symDesc.includes('react.fragment') ? nodeReact.Fragment : type;
    const { children, ...restProps } = node.props || {};
    const finalProps = node.key != null ? { ...restProps, key: node.key } : restProps;
    if (children === undefined) {
      return nodeReact.createElement(resolvedType, finalProps);
    }
    const resolvedChildren = resolveElementForNodeReact(children, nodeReact);
    return Array.isArray(resolvedChildren)
      ? nodeReact.createElement(resolvedType, finalProps, ...resolvedChildren)
      : nodeReact.createElement(resolvedType, finalProps, resolvedChildren);
  }
  return node;
}

/**
 * Renders a React-PDF <Document> element to a Node Buffer on the server,
 * normalizing App Router React 19 JSX elements onto Node's React 18 realm.
 */
export async function renderReactPdfBuffer(documentElement) {
  const { renderToBuffer } = await import('@react-pdf/renderer');
  const getBuiltin = typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function'
    ? process.getBuiltinModule
    : null;
  const mod = getBuiltin ? getBuiltin('module') : null;
  const nodeReact = mod ? mod.createRequire(import.meta.url)('react') : null;
  const safeElement = nodeReact ? resolveElementForNodeReact(documentElement, nodeReact) : documentElement;
  return renderToBuffer(safeElement);
}

/**
 * Renders a React-PDF <Document> element to a Blob on either the client (pdf().toBlob)
 * or Next.js server Route Handlers (renderToBuffer).
 */
export async function renderReactPdfBlob(documentElement) {
  if (typeof window === 'undefined') {
    const buf = await renderReactPdfBuffer(documentElement);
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
