"use client";

import Edit from "lucide-react/dist/esm/icons/edit";
import Send from "lucide-react/dist/esm/icons/send";
import CheckCircle from "lucide-react/dist/esm/icons/check-circle";
import Package from "lucide-react/dist/esm/icons/package";
import React, { useState, useEffect } from 'react';
import {
  subscribeB2bSalesOrders,
  closeB2bSalesOrder,
  convertB2bSalesOrderToInvoice,
  createDropshipPoFromSalesOrder,
} from '@/repositories/orderRepository';

import B2BDocumentsLayout from './B2BDocumentsLayout';
import ZohoPaperPreview from './ZohoPaperPreview';




import notifier from '../../services/NotificationService';

export default function SalesOrdersModule() {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Subscribe to Sales Orders
  useEffect(() => {
    const unsub = subscribeB2bSalesOrders((docs) => {
      setDocuments(docs);
      setSelectedDoc((prev) => prev || (docs.length > 0 ? docs[0] : null));
      setLoading(false);
    });
    return unsub;
  }, []);

  const markAsClosed = async () => {
    if (!selectedDoc) return;
    try {
      await closeB2bSalesOrder(selectedDoc.id);
      notifier.info("Pedido marcado como Cerrado");
    } catch (e) {
      console.error(e);
    }
  };

  const convertToInvoice = async () => {
    if (!selectedDoc) return;
    try {
      await convertB2bSalesOrderToInvoice(selectedDoc);
      notifier.info(selectedDoc.isDropship ? "Factura generada con éxito (Stock no modificado por ser Dropship)." : "Factura generada con éxito y stock actualizado.");
    } catch (e) {
      console.error(e);
      notifier.info("Error al generar Factura");
    }
  };

  const generateDropshipPO = () => {
    if (!selectedDoc) return;
    let supplier = '';
    notifier.confirmCritical(
      <div>
        <p style={{ marginBottom: '0.5rem', fontWeight: 500 }}>Supplier name for Dropship order:</p>
        <input
          autoFocus
          type="text"
          style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '0.9rem' }}
          placeholder="Supplier name..."
          onChange={(e) => { supplier = e.target.value; }}
        />
      </div>,
      async () => {
        if (!supplier.trim()) { notifier.info('Please enter a supplier name.'); return; }
        try {
          await createDropshipPoFromSalesOrder(selectedDoc, supplier);
          notifier.info('Purchase Order (Dropship) generado con éxito.');
        } catch (e) {
          console.error(e);
          notifier.info('Error al generar PO.');
        }
      }
    );
  };

  const renderSidebarItem = (doc) => {
    const statusColors = {
      'Confirmed': '#3b82f6',
      'Invoiced': '#10b981',
      'Closed': '#64748b'
    };
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
            {doc.customerName}
            {doc.isDropship && <span style={{ marginLeft: '6px', fontSize: '0.65rem', padding: '0.1rem 0.3rem', background: '#fef08a', color: '#854d0e', borderRadius: '4px' }}>DROPSHIP</span>}
          </span>
          <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>€{(doc.grandTotal || 0).toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{doc.documentNumber}</span>
          <span style={{ 
            fontSize: '0.65rem', 
            background: statusColors[doc.status] || '#ccc', 
            color: '#fff', 
            padding: '0.1rem 0.4rem', 
            borderRadius: '4px',
            fontWeight: 600
          }}>
            {doc.status}
          </span>
        </div>
      </div>
    );
  };

  const renderContent = (docData) => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Topbar Actions */}
        <div style={{ background: '#fff', padding: '1rem 2rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 700 }}>{docData.documentNumber}</span>
            {docData.isDropship && (
              <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#fef08a', color: '#854d0e', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                DROPSHIP
              </span>
            )}
            {docData.linkedDocumentId && (
              <span style={{ fontSize: '0.75rem', color: '#64748b', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                Ref: {docData.linkedDocumentNumber}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button style={{ padding: '0.4rem 0.8rem', background: '#f8fafc', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
              <Send size={14} /> Enviar Confirmación
            </button>
            <button style={{ padding: '0.4rem 0.8rem', background: '#f8fafc', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
              <Package size={14} /> Marcar Enviado
            </button>
            {docData.isDropship && !docData.poGenerated && docData.status !== 'Closed' && (
              <button onClick={generateDropshipPO} style={{ padding: '0.4rem 0.8rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600 }}>
                Generar PO (Dropship)
              </button>
            )}
            {docData.status !== 'Closed' && docData.status !== 'Invoiced' && (
              <button onClick={convertToInvoice} style={{ padding: '0.4rem 0.8rem', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                Generar Factura
              </button>
            )}
            {docData.status !== 'Closed' && (
              <button onClick={markAsClosed} style={{ padding: '0.4rem 0.8rem', background: '#64748b', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                <CheckCircle size={14} /> Cerrar SO
              </button>
            )}
          </div>
        </div>
        {/* A4 Document Wrapper */}
        <ZohoPaperPreview 
          docType="SALES ORDER" 
          documentData={{
            ...docData,
            date: docData.createdAt?.toDate ? docData.createdAt.toDate().toLocaleDateString() : 'Confirmado'
          }} 
        />
      </div>
    );
  };

  return (
    <B2BDocumentsLayout
      title="Sales Orders"
      documents={documents}
      selectedDoc={selectedDoc}
      onSelectDoc={setSelectedDoc}
      onCreateNew={() => notifier.info("Los Sales Orders se generan automáticamente convirtiendo un Presupuesto (Quotation) aceptado.")}
      renderContent={renderContent}
      renderSidebarItem={renderSidebarItem}
      loading={loading}
    />
  );
}