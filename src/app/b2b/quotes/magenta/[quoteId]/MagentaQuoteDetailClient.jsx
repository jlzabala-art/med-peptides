'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Box,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Search,
  Share2,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import CopyableId from '@/components/ui/CopyableId';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import {
  GcpDialog,
  GcpDialogContent,
} from '@/components/ui/primitives/GcpDialog';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import {
  documentsRepository,
  quotationRepository,
} from '@/repositories';
import {
  useActiveSuppliersQuery,
  useB2BCustomerProfileQuery,
  useLinkedSupplierRfqsQuery,
  useMarkQuoteSentMutation,
  useQuoteApprovalQuery,
  useInvalidateB2BQuotes,
} from '@/hooks/useB2BQuotesData';
import InternalSourcingPanel from './InternalSourcingPanel';
import { getCoaBadgeMeta, getQuoteCoaCoverage } from '@/lib/quotations/resolveQuoteCoaUrl';
import QuoteLineMobileCard from './QuoteLineMobileCard';
import { fmtUsd, MAGENTA_RECIPIENTS } from '../magentaQuotesData';

export default function MagentaQuoteDetailClient({ record, requestedId }) {
  const { canSeeCostTier } = useSurfacePolicy();
  const [showInternalAudit, setShowInternalAudit] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState([]);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [approvalOverride, setApprovalOverride] = useState(null);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
  const [approveForm, setApproveForm] = useState({
    approvedByName: record?.client?.contactName?.replace(/\s*\([^)]*\)\s*/g, '').trim() || '',
    approvedByEmail: record?.client?.contactEmail || '',
    poNumber: '',
    notes: '',
    confirmed: false,
  });
  const [isSupplierRfqOpen, setIsSupplierRfqOpen] = useState(false);
  const [supplierRfqNotes, setSupplierRfqNotes] = useState('');
  const [isCreatingSupplierRfq, setIsCreatingSupplierRfq] = useState(false);
  const [createdSupplierRfq, setCreatedSupplierRfq] = useState(null);
  const [suppliersOverride] = useState(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState('OLlBbQjgrj6tY7GmM2Jo');
  const [linkedRfqsOverride, setLinkedRfqsOverride] = useState(null);
  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [publishForm, setPublishForm] = useState({ sqId: '', discountPct: 25, commissionPct: 6, notes: '' });
  const [isPublishingQuote, setIsPublishingQuote] = useState(false);
  const [isConvertingPo, setIsConvertingPo] = useState(false);
  const [convertedPo, setConvertedPo] = useState(null);
  const [isSendHtmlOpen, setIsSendHtmlOpen] = useState(false);
  const [isSendingHtmlEmail, setIsSendingHtmlEmail] = useState(false);
  const [pendingSentConfirm, setPendingSentConfirm] = useState(null);
  const [isMarkingSent, setIsMarkingSent] = useState(false);

  const { invalidateQuoteApproval, invalidateSupplierRfqs } = useInvalidateB2BQuotes();
  const approvalQuery = useQuoteApprovalQuery(record?.recordId);
  const markSentMutation = useMarkQuoteSentMutation();
  const customerProfileQuery = useB2BCustomerProfileQuery('bioblend-compounding-pharmacy', Boolean(canSeeCostTier));
  const activeSuppliersQuery = useActiveSuppliersQuery(Boolean(canSeeCostTier));
  const linkedRfqsQuery = useLinkedSupplierRfqsQuery(record?.recordId, Boolean(canSeeCostTier));

  const approval = approvalOverride ?? approvalQuery.data ?? null;
  const isApproved = Boolean(approval && (approval.status === 'approved' || approval.approvedAt));
  const isSent = !isApproved && Boolean(approval && (approval.deliveryStatus === 'sent' || approval.lastSentAt));
  const formatChannelLabel = (ch) => {
    if (ch === 'whatsapp') return 'WhatsApp';
    if (ch === 'email_official') return 'Email (PDF)';
    if (ch === 'email_mailto') return 'Email';
    return 'Sent';
  };
  const effectiveStatus = isApproved ? 'approved' : isSent ? 'sent' : record?.status || 'active';
  const effectiveStatusLabel = isApproved ? 'Approved' : isSent ? 'Sent' : record?.typeLabel || 'Active Quote';
  const customerProfile = customerProfileQuery.data ?? null;
  const suppliersList = suppliersOverride ?? (Array.isArray(activeSuppliersQuery.data) ? activeSuppliersQuery.data : []);
  const linkedSupplierRfqs = linkedRfqsOverride ?? (Array.isArray(linkedRfqsQuery.data) ? linkedRfqsQuery.data : []);

  const liveRecipients = Array.isArray(customerProfile?.recipients) && customerProfile.recipients.length > 0
    ? customerProfile.recipients
    : MAGENTA_RECIPIENTS;
  const emailToList = liveRecipients.filter((r) => (r.role || 'to') === 'to').map((r) => r.email).filter(Boolean);
  const emailCcList = liveRecipients.filter((r) => r.role === 'cc').map((r) => r.email).filter(Boolean);

  const handleSendOfficialHtmlEmail = async () => {
    if (!record || isSendingHtmlEmail) return;
    setIsSendingHtmlEmail(true);
    try {
      const pdfRecord = customerProfile
        ? {
            ...record,
            client: {
              ...record.client,
              companyName: customerProfile.companyName || customerProfile.name || record.client?.companyName,
              trn: customerProfile.trn || record.client?.trn,
              paymentTerms: record.commercialTerms?.paymentTerms || record.client?.paymentTerms,
            },
          }
        : record;
      const sendRes = await quotationRepository.sendOfficialQuoteEmail({
        to: emailToList,
        cc: emailCcList,
        recipientName: 'Lynn and team',
        record: pdfRecord,
      });
      if (sendRes?.approval) {
        setApprovalOverride(sendRes.approval);
      }
      invalidateQuoteApproval(record.recordId);
      setIsSendHtmlOpen(false);
      toast.success(`Official HTML email + PDF sent to ${emailToList.join(', ')}`);
    } catch (err) {
      toast.error(err?.message || 'Could not send official email');
    } finally {
      setIsSendingHtmlEmail(false);
    }
  };

  const selectedSupplier = suppliersList.find((s) => s.id === selectedSupplierId) || null;

  const handleRequestSupplierQuote = async () => {
    if (!record || isCreatingSupplierRfq) return;
    setIsCreatingSupplierRfq(true);
    try {
      const targetName =
        selectedSupplier?.name || selectedSupplier?.companyName || record.supplierName || 'Lotusland Limited';
      const targetSlug =
        selectedSupplier?.slug ||
        targetName
          .toLowerCase()
          .replace(/\s+limited$/i, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') ||
        'lotusland';
      const result = await quotationRepository.requestSupplierQuote({
        sourceQuoteId: record.recordId,
        supplierId: selectedSupplierId || 'OLlBbQjgrj6tY7GmM2Jo',
        supplierName: targetName,
        supplierSlug: targetSlug,
        notes: supplierRfqNotes.trim(),
        items: (record.items || []).map((it) => ({
          name: it.apiName,
          quantityGrams: Number(it.quantityGrams || 0),
          casNumber: it.casNumber && it.casNumber !== 'Available on CoA' ? it.casNumber : '',
        })),
      });
      setCreatedSupplierRfq(result);
      invalidateSupplierRfqs(record.recordId);
      setLinkedRfqsOverride([
        {
          id: result.sqId,
          quotationNumber: result.sqId,
          supplierName: targetName,
          status: result.status || 'awaiting',
          totalQuantityGrams: result.totalQuantityGrams,
        },
        ...linkedSupplierRfqs,
      ]);
      toast.success(`Supplier RFQ ${result.sqId} created`);
    } catch (err) {
      toast.error(err?.message || 'Could not create supplier RFQ');
    } finally {
      setIsCreatingSupplierRfq(false);
    }
  };

  const handlePublishClientQuote = async () => {
    if (!record || !publishForm.sqId || isPublishingQuote) return;
    setIsPublishingQuote(true);
    try {
      const res = await quotationRepository.publishClientQuoteFromSupplier({
        sqId: publishForm.sqId,
        sourceQuoteId: record.recordId,
        clientSlug: 'magenta',
        discountPct: Number(publishForm.discountPct),
        commissionPct: Number(publishForm.commissionPct),
        notes: publishForm.notes.trim(),
      });
      toast.success(`Published client quote ${res.clientQuoteId} (${fmtUsd(res.grandTotalUSD)})`);
      setIsPublishOpen(false);
      setLinkedRfqsOverride(
        linkedSupplierRfqs.map((r) => (r.id === publishForm.sqId ? { ...r, status: 'published' } : r))
      );
    } catch (err) {
      toast.error(err?.message || 'Could not publish client quote');
    } finally {
      setIsPublishingQuote(false);
    }
  };

  const handleConvertToSupplierPo = async () => {
    if (!record || isConvertingPo) return;
    setIsConvertingPo(true);
    try {
      const latestSq = linkedSupplierRfqs[0] || null;
      const res = await quotationRepository.convertApprovedQuoteToSupplierPO({
        quoteId: record.recordId,
        sqId: latestSq?.id || '',
        supplierId: latestSq?.supplierId || 'OLlBbQjgrj6tY7GmM2Jo',
        supplierName: latestSq?.supplierName || record.supplierName || 'Lotusland Limited',
        items: (record.items || []).map((it) => ({
          name: it.apiName,
          quantityGrams: Number(it.quantityGrams || 0),
          unitPriceUsd: Number(it.unitPriceUSD || 0),
        })),
      });
      setConvertedPo(res);
      toast.success(
        res.alreadyConverted
          ? `Supplier PO ${res.poNumber} already exists`
          : `Supplier PO ${res.poNumber} created`
      );
    } catch (err) {
      toast.error(err?.message || 'Could not convert to supplier PO');
    } finally {
      setIsConvertingPo(false);
    }
  };

  const buildSupplierEmailDraft = () => {
    const lines = (record?.items || [])
      .map((it) => `- ${it.apiName}: ${it.quantityGrams} g`)
      .join('\n');
    const subject = `RFQ ${createdSupplierRfq?.sqId || ''} — Bulk API Pricing Request`.trim();
    const portalLink =
      createdSupplierRfq?.supplierPortalUrl && typeof window !== 'undefined'
        ? `\n\nPortal link: ${window.location.origin}${createdSupplierRfq.supplierPortalUrl}`
        : '';
    const body = `Dear ${record?.supplierName || 'Lotusland'} team,\n\nPlease provide your best bulk pricing and lead time for the following items:\n\n${lines}${supplierRfqNotes.trim() ? `\n\nNotes: ${supplierRfqNotes.trim()}` : ''}${portalLink}\n\nBest regards,\nJose Luis Zabala`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const showAudit = Boolean(canSeeCostTier && showInternalAudit);

  const handleDownloadCommercialPdf = async () => {
    if (!record || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const [{ downloadReactPdfBlob }, { AtlasCommercialQuoteDocument }] = await Promise.all([
        import('@/pdf'),
        import('@/pdf/AtlasCommercialQuoteDocument'),
      ]);
      const pdfRecord = customerProfile
        ? {
            ...record,
            client: {
              ...record.client,
              companyName: customerProfile.companyName || customerProfile.name || record.client?.companyName,
              trn: customerProfile.trn || record.client?.trn,
              paymentTerms: customerProfile.paymentTerms || record.client?.paymentTerms,
            },
          }
        : record;
      await downloadReactPdfBlob(
        <AtlasCommercialQuoteDocument record={pdfRecord} />,
        `${record.recordId}-commercial-proposal.pdf`
      );
      toast.success('Commercial PDF downloaded');
    } catch (err) {
      console.error('Commercial PDF error:', err);
      toast.error('Could not generate PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleSubmitApproval = async (e) => {
    e.preventDefault();
    if (!record || isSubmittingApproval) return;
    if (!approveForm.approvedByName.trim() || !approveForm.approvedByEmail.trim()) {
      toast.error('Please enter your name and email');
      return;
    }
    if (!approveForm.confirmed) {
      toast.error('Please confirm approval of the quotation');
      return;
    }
    setIsSubmittingApproval(true);
    try {
      const { approval: nextApproval, alreadyApproved } = await quotationRepository.approveQuote({
        quoteId: record.recordId,
        clientSlug: 'magenta',
        approvedByName: approveForm.approvedByName.trim(),
        approvedByEmail: approveForm.approvedByEmail.trim(),
        poNumber: approveForm.poNumber.trim(),
        notes: approveForm.notes.trim(),
        grandTotalUSD: Number(record.grandTotalUSD || 0),
      });
      if (nextApproval) setApprovalOverride(nextApproval);
      invalidateQuoteApproval(record.recordId);
      setIsApproveOpen(false);
      toast.success(
        alreadyApproved ? 'This quotation was already approved' : 'Quotation approved — thank you!'
      );
    } catch (err) {
      toast.error(err?.message || 'Could not submit approval');
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  useEffect(() => {
    if (!record?.recordId) return;
    let active = true;
    documentsRepository
      .listDocumentsByEntity({ entityId: record.recordId, maxLimit: 20 })
      .then((docs) => {
        if (active) setAttachedDocs(Array.isArray(docs) ? docs : []);
      })
      .catch(() => {
        if (active) setAttachedDocs([]);
      });
    return () => {
      active = false;
    };
  }, [record?.recordId]);

  const handleShareByEmail = async () => {
    if (!record) return;
    // 1. Download the economic proposal PDF so the user can attach it cleanly
    await handleDownloadCommercialPdf();
    // 2. Build pre-filled email draft using live customerProfile.recipients or fallback
    const liveRecipients = Array.isArray(customerProfile?.recipients) && customerProfile.recipients.length > 0
      ? customerProfile.recipients
      : MAGENTA_RECIPIENTS;
    const toList = liveRecipients.filter((r) => (r.role || 'to') === 'to').map((r) => r.email).filter(Boolean);
    const ccList = liveRecipients.filter((r) => r.role === 'cc').map((r) => r.email).filter(Boolean);
    const shareUrl = `https://www.atlashealth-services.com/b2b/quotes/magenta/${encodeURIComponent(record.recordId)}`;
    const supplierLabel = record.supplierName || 'Lotusland Limited';
    const itemCount = Array.isArray(record.items) ? record.items.length : 0;
    const validUntilLabel = record.validUntil || 'Subject to confirmation';
    const incotermLabel = record.commercialTerms?.incoterm || 'EXW (Ex-Works)';
    const paymentLabel = record.commercialTerms?.paymentTerms || '100% upon PO issuance (payment against Purchase Order)';
    const subject = `Quotation ${record.recordId} | ${supplierLabel} — ${itemCount} Bulk Peptide APIs (${record.totalQuantityGrams} g) | Valid until ${validUntilLabel}`;
    const itemBullets = (Array.isArray(record.items) ? record.items : []).map(
      (it) => `  • ${it.apiName || it.name || 'API'} (${it.quantityGrams} g)`
    );
    const body = [
      'Dear Lynn and team,',
      '',
      `Thank you for your inquiry. Please find our official commercial quotation from ${supplierLabel} for your requested bulk peptide API allocation (${itemCount} items, ${record.totalQuantityGrams} g total).`,
      '',
      'QUOTATION SUMMARY',
      `• Reference: ${record.recordId}`,
      `• Supplier: ${supplierLabel}`,
      `• Scope: ${itemCount} Bulk API Principles (${record.totalQuantityGrams} g net mass — ≥98.5% RP-HPLC grade)`,
      ...itemBullets,
      `• Total Proposal: ${fmtUsd(record.grandTotalUSD)} USD`,
      `• Incoterms: ${incotermLabel}`,
      `• Payment Terms: ${paymentLabel}`,
      `• Validity: ${validUntilLabel}`,
      '',
      'ONLINE PROPOSAL & 1-CLICK APPROVAL',
      '• Review full line-item pricing, verified CAS numbers, and technical references online:',
      `  ${shareUrl}`,
      '• Confirm your order directly online in one click using the "Approve Offer" button.',
      '',
      'ATTACHED DOCUMENTATION',
      `• A clean PDF copy (${record.recordId}-commercial-proposal.pdf) is attached for your internal records and approval workflow.`,
      '',
      'NEXT STEPS',
      '• Approve the quotation directly via the link above, or reply to this email with your Purchase Order.',
      '• Reach out anytime if you require COA documentation, batch availability, or a brief review call.',
      '',
      'Best regards,',
    ].join('\r\n');
    // Use encodeURIComponent (%20) instead of URLSearchParams (+) so Apple Mail never renders literal "+"
    const queryParts = [];
    if (ccList.length > 0) queryParts.push(`cc=${encodeURIComponent(ccList.join(','))}`);
    queryParts.push(`subject=${encodeURIComponent(subject)}`);
    queryParts.push(`body=${encodeURIComponent(body)}`);
    const mailtoHref = `mailto:${toList.join(',')}?${queryParts.join('&')}`;
    if (typeof window !== 'undefined') {
      window.location.href = mailtoHref;
    }
    if (canSeeCostTier) {
      setPendingSentConfirm({
        channel: 'email_mailto',
        recipientSummary: [...toList, ...ccList].join(', ').slice(0, 180),
      });
    }
    toast.success('PDF downloaded — attach it to the opened email draft');
  };

  const handleMarkSent = async (channel, recipientSummary = '') => {
    if (!record || isMarkingSent) return;
    setIsMarkingSent(true);
    try {
      const updated = await markSentMutation.mutateAsync({
        quoteId: record.recordId,
        clientSlug: record.clientSlug || 'magenta',
        channel,
        recipientSummary,
      });
      if (updated) setApprovalOverride(updated);
      setPendingSentConfirm(null);
      toast.success(`Marked as Sent via ${formatChannelLabel(channel)}`);
    } catch (err) {
      toast.error(err?.message || 'Could not update delivery status');
    } finally {
      setIsMarkingSent(false);
    }
  };

  const handleShareByWhatsApp = () => {
    if (!record) return;
    const primaryRecipient = liveRecipients.find((r) => (r.role || 'to') === 'to') || liveRecipients[0];
    const cleanPhone = String(primaryRecipient?.phone || '').replace(/[^\d]/g, '');
    const supplierLabel = record.supplierName || 'Lotusland Limited';
    const itemCount = Array.isArray(record.items) ? record.items.length : 0;
    const validUntilLabel = record.validUntil || '2027-03-24';
    const shareUrl = `https://www.atlashealth-services.com/b2b/quotes/magenta/${encodeURIComponent(record.recordId)}`;
    const coaCoverage = getQuoteCoaCoverage(record.items);
    const waText = [
      'Hello Lynn and team,',
      '',
      `Sharing our official quotation *${record.recordId}* from *${supplierLabel}*:`,
      '',
      `• Scope: ${itemCount} bulk peptide APIs (${record.totalQuantityGrams} g total)`,
      `• Total: *${fmtUsd(record.grandTotalUSD)} USD*`,
      ...(coaCoverage.available > 0 ? [`• Quality Pack: ${coaCoverage.available}/${coaCoverage.total} batch CoAs available online & in PDF`] : []),
      `• Terms: ${record.commercialTerms?.incoterm || 'EXW (Ex-Works)'} · ${record.commercialTerms?.paymentTerms || '100% upon PO issuance'}`,
      `• Valid until: ${validUntilLabel}`,
      '',
      'Review specs, CAS numbers & approve online in 1 click:',
      shareUrl,
      '',
      'Please let us know if you need updated lot-specific CoAs or would like to proceed.',
    ].join('\n');
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`
      : `https://wa.me/?text=${encodeURIComponent(waText)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
    if (canSeeCostTier) {
      setPendingSentConfirm({
        channel: 'whatsapp',
        recipientSummary: primaryRecipient?.phone || primaryRecipient?.name || 'WhatsApp',
      });
    }
    toast.success('WhatsApp message prepared');
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/b2b/quotes/magenta/${encodeURIComponent(record?.recordId || '')}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  if (!record) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
        <PublicUnifiedHeader
          brandHref="/b2b/quotes/magenta"
          loginRedirect="/b2b/quotes/magenta"
          hideCurrencySelector={true}
          hideAccountManager={true}
          breadcrumb={[
            { label: 'B2B Quotations' },
            { label: 'Magenta Summary', href: '/b2b/quotes/magenta' },
            { label: requestedId || 'Not Found' },
          ]}
        />
        <main className="atlas-page-shell" style={{ flex: 1, width: '100%', padding: '2rem 1rem' }}>
          <EmptyState
            icon={Search}
            title="Quotation not found"
            subtitle={`No Magenta quotation or invoice matches reference "${requestedId}".`}
            action={{ label: 'Back to All Quotes & History', href: '/b2b/quotes/magenta' }}
          />
        </main>
      </div>
    );
  }

  const lineColumns = [
    {
      key: 'itemNumber',
      header: '#',
      label: '#',
      width: '5%',
      align: 'center',
      render: (val) => (
        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>{val}</span>
      ),
    },
    {
      key: 'apiName',
      header: 'API Active Principle & CAS',
      label: 'API Active Principle & CAS',
      width: showAudit ? '28%' : '36%',
      render: (_val, row) => {
        const coa = getCoaBadgeMeta(row);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span style={{ fontWeight: 800, color: '#003666', fontSize: '0.90rem' }}>{row.apiName}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.70rem', color: '#64748b' }}>
              <span>CAS: {row.casNumber} · {row.grade}</span>
              {coa && (
                <a
                  href={coa.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={coa.qaNote || `Batch ${coa.batchNumber || '—'} · Retest ${coa.retestDate || '—'}`}
                  style={{
                    color: coa.tone.color,
                    fontWeight: 700,
                    textDecoration: 'none',
                    border: `1px solid ${coa.tone.border}`,
                    backgroundColor: coa.tone.bg,
                    borderRadius: '4px',
                    padding: '1px 6px',
                    fontSize: '0.66rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {coa.label}
                </a>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'therapeuticClass',
      header: 'Category',
      label: 'Category',
      width: '19%',
      render: (val) => (
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 650,
            backgroundColor: '#eff6ff',
            color: '#1e40af',
            padding: '2px 8px',
            borderRadius: '4px',
            display: 'inline-block',
          }}
        >
          {val}
        </span>
      ),
    },
    {
      key: 'quantityGrams',
      header: 'Qty (g)',
      label: 'Qty (g)',
      width: '10%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#0f172a' }}>{val} g</span>,
    },
    ...(showAudit
      ? [
          {
            key: 'lotuslandUnitCostUSD',
            header: 'Net Cost / g',
            label: 'Net Cost / g',
            width: '12%',
            align: 'right',
            render: (val) => (
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.84rem' }}>
                  {fmtUsd(val)}
                </span>
                <div style={{ fontSize: '0.64rem', color: '#64748b' }}>Admin Only</div>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'unitPriceUSD',
      header: showAudit ? 'Quoted / g (+6%)' : 'Unit Price (USD / g)',
      label: 'Unit Price (USD / g)',
      width: showAudit ? '12%' : '15%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#166534' }}>{fmtUsd(val)}</span>,
    },
    {
      key: 'lineTotalUSD',
      header: 'Line Total (USD)',
      label: 'Line Total (USD)',
      width: '15%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 850, color: '#003666' }}>{fmtUsd(val)}</span>,
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/b2b/quotes/magenta"
        loginRedirect={`/b2b/quotes/magenta/${encodeURIComponent(record.recordId)}`}
        hideCurrencySelector={true}
        hideAccountManager={true}
        hideCopyButton={true}
        breadcrumb={
          record.clientSlug === 'sample'
            ? [{ label: 'B2B Proposals' }, { label: record.recordId }]
            : [
                { label: 'Magenta Quotes', href: '/b2b/quotes/magenta' },
                { label: record.recordId },
              ]
        }
        extraActions={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {canSeeCostTier && (
              <button
                type="button"
                onClick={() => setShowInternalAudit(!showInternalAudit)}
                className="puh-btn puh-btn-ghost"
                title="Admin only: toggle internal cost & commission audit"
              >
                <span className="puh-btn-label">{showAudit ? 'Admin Audit (ON)' : 'Client View'}</span>
              </button>
            )}
            {canSeeCostTier && (
              <button
                type="button"
                onClick={() => {
                  setCreatedSupplierRfq(null);
                  setIsSupplierRfqOpen(true);
                }}
                className="puh-btn puh-btn-ghost"
                title="Admin only: create a confidential RFQ for Lotusland (no client name or margin exposed)"
              >
                <span className="puh-btn-label">Request Supplier Quote</span>
              </button>
            )}
            {canSeeCostTier && (
              <button
                type="button"
                onClick={() => setIsSendHtmlOpen(true)}
                className="puh-btn puh-btn-ghost"
                title="Admin only: send official HTML email with PDF attached via Resend"
              >
                <Mail size={14} />
                <span className="puh-btn-label">Send Official</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="puh-btn puh-btn-ghost"
              title="Copy shareable quotation URL"
            >
              <Share2 size={14} />
              <span className="puh-btn-label">Copy Link</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCommercialPdf}
              disabled={isDownloadingPdf}
              className="puh-btn puh-btn-ghost"
              title="Download commercial proposal PDF (economic table only)"
            >
              <Download size={14} />
              <span className="puh-btn-label">{isDownloadingPdf ? 'Generating...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareByEmail}
              disabled={isDownloadingPdf}
              className="puh-btn puh-btn-ghost"
              title="Download PDF & open pre-filled email draft"
            >
              <Mail size={14} />
              <span className="puh-btn-label">Email</span>
            </button>
            <button
              type="button"
              onClick={handleShareByWhatsApp}
              className="puh-btn puh-btn-ghost mq-btn-wa"
              title="Open pre-filled WhatsApp message"
            >
              <MessageCircle size={14} />
              <span className="puh-btn-label">WhatsApp</span>
            </button>
            {record.recordType === 'active_quote' && !isApproved && (
              <button
                type="button"
                onClick={() => setIsApproveOpen(true)}
                className="puh-btn"
                style={{ background: '#003666', border: '1px solid #003666', color: '#ffffff', fontWeight: 700 }}
              >
                <CheckCircle2 size={14} />
                <span className="puh-btn-label">Approve Offer</span>
              </button>
            )}
          </div>
        }
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', paddingBottom: '5.5rem' }}>
        <AtlasLeftRailLayout
          title={record.supplierName}
          status={effectiveStatus}
          statusLabel={effectiveStatusLabel}
          entityId={record.recordId}
          storageKey="atlas_rail_magenta_quote_detail_v1"
          propertiesTitle="Quotation Details"
          properties={[
            { label: 'Supplier', value: record.supplierName },
            { label: 'Client', value: record.clientSlug === 'sample' ? 'Sample Partner (Demo)' : 'Magenta Pharma' },
            { label: 'Reference', value: record.recordId, copyable: true },
            { label: 'Date', value: record.date },
            { label: 'Validity', value: record.validUntil || 'Historical' },
            { label: 'Total', value: fmtUsd(record.grandTotalUSD) },
            ...(approval?.lastSentAt
              ? [{ label: 'Delivery', value: `${formatChannelLabel(approval.lastSentChannel)} · ${String(approval.lastSentAt).slice(0, 10)}` }]
              : []),
          ]}
          links={[
            { label: '← All Quotes & History', href: '/b2b/quotes/magenta' },
            { label: 'Brief: Short Peptide Bioregulators', href: '/blog/khavinson-short-peptide-bioregulators-cartalax-thymogen-testagen-cardiogen' },
            { label: 'Brief: Thymic Peptides (Thymulin)', href: '/blog/thymic-peptides-immunity' },
          ]}
          mobileTriggerLabel="Quote Details"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <Breadcrumb
                items={
                  record.clientSlug === 'sample'
                    ? [{ label: 'B2B Proposals' }, { label: 'Sample Preview' }, { label: record.recordId }]
                    : [
                        { label: 'B2B Quotations' },
                        { label: 'Magenta Quotations & History', href: '/b2b/quotes/magenta' },
                        { label: record.recordId },
                      ]
                }
              />
              {record.clientSlug !== 'sample' && (
                <Link
                  href="/b2b/quotes/magenta"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.80rem',
                    fontWeight: 700,
                    color: '#003666',
                    backgroundColor: '#ffffff',
                    border: '1px solid #dadce0',
                    borderRadius: '6px',
                    padding: '6px 12px',
                    textDecoration: 'none',
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>All Quotes &amp; History</span>
                </Link>
              )}
            </div>

            <style>{`
              .mq-btn-wa:hover {
                color: #16a34a !important;
                border-color: #86efac !important;
                background-color: #f0fdf4 !important;
              }
              .mq-mobile-actions {
                display: none;
              }
              @media (max-width: 900px) {
                .mq-mobile-actions {
                  display: grid;
                  grid-template-columns: repeat(2, minmax(0, 1fr));
                  gap: 8px;
                  width: 100%;
                }
                .mq-mobile-actions .mq-btn-primary {
                  grid-column: 1 / -1;
                  order: -1;
                }
                .mq-mobile-actions button {
                  min-height: 44px;
                  padding: 0 8px !important;
                  justify-content: center;
                  font-size: 0.80rem !important;
                  white-space: nowrap;
                }
                .mq-header-date {
                  text-align: left !important;
                  width: 100%;
                  padding-top: 6px;
                  border-top: 1px solid #f1f5f9;
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  flex-wrap: wrap;
                  gap: 6px;
                }
              }
            `}</style>
            <div className="no-print mq-mobile-actions">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="gcp-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 12px', fontSize: '0.82rem', fontWeight: 700 }}
              >
                <Share2 size={15} />
                <span>Copy Link</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCommercialPdf}
                disabled={isDownloadingPdf}
                className="gcp-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 12px', fontSize: '0.82rem', fontWeight: 700 }}
              >
                <Download size={15} />
                <span>{isDownloadingPdf ? 'Generating...' : 'PDF'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareByEmail}
                disabled={isDownloadingPdf}
                className="gcp-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 12px', fontSize: '0.82rem', fontWeight: 700 }}
              >
                <Mail size={15} />
                <span>Email</span>
              </button>
              <button
                type="button"
                onClick={handleShareByWhatsApp}
                className="gcp-btn-secondary mq-btn-wa"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 12px', fontSize: '0.82rem', fontWeight: 700 }}
              >
                <MessageCircle size={15} />
                <span>WhatsApp</span>
              </button>
              {record.recordType === 'active_quote' && !isApproved && (
                <button
                  type="button"
                  onClick={() => setIsApproveOpen(true)}
                  className="gcp-btn-primary mq-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 14px', fontSize: '0.82rem', fontWeight: 700 }}
                >
                  <CheckCircle2 size={15} />
                  <span>Approve Offer</span>
                </button>
              )}
            </div>

            {canSeeCostTier && pendingSentConfirm && (
              <div
                className="no-print"
                style={{
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '0.82rem',
                  color: '#003666',
                }}
              >
                <span>
                  Did you finish sending via <strong>{formatChannelLabel(pendingSentConfirm.channel)}</strong>? Confirm to update status to <strong>Sent</strong>.
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    disabled={isMarkingSent}
                    onClick={() => handleMarkSent(pendingSentConfirm.channel, pendingSentConfirm.recipientSummary)}
                    className="gcp-btn-primary"
                    style={{ minHeight: '34px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 700 }}
                  >
                    {isMarkingSent ? 'Updating...' : `Mark as Sent (${formatChannelLabel(pendingSentConfirm.channel)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingSentConfirm(null)}
                    className="gcp-btn-secondary"
                    style={{ minHeight: '34px', padding: '0 10px', fontSize: '0.78rem' }}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {isApproved && (
              <div
                style={{
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #86efac',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  color: '#166534',
                  fontSize: '0.82rem',
                  fontWeight: 650,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <CheckCircle2 size={16} color="#16a34a" />
                  <span>
                    Approved by {approval.approvedByName} ({approval.approvedByEmail})
                    {approval.approvedAt ? ` · ${String(approval.approvedAt).slice(0, 10)}` : ''}
                    {approval.poNumber ? ` · PO: ${approval.poNumber}` : ''}
                  </span>
                </div>
                {canSeeCostTier && (
                  convertedPo?.poNumber || approval.poId ? (
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#003666' }}>
                      Supplier PO: <CopyableId value={convertedPo?.poNumber || approval.poId} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isConvertingPo}
                      onClick={handleConvertToSupplierPo}
                      style={{
                        minHeight: '34px',
                        padding: '0 12px',
                        borderRadius: '6px',
                        border: '1px solid #003666',
                        background: '#003666',
                        color: '#ffffff',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isConvertingPo ? 'Creating PO...' : 'Convert to Supplier PO'}
                    </button>
                  )
                )}
              </div>
            )}

            {canSeeCostTier && (
              <InternalSourcingPanel
                supplierRfqs={linkedSupplierRfqs}
                onOpenPublish={(sq) => {
                  setPublishForm({ sqId: sq.id, discountPct: 25, commissionPct: 6, notes: '' });
                  setIsPublishOpen(true);
                }}
              />
            )}

            {/* ── Header Metadata Card ── */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                padding: '1.25rem 1.5rem',
                boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <StatusBadge status={effectiveStatus} label={effectiveStatusLabel} />
                    {approval?.lastSentAt && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 650,
                          color: '#1d4ed8',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '999px',
                          padding: '2px 8px',
                        }}
                      >
                        Sent via {formatChannelLabel(approval.lastSentChannel)} · {String(approval.lastSentAt).slice(0, 10)}
                      </span>
                    )}
                    <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      Reference: <CopyableId value={record.recordId} />
                    </span>
                  </div>
                  <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#003666' }}>
                    {record.clientSlug === 'sample'
                      ? `${record.supplierName} · Sample Commercial Proposal (Demo)`
                      : `${record.supplierName} · Official Quotation for Magenta`}
                  </h1>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                    Bulk API supply documentation for {record.client.companyName}.
                  </p>
                </div>

                <div className="mq-header-date" style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.70rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                    Date
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 750, color: '#0f172a' }}>{record.date}</div>
                  {record.validUntil && (
                    <div style={{ fontSize: '0.72rem', color: record.status === 'active' ? '#d97706' : '#64748b', fontWeight: 650, marginTop: '2px' }}>
                      Valid until: {record.validUntil}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1rem',
                  marginTop: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Supplier
                  </div>
                  <div style={{ fontWeight: 750, color: '#0f172a', fontSize: '0.84rem' }}>{record.supplierName}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                    {record.commercialTerms?.incoterm || 'EXW (Ex-Works)'}
                  </div>
                </div>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Billed To (Client)
                  </div>
                  <div style={{ fontWeight: 750, color: '#0f172a', fontSize: '0.84rem' }}>{record.client.companyName}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                    {record.client.contactName ? `Attn: ${record.client.contactName} · ` : ''}
                    TRN: {record.client.trn}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '2px' }}>
                    Terms: {record.client.paymentTerms}
                  </div>
                </div>
              </div>
            </div>

            {/* ── 4 Clean KPIs ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Amount (USD)
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  {fmtUsd(record.grandTotalUSD)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 650, marginTop: '2px' }}>
                  Supplier: {record.supplierName}
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Quantity
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {record.totalQuantityGrams} g
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>Net API Mass</div>
              </div>

              {showAudit && record.isOfficialQuote ? (
                <>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Net Cost (-25%)
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0284c7', marginTop: '3px' }}>
                      {fmtUsd(record.lotuslandNetCostUSD)}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>Admin Only</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Commission (+6%)
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#16a34a', marginTop: '3px' }}>
                      +{fmtUsd(record.mediluxeGrossMarginUSD)}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 700, marginTop: '2px' }}>
                      Admin Only · Mediluxe
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Line Items
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                      {record.items.length}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>Bulk API Principles</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Validity / Status
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: record.status === 'active' ? '#16a34a' : '#64748b', marginTop: '3px' }}>
                      {record.validUntil || record.statusLabel}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                      {record.isOfficialQuote ? 'EXW (Ex-Works)' : 'Completed Supply'}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ── Line Items Table ── */}
            <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Box size={16} color="#003666" />
                  <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Quotation Line Items ({record.items.length} Active Principles)
                  </span>
                </div>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  Incoterm: EXW (Ex-Works) · Payment against PO
                </span>
              </div>

              <DataTable
                data={record.items}
                columns={lineColumns}
                keyField="itemNumber"
                mobileCardComponent={QuoteLineMobileCard}
                emptyMessage="No items in this quotation."
              />

              <div style={{ padding: '14px 18px', backgroundColor: '#f8fafc', borderTop: '2px solid #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  All {record.items.length} APIs supplied with batch Certificate of Analysis (HPLC &amp; MS identity).
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                    Grand Total (USD):
                  </span>
                  <div style={{ fontSize: '1.30rem', fontWeight: 850, color: '#003666' }}>
                    {fmtUsd(record.grandTotalUSD)} USD
                  </div>
                </div>
              </div>
            </div>

            {(() => {
              const coaCov = getQuoteCoaCoverage(record.items);
              if (coaCov.available === 0) return null;
              const pendingTotal = coaCov.pendingCount + coaCov.expiringCount + coaCov.expiredCount;
              return (
                <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                        Quality &amp; Compliance Documentation (QA Pack)
                      </span>
                      <StatusBadge
                        status={coaCov.allVerified ? 'approved' : 'pending'}
                        label={`${coaCov.available}/${coaCov.total} CoAs · ${coaCov.verifiedCount} Verified${pendingTotal > 0 ? ` · ${pendingTotal} Pending QA` : ''}`}
                      />
                    </div>
                    <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <a
                        href={`/api/quotations/${encodeURIComponent(record.recordId)}/qa-pack?format=index`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gcp-btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '36px', padding: '0 10px', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
                      >
                        <FileText size={14} />
                        <span>QA Index (PDF)</span>
                      </a>
                      <a
                        href={`/api/quotations/${encodeURIComponent(record.recordId)}/qa-pack`}
                        download
                        className="gcp-btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '36px', padding: '0 10px', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
                      >
                        <Download size={14} />
                        <span>Download All CoAs (ZIP)</span>
                      </a>
                    </div>
                  </div>
                  {coaCov.flaggedItems.length > 0 && (
                    <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '10px 12px', fontSize: '0.76rem', color: '#92400e' }}>
                      <div style={{ fontWeight: 700, marginBottom: '4px' }}>Open Manufacturer Confirmation / Re-issue Items</div>
                      <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        {coaCov.flaggedItems.map((f) => (
                          <li key={`${f.name}-${f.batchNumber}`}>
                            <strong>{f.name}</strong> (Batch <code>{f.batchNumber}</code>): {f.note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })()}

            {attachedDocs.length > 0 && (
              <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '12px 16px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Attached Documents ({attachedDocs.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {attachedDocs.map((d) => (
                    <a
                      key={d.id}
                      href={d.downloadUrl || d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 600, color: '#1a73e8', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '6px 10px', textDecoration: 'none' }}
                    >
                      <FileText size={13} />
                      <span>{d.title || d.documentType || d.id}</span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AtlasLeftRailLayout>
      </main>

      <GcpDialog open={isApproveOpen} onOpenChange={setIsApproveOpen}>
        <GcpDialogContent size="md">
          <form onSubmit={handleSubmitApproval} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.10rem', fontWeight: 800, color: '#003666' }}>
                Approve Quotation {record.recordId}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                {record.supplierName} · {record.totalQuantityGrams} g · {fmtUsd(record.grandTotalUSD)} USD
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Full Name *</label>
              <input
                type="text"
                required
                value={approveForm.approvedByName}
                onChange={(e) => setApproveForm((f) => ({ ...f, approvedByName: e.target.value }))}
                style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Business Email *</label>
              <input
                type="email"
                required
                value={approveForm.approvedByEmail}
                onChange={(e) => setApproveForm((f) => ({ ...f, approvedByEmail: e.target.value }))}
                style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>PO Number (optional)</label>
              <input
                type="text"
                value={approveForm.poNumber}
                onChange={(e) => setApproveForm((f) => ({ ...f, poNumber: e.target.value }))}
                placeholder="e.g. PO-2026-1042"
                style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Notes (optional)</label>
              <textarea
                rows={2}
                value={approveForm.notes}
                onChange={(e) => setApproveForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Notes or comments..."
                style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem', resize: 'vertical' }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.80rem', color: '#334155', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={approveForm.confirmed}
                onChange={(e) => setApproveForm((f) => ({ ...f, confirmed: e.target.checked }))}
                style={{ marginTop: '2px' }}
              />
              <span>I confirm approval of this commercial quotation ({fmtUsd(record.grandTotalUSD)} USD).</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '6px' }}>
              <button
                type="button"
                onClick={() => setIsApproveOpen(false)}
                style={{ minHeight: '42px', padding: '0 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingApproval}
                style={{ minHeight: '42px', padding: '0 16px', borderRadius: '6px', border: '1px solid #003666', background: '#003666', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                {isSubmittingApproval ? 'Submitting...' : 'Confirm Approval'}
              </button>
            </div>
          </form>
        </GcpDialogContent>
      </GcpDialog>

      <GcpDialog open={isSupplierRfqOpen} onOpenChange={setIsSupplierRfqOpen}>
        <GcpDialogContent size="md">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.10rem', fontWeight: 800, color: '#003666' }}>
                Request Supplier Quote ({record.supplierName})
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                Confidential sourcing request — client name, selling prices, and margins are NOT included.
              </p>
            </div>

            {!createdSupplierRfq ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
                    Supplier
                  </label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem', backgroundColor: '#ffffff' }}
                  >
                    {suppliersList.length > 0 ? (
                      suppliersList.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          {sup.name || sup.companyName || sup.id}
                        </option>
                      ))
                    ) : (
                      <option value="OLlBbQjgrj6tY7GmM2Jo">{record.supplierName || 'Lotusland Limited'}</option>
                    )}
                  </select>
                </div>

                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px', backgroundColor: '#f8fafc', fontSize: '0.80rem' }}>
                  {(record.items || []).map((it) => (
                    <div key={it.itemNumber} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                      <span style={{ fontWeight: 650, color: '#0f172a' }}>{it.apiName}</span>
                      <span style={{ color: '#475569' }}>{it.quantityGrams} g</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
                    Notes for Supplier (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={supplierRfqNotes}
                    onChange={(e) => setSupplierRfqNotes(e.target.value)}
                    placeholder="Lead time, CoA requirements, packaging..."
                    style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setIsSupplierRfqOpen(false)}
                    style={{ minHeight: '42px', padding: '0 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingSupplierRfq}
                    onClick={handleRequestSupplierQuote}
                    style={{ minHeight: '42px', padding: '0 16px', borderRadius: '6px', border: '1px solid #003666', background: '#003666', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {isCreatingSupplierRfq ? 'Creating...' : 'Create Supplier RFQ'}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '6px', padding: '10px 12px', fontSize: '0.82rem', color: '#166534' }}>
                  <strong>Created:</strong> <CopyableId value={createdSupplierRfq.sqId} /> (status: <code>awaiting</code>)
                </div>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <a
                    href={buildSupplierEmailDraft()}
                    style={{ minHeight: '42px', padding: '0 16px', borderRadius: '6px', border: '1px solid #003666', background: '#003666', color: '#ffffff', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                  >
                    Open Email Draft
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsSupplierRfqOpen(false)}
                    style={{ minHeight: '42px', padding: '0 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </GcpDialogContent>
      </GcpDialog>

      <GcpDialog open={isPublishOpen} onOpenChange={setIsPublishOpen}>
        <GcpDialogContent size="sm">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#003666' }}>
                Publish Client Quote
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                From supplier RFQ <CopyableId value={publishForm.sqId} />. Discount &amp; commission remain strictly internal.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Supplier Discount (%)</label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  step="0.5"
                  value={publishForm.discountPct}
                  onChange={(e) => setPublishForm((f) => ({ ...f, discountPct: e.target.value }))}
                  style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Commission (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={publishForm.commissionPct}
                  onChange={(e) => setPublishForm((f) => ({ ...f, commissionPct: e.target.value }))}
                  style={{ minHeight: '42px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>Notes (optional)</label>
              <textarea
                rows={2}
                value={publishForm.notes}
                onChange={(e) => setPublishForm((f) => ({ ...f, notes: e.target.value }))}
                style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem', resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
              <button
                type="button"
                onClick={() => setIsPublishOpen(false)}
                style={{ minHeight: '42px', padding: '0 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPublishingQuote}
                onClick={handlePublishClientQuote}
                style={{ minHeight: '42px', padding: '0 16px', borderRadius: '6px', border: '1px solid #003666', background: '#003666', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                {isPublishingQuote ? 'Publishing...' : 'Publish Quote'}
              </button>
            </div>
          </div>
        </GcpDialogContent>
      </GcpDialog>

      <GcpDialog open={isSendHtmlOpen} onOpenChange={setIsSendHtmlOpen}>
        <GcpDialogContent size="sm">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#003666' }}>
                Send Official HTML Email + PDF
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                Sends the executive React Email summary (7 items, EXW, payment against PO, online approval button &amp; clinical briefs) with the PDF automatically attached.
              </p>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px', fontSize: '0.78rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div><strong>TO:</strong> {emailToList.join(', ')}</div>
              {emailCcList.length > 0 && <div><strong>CC:</strong> {emailCcList.join(', ')}</div>}
              <div><strong>Attachment:</strong> {record.recordId}-commercial-proposal.pdf</div>
              <div><strong>Reply-To:</strong> jose@mediluxeme.com</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setIsSendHtmlOpen(false)}
                style={{ minHeight: '40px', padding: '0 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSendingHtmlEmail}
                onClick={handleSendOfficialHtmlEmail}
                style={{ minHeight: '40px', padding: '0 16px', borderRadius: '6px', border: '1px solid #003666', background: '#003666', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                {isSendingHtmlEmail ? 'Sending...' : 'Send Email + PDF'}
              </button>
            </div>
          </div>
        </GcpDialogContent>
      </GcpDialog>
    </div>
  );
}
