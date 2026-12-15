import React from 'react';

export const getReceiptHTML = (options) => {
  const { targetTotals, targetItems, targetOrderId, targetFormData, targetShipping } = options;
  const { subtotal, shippingCost } = targetTotals;
  const total = subtotal + shippingCost;
  const shippingLabel = targetShipping.charAt(0).toUpperCase() + targetShipping.slice(1);
  const paymentLabel = targetFormData.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Credit / Debit Card';
  const dateStr = new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmt = (n) => `$${n.toFixed(2)}`;

  const itemRows = targetItems.map(i => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e8edf5;font-size:14px;color:#1e293b;">
        ${i.namePart}${i.dosagePart ? `<br><span style="font-size:12px;color:#64748b;">${i.dosagePart}</span>` : ''}
      </td>
      <td style="padding:10px 12px;border-bottom:1px solid #e8edf5;font-size:14px;color:#475569;text-align:center;">${i.qty}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e8edf5;font-size:14px;color:#475569;text-align:right;">${fmt(i.unitPrice)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e8edf5;font-size:14px;font-weight:600;color:#003666;text-align:right;">${fmt(i.lineTotal)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Receipt — ${targetOrderId} — Atlas Health</title>
  <style>
    @media print {
      body { margin: 0; }
      .no-print { display: none !important; }
    }
    body { margin:0; padding:0; background:#f1f5f9; font-family:'Segoe UI',Helvetica,Arial,sans-serif; }
    .print-btn {
      position:fixed; top:16px; right:16px; z-index:999;
      background:#003666; color:#fff; border:none; border-radius:8px;
      padding:10px 20px; font-size:14px; font-weight:700; cursor:pointer;
      box-shadow:0 4px 16px rgba(0,54,102,0.3);
    }
    .print-btn:hover { background:#005a9c; }
  </style>
</head>
<body>
  <button class="no-print print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;">
        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#003666 0%,#005a9c 100%);border-radius:14px 14px 0 0;padding:32px 36px;text-align:center;">
          <p style="margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.6);margin-bottom:8px;">Sample Order</p>
          <h1 style="margin:0;font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">Atlas Health</h1>
          <p style="margin:10px 0 0;font-size:13px;color:rgba(255,255,255,0.75);">Advanced Research Solutions</p>
        </td></tr>
        <!-- Banner -->
        <tr><td style="background:#10b981;padding:14px 36px;text-align:center;">
          <p style="margin:0;font-size:15px;font-weight:600;color:#ffffff;">
            ✅ Order Confirmed — <span style="font-family:monospace;background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:4px;">#${targetOrderId}</span>
          </p>
        </td></tr>
        <!-- Body -->
        <tr><td style="background:#ffffff;padding:36px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
          <!-- Greeting -->
          <p style="margin:0 0 24px;font-size:16px;color:#1e293b;line-height:1.6;">
            Dear <strong>${targetFormData.firstName} ${targetFormData.lastName}</strong>,<br/><br/>
            Thank you for your research inquiry. We have received your request and a specialist from our team will contact you shortly with the formal quotation documentation.
          </p>
          <!-- Meta row -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr>
              <td style="width:33%;vertical-align:top;padding-right:8px;">
                <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">Date</p>
                <p style="margin:0;font-size:14px;color:#1e293b;font-weight:500;">${dateStr}</p>
              </td>
              <td style="width:33%;vertical-align:top;padding:0 8px;">
                <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">Payment</p>
                <p style="margin:0;font-size:14px;color:#1e293b;font-weight:500;">${paymentLabel}</p>
              </td>
              <td style="width:33%;vertical-align:top;padding-left:8px;">
                <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;font-weight:600;">Email</p>
                <p style="margin:0;font-size:14px;color:#1e293b;font-weight:500;">${targetFormData.email}</p>
              </td>
            </tr>
          </table>
          <!-- Products table -->
          <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#003666;text-transform:uppercase;letter-spacing:1px;">📦 Your Order</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;margin-bottom:24px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;text-align:left;font-weight:600;">Product</th>
                <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;text-align:center;font-weight:600;">Qty.</th>
                <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;text-align:right;font-weight:600;">Unit Price</th>
                <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;text-align:right;font-weight:600;">Total</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
          <!-- Totals -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr>
              <td style="padding:6px 0;"><p style="margin:0;font-size:14px;color:#64748b;">Subtotal</p></td>
              <td style="padding:6px 0;text-align:right;"><p style="margin:0;font-size:14px;color:#1e293b;">${fmt(subtotal)}</p></td>
            </tr>
            <tr>
              <td style="padding:6px 0;"><p style="margin:0;font-size:14px;color:#64748b;">Shipping (${shippingLabel})</p></td>
              <td style="padding:6px 0;text-align:right;"><p style="margin:0;font-size:14px;color:#1e293b;">${fmt(shippingCost)}</p></td>
            </tr>
            <tr>
              <td style="padding:14px 0 6px;border-top:2px solid #003666;"><p style="margin:0;font-size:16px;font-weight:700;color:#003666;">ESTIMATED TOTAL</p></td>
              <td style="padding:14px 0 6px;border-top:2px solid #003666;text-align:right;"><p style="margin:0;font-size:20px;font-weight:700;color:#003666;">${fmt(total)}</p></td>
            </tr>
          </table>
          <!-- Next steps -->
          <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:20px 24px;margin-bottom:24px;">
            <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#0369a1;text-transform:uppercase;letter-spacing:1px;">📋 Next Steps</p>
            <ol style="margin:0;padding-left:1.25rem;font-size:13px;color:#0c4a6e;line-height:1.8;">
              <li>Our team will review your inquiry within <strong>1–2 business days</strong>.</li>
              <li>You will receive a formal quotation with pricing and documentation.</li>
              <li>Following approval, we will provide payment and shipping instructions.</li>
            </ol>
          </div>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f8fafc;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 14px 14px;padding:20px 36px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#94a3b8;">
            Atlas Health — Advanced Research Solutions<br/>
            Questions? <a href="mailto:info@atlashealth-services.com" style="color:#003666;">info@atlashealth-services.com</a>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

export const previewReceipt = (options) => {
  const html = getReceiptHTML(options);
  const win = window.open('', '_blank', 'width=700,height=900,scrollbars=yes');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
};


/**
 * Generates and downloads an Order Confirmation PDF using declarative @react-pdf/renderer.
 */
export const generateInvoicePDF = async (options) => {
  const { targetItems = [], targetTotals = {}, targetOrderId = '', targetFormData = {}, targetShipping = 'Standard' } = options || {};
  const { AtlasInvoiceDocument, downloadReactPdfBlob } = await import('../../pdf/index.js');
  const subtotal = targetItems.reduce((acc, item) => acc + Number(item.lineTotal || 0), 0);
  const shippingCost = Number(targetTotals.shippingCost || 0);
  const total = subtotal + shippingCost;
  const dateLabel = new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });

  const docEl = React.createElement(AtlasInvoiceDocument, {
    orderId: String(targetOrderId || ''),
    customer: targetFormData,
    items: targetItems,
    subtotal,
    shippingLabel: String(targetShipping || 'Standard'),
    shippingCost,
    total,
    paymentMethod: targetFormData?.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Credit Card',
    dateLabel,
  });

  await downloadReactPdfBlob(docEl, `Atlas-Order-${targetOrderId || 'confirmation'}.pdf`);
};
