'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Building2,
  ExternalLink,
  FlaskConical,
  Loader2,
  Package,
  ClipboardList,
  ShieldCheck,
} from '@/lib/icons';
import { useEntityInspector } from '@/context/EntityInspectorContext';
import { useAuth } from '@/context/AuthContext';
import { canInspectEntityType } from '@/lib/entityInspector';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';

const SupplierQuotationDetailDrawer = dynamic(
  () => import('@/components/admin/quotations/SupplierQuotationDetailDrawer'),
  { ssr: false }
);

/**
 * EntityInspectorHost
 * ─────────────────────────────────────────────────────────────────────────────
 * Global slide-over side drawer bound to `?inspect=type:id` via EntityInspectorContext.
 * Lets any screen open a related Product, Supplier, Supplier Quotation, or Protocol
 * without losing table filters or navigation state (Rule #80 + Rule #73 guard).
 */
export default function EntityInspectorHost() {
  const { activeEntity, openEntity, closeEntity } = useEntityInspector();
  const { isAdmin, activeRole } = useAuth();
  const isAdminUser = Boolean(isAdmin || activeRole === 'admin');

  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState(null);

  const entityType = activeEntity?.type || null;
  const entityId = activeEntity?.id || null;

  useEffect(() => {
    if (!entityType || !entityId || entityType === 'supplier_quotation') {
      setRecord(null);
      setError(null);
      setLoading(false);
      return;
    }

    if (!canInspectEntityType(entityType, { isAdmin: isAdminUser })) {
      setError('Access restricted by confidentiality policy.');
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        if (entityType === 'product') {
          const { getProductWithVariants, getProduct } = await import('@/repositories/productRepository');
          const data = (await getProductWithVariants(entityId).catch(() => null)) || (await getProduct(entityId).catch(() => null));
          if (active) setRecord(data || null);
        } else if (entityType === 'supplier') {
          const { getSupplierById } = await import('@/repositories/supplierRepository');
          const [supData, qRes] = await Promise.all([
            getSupplierById(entityId).catch(() => null),
            fetch('/api/supplier-quotations', { cache: 'no-store' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null),
          ]);
          const relatedQuotes = Array.isArray(qRes?.items)
            ? qRes.items.filter((q) => q.supplierId === entityId)
            : [];
          if (active) {
            setRecord(supData ? { ...supData, relatedQuotes } : relatedQuotes.length ? { id: entityId, relatedQuotes } : null);
          }
        } else if (entityType === 'protocol') {
          const { getProtocolTemplate } = await import('@/repositories/protocolRepository');
          const data = await getProtocolTemplate(entityId).catch(() => null);
          if (active) setRecord(data || null);
        }
      } catch (err) {
        if (active) setError(err?.message || 'Could not load entity details.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [entityType, entityId, isAdminUser]);

  if (!entityType || !entityId) return null;

  if (!canInspectEntityType(entityType, { isAdmin: isAdminUser })) {
    return null;
  }

  if (entityType === 'supplier_quotation') {
    return (
      <SupplierQuotationDetailDrawer
        quotationId={entityId}
        isOpen={true}
        onClose={closeEntity}
      />
    );
  }

  const iconMap = {
    product: Package,
    supplier: Building2,
    protocol: ClipboardList,
  };
  const titleMap = {
    product: record?.name || `Product ${entityId}`,
    supplier: record?.name || record?.legalName || `Supplier ${entityId}`,
    protocol: record?.name || record?.title || `Protocol ${entityId}`,
  };

  const Icon = iconMap[entityType] || FlaskConical;

  return (
    <GcpSideDrawer
      isOpen={true}
      onClose={closeEntity}
      title={titleMap[entityType] || entityId}
      subtitle={`${entityType.toUpperCase()} · Cross-Entity Inspector`}
      headerIcon={Icon}
      width="min(94vw, 620px)"
      zIndex={10060}
      footer={
        entityType === 'product' && (record?.slug || entityId) ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <button type="button" className="gcp-btn-secondary" onClick={closeEntity}>
              Close
            </button>
            <Link
              href={`/p/${encodeURIComponent(record?.slug || entityId)}`}
              onClick={closeEntity}
              className="gcp-btn-primary"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>Open Full Monograph</span>
              <ExternalLink size={14} />
            </Link>
          </div>
        ) : entityType === 'protocol' && (record?.slug || entityId) ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <button type="button" className="gcp-btn-secondary" onClick={closeEntity}>
              Close
            </button>
            <Link
              href={`/proto/${encodeURIComponent(record?.slug || entityId)}`}
              onClick={closeEntity}
              className="gcp-btn-primary"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>Open Full Protocol</span>
              <ExternalLink size={14} />
            </Link>
          </div>
        ) : null
      }
    >
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem', gap: '10px', color: '#5f6368' }}>
          <Loader2 size={20} className="animate-spin" />
          <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Loading entity record...</span>
        </div>
      ) : error ? (
        <div style={{ padding: '1rem', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.84rem' }}>
          {error}
        </div>
      ) : !record ? (
        <div style={{ padding: '1.5rem', color: '#5f6368', fontSize: '0.86rem' }}>
          No record found for <code>{entityType}:{entityId}</code>.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <CopyableId value={record.sku || record.id || entityId} />
            {record.status && <StatusBadge status={record.status} />}
            {entityType === 'supplier' && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, color: '#0369a1', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '999px' }}>
                <ShieldCheck size={12} /> Admin Confidential
              </span>
            )}
          </div>

          {entityType === 'product' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Category</div>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{record.category || 'Clinical Formulation'}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Variants / SKUs</div>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{Array.isArray(record.variants) ? record.variants.length : 1}</div>
              </div>
              {isAdminUser && (record.costEur || record.unitCost) && (
                <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', background: '#f0fdf4' }}>
                  <div style={{ fontSize: '0.68rem', color: '#15803d', fontWeight: 700, textTransform: 'uppercase' }}>Latest Catalog Cost</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#166534', marginTop: '2px' }}>€{Number(record.costEur ?? record.unitCost).toFixed(2)}</div>
                </div>
              )}
            </div>
          )}

          {entityType === 'product' && isAdminUser && Array.isArray(record.supplierIds) && record.supplierIds.length > 0 && (
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                Linked Suppliers (Admin Only)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {record.supplierIds.map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    className="gcp-btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                    onClick={() => openEntity('supplier', sid)}
                  >
                    <Building2 size={13} />
                    <span>{sid}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {entityType === 'supplier' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
                <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Country</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{record.country || 'EU'}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Contact / Email</div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', marginTop: '2px', wordBreak: 'break-word' }}>{record.contactEmail || record.email || '—'}</div>
                </div>
              </div>

              {Array.isArray(record.relatedQuotes) && record.relatedQuotes.length > 0 && (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                    Quotations & Revision History ({record.relatedQuotes.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {record.relatedQuotes.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => openEntity('supplier_quotation', q.id)}
                        className="gcp-btn-secondary"
                        style={{ width: '100%', justifyContent: 'space-between', padding: '8px 10px', textAlign: 'left' }}
                      >
                        <span style={{ fontWeight: 700, color: '#003666' }}>{q.quotationNumber || q.id}</span>
                        <span style={{ fontSize: '0.75rem', color: '#475569' }}>
                          {q.currency || 'EUR'} {q.grandTotal ?? q.unitPrice ?? '—'} · {q.status || 'active'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </GcpSideDrawer>
  );
}
