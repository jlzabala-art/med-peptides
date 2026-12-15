/**
 * packingListPdfGenerator.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Generates a Batch Picking & Verification Packing List PDF using AtlasPdfKit.
 */

export async function generatePackingListPdf(patientQueue = [], options = {}) {
  if (!Array.isArray(patientQueue) || patientQueue.length === 0) {
    throw new Error('No patients in batch queue');
  }

  const isEs = Boolean(options.isEs);
  const operatorName = options.operatorName || 'Pharmacy Staff';
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const dateTag = new Date().toISOString().slice(0, 10);

  const structuredRows = [];
  let idxCounter = 1;
  for (const pItem of patientQueue) {
    const rx = pItem.rx || {};
    const pName = rx.patient?.name || rx.patientName || 'Patient';
    const rxCode = rx.fileNumber || rx.code || pItem.code || '';
    const labels = Array.isArray(pItem.labels) && pItem.labels.length > 0 ? pItem.labels : [{}];
    const selectedIdx = pItem.selectedPartIndex;
    const indices = (selectedIdx != null && selectedIdx !== 'all' && labels[selectedIdx])
      ? [Number(selectedIdx)]
      : labels.map((_, i) => i);

    for (const idx of indices) {
      const lbl = labels[idx] || {};
      const partName = lbl.productName || lbl.title || lbl.formulaName || `Part ${idx + 1}`;
      const dims = `${lbl.widthMm || pItem.widthMm || 75}×${lbl.heightMm || pItem.heightMm || 45} mm`;
      const batchBud = [lbl.batchNumber || lbl.lotNumber || '—', lbl.expiryDate || lbl.bud || '—'].join(' / ');
      const status = (rx.status === 'approved' || rx.isSigned) ? (isEs ? 'Aprobada' : 'Approved') : (isEs ? 'Pendiente' : 'Pending');
      structuredRows.push({
        idx: String(idxCounter++),
        patient: pName,
        rx: `#${rxCode}`,
        formula: `P${idx + 1}/${labels.length}: ${partName}`,
        size: dims,
        batchBud,
        status,
        check: '[   ]',
      });
    }
  }

  const React = (await import('react')).default;
  const { AtlasPackingListDocument, downloadReactPdfBlob } = await import('../../pdf/index.js');
  const docEl = React.createElement(AtlasPackingListDocument, {
    isEs,
    operatorName,
    generatedAt: nowStr,
    patientCount: patientQueue.length,
    rows: structuredRows,
  });
  await downloadReactPdfBlob(docEl, `Pharmapolis-Packing-List-${dateTag}.pdf`);
}
