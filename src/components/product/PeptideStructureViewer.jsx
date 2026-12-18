'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCcw, RefreshCw } from '@/lib/icons';
import { resolvePeptideStructure } from '@/constants/peptideStructureMap';
import {
  GcpTabs,
  GcpTabsList,
  GcpTabsTrigger,
  GcpTabsContent,
  GcpDialog,
  GcpDialogContent,
  GcpDialogHeader,
  GcpDialogTitle,
  GcpDialogDescription,
  GcpDialogBody,
} from '@/components/ui/primitives';
import CopyableId from '@/components/ui/CopyableId';

function ThreeDMolCanvas({ pdbId, pubchemCid, height = 280, spinning = false }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setError] = useState('');
  const spinningRef = useRef(spinning);
  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);
  const missingIds = !pdbId && !pubchemCid;
  const error = missingIds ? 'No 3D PDB or PubChem conformer ID available for this compound.' : loadError;

  useEffect(() => {
    if (!containerRef.current) return undefined;
    if (missingIds) return undefined;

    let cancelled = false;
    // Resource-fetch lifecycle flags: intentional synchronous reset before async load.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError('');

    async function load3d() {
      try {
        const $3Dmol = await import('3dmol');
        if (cancelled || !containerRef.current) return;

        const url = pdbId
          ? `https://files.rcsb.org/download/${encodeURIComponent(pdbId)}.pdb`
          : `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${encodeURIComponent(pubchemCid)}/SDF?record_type=3d`;

        const format = pdbId ? 'pdb' : 'sdf';
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.text();
        if (cancelled || !containerRef.current) return;

        containerRef.current.innerHTML = '';
        const viewer = $3Dmol.createViewer(containerRef.current, {
          backgroundColor: '#f8fafc',
        });
        viewerRef.current = viewer;

        viewer.addModel(data, format);
        if (format === 'pdb') {
          viewer.setStyle({}, { cartoon: { color: 'spectrum' }, stick: { radius: 0.14 } });
        } else {
          viewer.setStyle({}, { stick: { colorscheme: 'Jmol', radius: 0.18 }, sphere: { scale: 0.24 } });
        }
        viewer.zoomTo();
        viewer.render();
        if (spinningRef.current) viewer.spin(true);
      } catch {
        if (!cancelled) {
          setError('3D conformer unavailable offline or blocked by network.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load3d();
    return () => {
      cancelled = true;
    };
  }, [pdbId, pubchemCid, missingIds]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.spin(Boolean(spinning));
    }
  }, [spinning]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: `${height}px`,
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: '6px',
        background: '#f8fafc',
        overflow: 'hidden',
      }}
    >
      {loading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.82rem',
            color: '#5f6368',
            zIndex: 2,
          }}
        >
          Loading 3D molecular model...
        </div>
      )}
      {error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.82rem',
            color: '#5f6368',
            padding: '1rem',
            textAlign: 'center',
            zIndex: 2,
          }}
        >
          {error}
        </div>
      )}
      <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }} />
    </div>
  );
}

function TwoDSmilesCanvas({ smiles }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!smiles || !canvasRef.current) return undefined;
    let cancelled = false;
    let rafId = null;

    async function draw2d() {
      try {
        const mod = await import('smiles-drawer');
        const SmilesDrawer = mod.default || mod;
        if (cancelled || !canvasRef.current) return;

        rafId = window.requestAnimationFrame(() => {
          if (cancelled || !canvasRef.current) return;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext?.('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }

          const drawer = new SmilesDrawer.Drawer({
            width: 460,
            height: 240,
            bondThickness: 1.4,
            fontSizeLarge: 11,
            fontSizeSmall: 7,
            padding: 18,
            themes: {
              light: {
                C: '#202124',
                O: '#d93025',
                N: '#1a73e8',
                S: '#d97706',
                P: '#7c3aed',
                F: '#16a34a',
                CL: '#16a34a',
                BR: '#991b1b',
                CU: '#0d9488',
                BACKGROUND: '#ffffff',
              },
            },
          });

          SmilesDrawer.parse(
            smiles,
            (tree) => {
              if (!cancelled && canvasRef.current) {
                drawer.draw(tree, canvasRef.current, 'light', false);
              }
            },
            () => {
              // Ignore parse errors on complex cyclic notations
            }
          );
        });
      } catch (err) {
        console.warn('[PeptideStructureViewer] 2D render skipped:', err);
      }
    }

    draw2d();
    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [smiles]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        padding: '0.5rem',
        overflowX: 'auto',
      }}
    >
      <canvas ref={canvasRef} width={460} height={240} style={{ maxWidth: '100%', height: 'auto', display: 'block' }} />
    </div>
  );
}

/**
 * PeptideStructureViewer — Google Cloud Console UX 2D/3D Molecular Inspector
 */
