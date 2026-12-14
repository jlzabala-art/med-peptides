'use client';

import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import {
  PDFME_PRESET_TEMPLATES,
  getPdfmeTemplateById,
  generatePdfmeLabelBlob,
} from '@/utils/labels/pdfmeDefaultTemplates';

const PRESET_LIST = Object.values(PDFME_PRESET_TEMPLATES);

export default function PdfmeLabelDesignerDrawer({ isOpen, onClose }) {
  const containerRef = useRef(null);
  const designerRef = useRef(null);

  const [selectedId, setSelectedId] = useState('vial_50x25');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const activePreset = getPdfmeTemplateById(selectedId);

  useEffect(() => {
    if (!isOpen || !containerRef.current) return undefined;

    let cancelled = false;
    setIsLoading(true);

    async function mountDesigner() {
      try {
        let initialTemplate = activePreset.template;

        // Check Firestore for saved custom template override
        try {
          const snap = await getDoc(doc(db, 'label_templates', selectedId));
          if (snap.exists() && snap.data()?.template) {
            initialTemplate = snap.data().template;
          }
        } catch {
          // Non-blocking: fall back to canonical preset
        }

        if (cancelled || !containerRef.current) return;

        const [{ Designer }, { text, barcodes, line, rectangle }] = await Promise.all([
          import('@pdfme/ui'),
          import('@pdfme/schemas'),
        ]);

        if (cancelled || !containerRef.current) return;

        if (designerRef.current) {
          designerRef.current.destroy();
          designerRef.current = null;
        }

        designerRef.current = new Designer({
          domContainer: containerRef.current,
          template: initialTemplate,
          plugins: {
            text,
            qrcode: barcodes.qrcode,
            line,
            rectangle,
          },
        });
      } catch (err) {
        console.error('[PdfmeLabelDesignerDrawer] Failed to mount designer:', err);
        toast.error('Failed to initialize visual template designer');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    mountDesigner();

    return () => {
      cancelled = true;
      if (designerRef.current) {
        try {
          designerRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        designerRef.current = null;
      }
    };
  }, [isOpen, selectedId, activePreset.template]);

  const handleSaveTemplate = async () => {
    if (!designerRef.current || isSaving) return;
    setIsSaving(true);
    try {
      const currentTemplate = designerRef.current.getTemplate();
      await setDoc(
        doc(db, 'label_templates', selectedId),
        {
          id: selectedId,
          name: activePreset.name,
          template: currentTemplate,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      toast.success(`Saved template "${activePreset.name}" to Firestore`);
    } catch (err) {
      console.error('[PdfmeLabelDesignerDrawer] Save error:', err);
      toast.error('Failed to save template (check permissions)');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPreset = () => {
    if (!designerRef.current) return;
    designerRef.current.updateTemplate(activePreset.template);
    toast.success('Reset to default preset layout');
  };

  const handleExportTestPdf = async () => {
    if (!designerRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const currentTemplate = designerRef.current.getTemplate();
      const blob = await generatePdfmeLabelBlob(currentTemplate, [activePreset.sampleInput]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedId}-test.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success('Exported test PDF');
    } catch (err) {
      console.error('[PdfmeLabelDesignerDrawer] Export error:', err);
      toast.error('Failed to export test PDF');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <GcpSideDrawer
      isOpen={isOpen}
      onClose={onClose}
      title="Visual Label Template Studio"
      subtitle="Design and persist JSON label templates (vials, pharmacy dispensing, A4 COA)"
      status="active"
      statusLabel="pdfme Engine"
      size="split"
      disableBodyScroll={true}
      actions={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="gcp-btn-secondary gcp-primitive"
            onClick={handleResetPreset}
            disabled={isLoading || isSaving}
          >
            Reset Preset
          </button>
          <button
            type="button"
            className="gcp-btn-secondary gcp-primitive"
            onClick={handleExportTestPdf}
            disabled={isLoading || isExporting}
          >
            {isExporting ? 'Exporting...' : 'Export Test PDF'}
          </button>
          <button
            type="button"
            className="gcp-btn-primary gcp-primitive"
            onClick={handleSaveTemplate}
            disabled={isLoading || isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Template'}
          </button>
        </div>
      }
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.65rem 1.25rem',
          borderBottom: '1px solid var(--gcp-hairline, #dadce0)',
          backgroundColor: 'var(--m3-surface-container-low, #f8f9fa)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5f6368' }}>
            Template Preset:
          </span>
          {PRESET_LIST.map((preset) => {
            const active = preset.id === selectedId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedId(preset.id)}
                className="gcp-primitive"
                style={{
                  padding: '0.3rem 0.7rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: active ? '1px solid #1a73e8' : '1px solid #dadce0',
                  backgroundColor: active ? '#e8f0fe' : '#ffffff',
                  color: active ? '#1a73e8' : '#202124',
                  cursor: 'pointer',
                }}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
        <span style={{ fontSize: '0.75rem', color: '#5f6368' }}>
          {activePreset.description}
        </span>
      </div>

      <div style={{ position: 'relative', flex: 1, minHeight: '520px', background: '#f1f3f4' }}>
        {isLoading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255,255,255,0.75)',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#5f6368',
            }}
          >
            Loading visual designer...
          </div>
        )}
        <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: '520px' }} />
      </div>
    </GcpSideDrawer>
  );
}
