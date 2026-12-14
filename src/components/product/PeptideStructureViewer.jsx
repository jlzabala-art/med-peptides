'use client';

import React, { useEffect, useRef, useState } from 'react';
import { resolvePeptideStructure } from '@/constants/peptideStructureMap';
import {
  GcpTabs,
  GcpTabsList,
  GcpTabsTrigger,
  GcpTabsContent,
} from '@/components/ui/primitives';
import CopyableId from '@/components/ui/CopyableId';

export default function PeptideStructureViewer({ product }) {
  const structure = resolvePeptideStructure(product);
  const canvasRef = useRef(null);
  const viewerContainerRef = useRef(null);
  const viewerInstanceRef = useRef(null);

  const defaultTab = structure?.smiles ? '2d' : '3d';
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [error3d, setError3d] = useState('');
  const [loading3d, setLoading3d] = useState(false);

  // Lazy-load SmilesDrawer for 2D structure
  useEffect(() => {
    if (!structure?.smiles || activeTab !== '2d' || !canvasRef.current) return undefined;
    let cancelled = false;

    async function draw2d() {
      try {
        const mod = await import('smiles-drawer');
        const SmilesDrawer = mod.default || mod;
        if (cancelled || !canvasRef.current) return;

        const drawer = new SmilesDrawer.Drawer({
          width: 440,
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
          structure.smiles,
          (tree) => {
            if (!cancelled && canvasRef.current) {
              drawer.draw(tree, canvasRef.current, 'light', false);
            }
          },
          () => {
            // Ignore parse errors on complex cyclic notations
          }
        );
      } catch (err) {
        console.warn('[PeptideStructureViewer] 2D render skipped:', err);
      }
    }

    draw2d();
    return () => {
      cancelled = true;
    };
  }, [structure?.smiles, activeTab]);

  // Lazy-load 3Dmol.js when 3D tab is selected
  useEffect(() => {
    if (!structure || activeTab !== '3d' || !viewerContainerRef.current) return undefined;
    if (!structure.pdbId && !structure.pubchemCid) {
      setError3d('No 3D PDB or PubChem conformer ID available for this compound.');
      return undefined;
    }

    let cancelled = false;
    setLoading3d(true);
    setError3d('');

    async function load3d() {
      try {
        const $3Dmol = await import('3dmol');
        if (cancelled || !viewerContainerRef.current) return;

        const url = structure.pdbId
          ? `https://files.rcsb.org/download/${encodeURIComponent(structure.pdbId)}.pdb`
          : `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${encodeURIComponent(structure.pubchemCid)}/SDF?record_type=3d`;

        const format = structure.pdbId ? 'pdb' : 'sdf';
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.text();
        if (cancelled || !viewerContainerRef.current) return;

        viewerContainerRef.current.innerHTML = '';
        const viewer = $3Dmol.createViewer(viewerContainerRef.current, {
          backgroundColor: '#f8fafc',
        });
        viewerInstanceRef.current = viewer;

        viewer.addModel(data, format);
        if (format === 'pdb') {
          viewer.setStyle({}, { cartoon: { color: 'spectrum' }, stick: { radius: 0.14 } });
        } else {
          viewer.setStyle({}, { stick: { colorscheme: 'Jmol', radius: 0.18 }, sphere: { scale: 0.24 } });
        }
        viewer.zoomTo();
        viewer.render();
      } catch (err) {
        if (!cancelled) {
          setError3d('3D conformer unavailable offline or blocked by network.');
        }
      } finally {
        if (!cancelled) setLoading3d(false);
      }
    }

    load3d();
    return () => {
      cancelled = true;
    };
  }, [structure, activeTab]);

  if (!structure) return null;

  return (
    <section
      className="gcp-card"
      style={{
        marginTop: '0.75rem',
        padding: '1rem 1.15rem',
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: 'var(--gcp-radius-card, 8px)',
        background: '#ffffff',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.6rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#1a73e8' }}>
            Molecular Intelligence · 2D / 3D Structure
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#202124' }}>
            {structure.name}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {structure.molecularFormula && (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#003666', background: '#eff6ff', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
              {structure.molecularFormula}
            </span>
          )}
          {structure.molecularWeight && (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5f6368', background: '#f1f3f4', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
              {structure.molecularWeight}
            </span>
          )}
          {structure.pdbId && (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0d9488', background: '#f0fdfa', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
              PDB: {structure.pdbId}
            </span>
          )}
        </div>
      </div>

      <GcpTabs value={activeTab} onValueChange={setActiveTab}>
        <GcpTabsList>
          {structure.smiles && <GcpTabsTrigger value="2d">2D Chemical Diagram</GcpTabsTrigger>}
          {(structure.pdbId || structure.pubchemCid) && (
            <GcpTabsTrigger value="3d">3D Interactive Model</GcpTabsTrigger>
          )}
        </GcpTabsList>

        {structure.smiles && (
          <GcpTabsContent value="2d">
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                padding: '0.5rem',
                overflowX: 'auto',
              }}
            >
              <canvas ref={canvasRef} width={440} height={240} style={{ maxWidth: '100%', height: 'auto' }} />
              <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.4rem', borderTop: '1px solid #f1f5f9', fontSize: '0.72rem', color: '#64748b' }}>
                <span>{structure.sequenceNote || 'SMILES representation'}</span>
                <CopyableId value={structure.smiles} displayValue="Copy SMILES" maxLength={16} />
              </div>
            </div>
          </GcpTabsContent>
        )}

        {(structure.pdbId || structure.pubchemCid) && (
          <GcpTabsContent value="3d">
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '280px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                background: '#f8fafc',
                overflow: 'hidden',
              }}
            >
              {loading3d && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', color: '#5f6368', zIndex: 2 }}>
                  Loading 3D molecular model...
                </div>
              )}
              {error3d && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', color: '#5f6368', padding: '1rem', textAlign: 'center', zIndex: 2 }}>
                  {error3d}
                </div>
              )}
              <div ref={viewerContainerRef} style={{ width: '100%', height: '100%', position: 'relative' }} />
            </div>
          </GcpTabsContent>
        )}
      </GcpTabs>
    </section>
  );
}