export default function PeptideStructureViewer({ product }) {
  const structure = resolvePeptideStructure(product);

  const defaultTab = structure?.smiles ? '2d' : '3d';
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [spinning, setSpinning] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  if (!structure) return null;

  const has3d = Boolean(structure.pdbId || structure.pubchemCid);

  return (
    <section
      className="gcp-card"
      style={{
        marginTop: '0.75rem',
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: 'var(--gcp-radius-card, 8px)',
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {/* Google Cloud Console Header */}
      <div
        className="gcp-header"
        style={{
          padding: '0.8rem 1.15rem',
          borderBottom: '1px solid var(--gcp-hairline, #dadce0)',
          backgroundColor: 'var(--m3-surface-container-low, #f8f9fa)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#1557b0',
            }}
          >
            Molecular Inspector · 2D / 3D Structure
          </div>
          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#202124', marginTop: '2px' }}>
            {structure.name}
          </div>
        </div>

        {/* Monochrome GCP Controls (Reglas #40 + #57) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          {activeTab === '3d' && has3d && (
            <>
              <button
                type="button"
                className="gcp-btn-secondary gcp-primitive"
                onClick={() => setSpinning((prev) => !prev)}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.32rem 0.65rem',
                  minHeight: '32px',
                  color: spinning ? '#1a73e8' : '#5f6368',
                  borderColor: spinning ? '#1a73e8' : '#dadce0',
                  backgroundColor: spinning ? '#e8f0fe' : '#ffffff',
                }}
              >
                <RefreshCw size={13} />
                {spinning ? 'Spinning' : 'Spin'}
              </button>
              <button
                type="button"
                className="gcp-btn-secondary gcp-primitive"
                onClick={() => setResetTick((t) => t + 1)}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.32rem 0.65rem',
                  minHeight: '32px',
                  color: '#5f6368',
                  backgroundColor: '#ffffff',
                }}
              >
                <RotateCcw size={13} />
                Reset
              </button>
              <button
                type="button"
                className="gcp-btn-secondary gcp-primitive"
                onClick={() => setIsExpanded(true)}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.32rem 0.65rem',
                  minHeight: '32px',
                  color: '#5f6368',
                  backgroundColor: '#ffffff',
                }}
              >
                <Maximize2 size={13} />
                Expand
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body with Radix Tabs */}
      <div style={{ padding: '0.85rem 1.15rem' }}>
        <GcpTabs value={activeTab} onValueChange={setActiveTab}>
          <GcpTabsList>
            {structure.smiles && <GcpTabsTrigger value="2d">2D Chemical Diagram</GcpTabsTrigger>}
            {has3d && <GcpTabsTrigger value="3d">3D Interactive Model</GcpTabsTrigger>}
          </GcpTabsList>

          {structure.smiles && (
            <GcpTabsContent value="2d">
              <TwoDSmilesCanvas smiles={structure.smiles} />
            </GcpTabsContent>
          )}

          {has3d && (
            <GcpTabsContent value="3d">
              <ThreeDMolCanvas
                key={`${structure.pdbId || structure.pubchemCid}-${resetTick}`}
                pdbId={structure.pdbId}
                pubchemCid={structure.pubchemCid}
                height={280}
                spinning={spinning}
              />
            </GcpTabsContent>
          )}
        </GcpTabs>

        {/* Canonical GCP Copyable Specification Strip (Regla #11) */}
        <div
          style={{
            marginTop: '0.75rem',
            paddingTop: '0.65rem',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            flexWrap: 'wrap',
            fontSize: '0.74rem',
            color: '#5f6368',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {structure.sequenceNote && (
              <span style={{ fontWeight: 500, color: '#202124' }}>{structure.sequenceNote}</span>
            )}
            {structure.molecularFormula && (
              <span style={{ background: '#eff6ff', color: '#003666', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 600 }}>
                {structure.molecularFormula}
              </span>
            )}
            {structure.molecularWeight && (
              <span style={{ background: '#f1f3f4', color: '#5f6368', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 600 }}>
                {String(structure.molecularWeight).replace(/(\s*g\/mol)\s*g\/mol/gi, '$1')}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {structure.pdbId && (
              <CopyableId value={structure.pdbId} displayValue={`PDB: ${structure.pdbId}`} />
            )}
            {structure.pubchemCid && (
              <CopyableId value={String(structure.pubchemCid)} displayValue={`CID: ${structure.pubchemCid}`} />
            )}
            {structure.smiles && (
              <CopyableId value={structure.smiles} displayValue="Copy SMILES" maxLength={16} />
            )}
          </div>
        </div>
      </div>

      {/* Expanded 3D Inspector Dialog */}
      {has3d && (
        <GcpDialog open={isExpanded} onOpenChange={setIsExpanded}>
          <GcpDialogContent size="lg">
            <GcpDialogHeader>
              <div>
                <GcpDialogTitle>{structure.name} — 3D Molecular Inspector</GcpDialogTitle>
                <GcpDialogDescription>
                  Drag to rotate, scroll to zoom, or toggle spin for structural inspection.
                </GcpDialogDescription>
              </div>
            </GcpDialogHeader>
            <GcpDialogBody>
              <ThreeDMolCanvas
                key={`expanded-${structure.pdbId || structure.pubchemCid}-${resetTick}`}
                pdbId={structure.pdbId}
                pubchemCid={structure.pubchemCid}
                height={440}
                spinning={spinning}
              />
            </GcpDialogBody>
          </GcpDialogContent>
        </GcpDialog>
      )}
    </section>
  );
}
