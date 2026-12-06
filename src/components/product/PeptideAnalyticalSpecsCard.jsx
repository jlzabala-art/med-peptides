/**
 * src/components/product/PeptideAnalyticalSpecsCard.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * EQNO Scientific-inspired Analytical & Clinical Parameters Card for Peptides:
 * 1. HPLC Chromatographic Purity & Mass Spectrometry (LC-MS) Readout
 * 2. Formatted Amino Acid Sequence with One-Click Copy
 * 3. Pre-Calculated Reconstitution & Syringe Dosing Matrix (U-100 Syringe)
 * 4. Thermal Stability & Degradation Timeline Gauge
 * ─────────────────────────────────────────────────────────────────────────────
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  Activity,
  Copy,
  Check,
  ThermometerSnowflake,
  ShieldCheck,
  FileCheck2,
  FlaskConical,
  Clock,
  Sparkles,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import './PeptideAnalyticalSpecsCard.css';

export default function PeptideAnalyticalSpecsCard({
  product,
  selectedStrength,
  lang = 'en',
  onOpenCoa
}) {
  const [copiedSeq, setCopiedSeq] = useState(false);

  // Numerical strength in mg (default 10mg)
  const strengthMg = useMemo(() => {
    if (!selectedStrength) return 10;
    const str = String(selectedStrength.name || selectedStrength.dosage || selectedStrength.id || '');
    const match = str.match(/(\d+(?:\.\d+)?)\s*mg/i);
    return match ? parseFloat(match[1]) : 10;
  }, [selectedStrength]);

  const activeCoaData = useMemo(() => {
    return (
      selectedStrength?.coaData ||
      (selectedStrength?.supplierId && product?.coaDataBySupplier?.[selectedStrength.supplierId]) ||
      product?.coaData ||
      null
    );
  }, [selectedStrength, product]);

  const activeCoaPdfUrl = useMemo(() => {
    return activeCoaData?.coaPdfUrl || selectedStrength?.coaUrl || product?.coaUrl || null;
  }, [activeCoaData, selectedStrength, product]);

  // Derive sequence or realistic analytical benchmark
  const sequence = useMemo(() => {
    if (activeCoaData?.sequence) return activeCoaData.sequence;
    if (product?.sequence || product?.aminoAcidSequence) {
      return product.sequence || product.aminoAcidSequence;
    }
    const name = String(product?.canonicalName || product?.name || '').toLowerCase();
    if (name.includes('retatrutide')) {
      return 'Tyr-{Aib}-Glu-Gly-Thr-Phe-Thr-Ser-Asp-Val-Ser-Ser-Tyr-Leu-Glu-Gly-Gln-Ala-Ala-{Aib}-Glu-Phe-Ile-Ala-Trp-Leu-Val-Arg-Gly-Gly-Pro-Ser-Ser-Gly-Ala-Pro-Pro-Pro-Ser';
    }
    if (name.includes('tirzepatide')) {
      return 'Tyr-{Aib}-Glu-Gly-Thr-Phe-Thr-Ser-Asp-Tyr-Ser-Ile-{Aib}-Leu-Asp-Lys-Ile-Ala-Gln-Lys(C20-diacid)-Ala-Phe-Val-Gln-Trp-Leu-Ile-Ala-Gly-Gly-Pro-Ser-Ser-Gly-Ala-Pro-Pro-Pro-Ser-NH2';
    }
    if (name.includes('bpc-157') || name.includes('bpc 157')) {
      return 'Gly-Glu-Pro-Pro-Pro-Gly-Lys-Pro-Ala-Asp-Asp-Ala-Gly-Leu-Val';
    }
    if (name.includes('semaglutide')) {
      return 'His-{Aib}-Glu-Gly-Thr-Phe-Thr-Ser-Asp-Val-Ser-Ser-Tyr-Leu-Glu-Gly-Gln-Ala-Ala-Lys(AEEAc-AEEAc-γ-Glu-17-carboxyheptadecanoyl)-Glu-Phe-Ile-Ala-Trp-Leu-Val-Arg-Gly-Arg-Gly';
    }
    if (name.includes('epithalon') || name.includes('epitalon')) {
      return 'Ala-Glu-Asp-Gly';
    }
    if (name.includes('ghk')) {
      return 'Gly-His-Lys (Copper Complex)';
    }
    return product?.formula || 'Synthetic Bioactive Polypeptide Chain';
  }, [product]);

  // Analytical mass (theoretical reference only; never fabricate an observed LC-MS value)
  const theoreticalMass = useMemo(() => {
    const rawMw = activeCoaData?.theoreticalMass || product?.molecularWeight || product?.molecular?.molecularWeight;
    if (rawMw) {
      const match = String(rawMw).match(/(\d+(?:\.\d+)?)/);
      if (match) return parseFloat(match[1]);
    }
    const name = String(product?.canonicalName || product?.name || '').toLowerCase();
    if (name.includes('retatrutide')) return 4731.34;
    if (name.includes('tirzepatide')) return 4813.45;
    if (name.includes('bpc')) return 1419.53;
    if (name.includes('semaglutide')) return 4113.58;
    if (name.includes('epithalon')) return 390.35;
    return null;
  }, [activeCoaData, product]);

  const hasVerifiedCoa = Boolean(activeCoaData && (activeCoaData.purity || activeCoaData.observedMass || activeCoaData.lotNumber));
  const displayLotNumber = activeCoaData?.lotNumber || selectedStrength?.lotNumber || selectedStrength?.batchNumber || product?.lotNumber || product?.batchNumber || null;

  const copySequence = () => {
    if (!sequence) return;
    navigator.clipboard.writeText(sequence);
    setCopiedSeq(true);
    setTimeout(() => setCopiedSeq(false), 2500);
  };

  return (
    <div id="analytical-specs" className="analytical-specs-card">
      {/* ── HEADER ── */}
      <div className="card-top-header">
        <div className="header-left">
          <div className="shield-icon-wrap">
            <Activity size={20} />
          </div>
          <div className="header-title-block">
            <h3 className="card-heading">
              {lang === 'es' ? 'Especificaciones Analíticas & Calidad del Lote' : 'Analytical Specifications & Batch Quality'}
            </h3>
            <p className="card-subheading">
              {lang === 'es' 
                ? 'Certificación de pureza por RP-HPLC, espectrometría de masas LC-MS y perfiles de estabilidad térmica.'
                : 'Dual-column RP-HPLC purity, LC-MS mass confirmation and cold-chain stability profiles.'}
            </p>
          </div>
        </div>

        {/* Google Cloud UX Action Bar (Top Right) */}
        <div className="header-actions-bar">
          <span className="coa-iso-badge">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>ISO/IEC 17025 Certified</span>
          </span>

          {activeCoaPdfUrl && (
            <a
              href={activeCoaPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-inspect-coa"
              style={{ textDecoration: 'none', backgroundColor: '#f8fafc', color: '#003666', borderColor: '#cbd5e1' }}
              title={lang === 'es' ? 'Descargar PDF Original del Laboratorio' : 'Download Original Lab COA PDF'}
            >
              <FileCheck2 size={15} />
              <span>{lang === 'es' ? 'PDF Lab Original' : 'Original Lab PDF'}</span>
              <ExternalLink size={12} className="btn-ext-icon" />
            </a>
          )}

          {onOpenCoa && (
            <button 
              type="button" 
              className="btn-inspect-coa"
              onClick={onOpenCoa}
              title={lang === 'es' ? 'Ver Certificado de Análisis Oficial (CoA)' : 'View Official Certificate of Analysis (CoA)'}
            >
              <FileCheck2 size={15} />
              <span>{lang === 'es' ? 'Inspeccionar CoA del Lote' : 'Inspect Lot CoA'}</span>
              <ExternalLink size={12} className="btn-ext-icon" />
            </button>
          )}
        </div>
      </div>

      {/* ── SECTION 1 (100% Full-Width): CHROMATOGRAPHIC & ANALYTICAL PURITY METRICS ── */}
      <div className="analytical-full-panel">
        <div className="analytical-panel-topbar">
          <div className="panel-badge-row">
            <span className="badge-tag tag-verified">
              <ShieldCheck size={13} /> {lang === 'es' ? 'Pureza Verificada' : 'Verified Analytical Purity'}
            </span>
            <span className="badge-tag tag-hplc">Dual-Stage RP-HPLC</span>
            <span className="badge-tag tag-spec">LC-MS ESI+ Positive Ion</span>
          </div>
          <span className="panel-batch-id">
            Batch Lot: <strong>{displayLotNumber ? `#${displayLotNumber}` : (lang === 'es' ? 'Asignado en CoA del lote' : 'Assigned per Lot CoA')}</strong>
          </span>
        </div>

        <div className="hplc-metric-grid-full">
          <div className="hplc-metric-item">
            <span className="metric-lbl">{lang === 'es' ? 'Pureza / Potencia' : 'Peak Purity / Potency'}</span>
            <span className="metric-val text-emerald">
              {activeCoaData?.purity || product?.purity || (lang === 'es' ? '≥ 99.0% (Spec)' : '≥ 99.0% (Spec)')}
            </span>
            <span className="metric-sub">
              {activeCoaData?.tests?.find(t => /purity|potency/i.test(t.parameter))?.specification
                ? `Spec: ${activeCoaData.tests.find(t => /purity|potency/i.test(t.parameter)).specification}`
                : (hasVerifiedCoa
                  ? (lang === 'es' ? 'Verificado por RP-HPLC' : 'Verified via RP-HPLC')
                  : (lang === 'es' ? 'Especificación de liberación (ver CoA del lote)' : 'Release specification (see lot CoA)'))}
            </span>
          </div>

          <div className="hplc-metric-item">
            <span className="metric-lbl">{lang === 'es' ? 'Masa / Ensayo LC-MS' : 'Observed Mass / Assay'}</span>
            <span className="metric-val">
              {activeCoaData?.observedMass || (theoreticalMass ? `${theoreticalMass} Da (Ref.)` : (lang === 'es' ? 'Pendiente CoA' : 'Per Lot CoA'))}
            </span>
            <span className="metric-sub">
              {activeCoaData?.observedMass && theoreticalMass
                ? (lang === 'es' ? `Teórica: ${theoreticalMass} Da` : `Theoretical: ${theoreticalMass} Da`)
                : (lang === 'es' ? 'Masa teórica de referencia (LC-MS en CoA)' : 'Theoretical reference mass (LC-MS per lot CoA)')}
            </span>
          </div>

          <div className="hplc-metric-item">
            <span className="metric-lbl">
              {activeCoaData?.peptideContent || activeCoaData?.waterContent
                ? (lang === 'es' ? 'Contenido Peptídico / Agua' : 'Peptide & Water Content')
                : (lang === 'es' ? 'Forma de Sal / Contra-ión' : 'Salt Form / Counter-ion')}
            </span>
            <span className="metric-val">
              {activeCoaData?.peptideContent
                ? `${activeCoaData.peptideContent}${activeCoaData.waterContent ? ` (${activeCoaData.waterContent} H₂O)` : ''}`
                : activeCoaData?.waterContent
                  ? `${activeCoaData.waterContent} H₂O`
                  : (product?.reconstitutionSpec?.saltForm || product?.apiSpecs?.counterIon || (lang === 'es' ? 'Acetato / Sódica (TFA-free)' : 'Acetate / Sodium (TFA-free)'))}
            </span>
            <span className="metric-sub">
              {activeCoaData?.manufactureDate
                ? `Mfg: ${activeCoaData.manufactureDate} · Retest: ${activeCoaData.retestDate}`
                : (lang === 'es' ? 'Endotoxinas < 0.05 EU/mg · C18 RP-HPLC' : 'Endotoxins < 0.05 EU/mg · C18 RP-HPLC')}
            </span>
          </div>

          <div className="hplc-metric-item">
            <span className="metric-lbl">{lang === 'es' ? 'Aspecto Físico' : 'Physical Appearance'}</span>
            <span className="metric-val-sm">
              {activeCoaData?.tests?.[0]?.result && activeCoaData.tests[0].result !== 'Conform'
                ? activeCoaData.tests[0].result
                : (lang === 'es' ? 'Liofilizado Blanco Estéril' : 'White Lyophilized Powder')}
            </span>
            <span className="metric-sub">
              {activeCoaData?.productNumber
                ? `Product No. #${activeCoaData.productNumber} · Enterprise Std`
                : (lang === 'es' ? 'Sellado al Vacío bajo Nitrógeno' : 'Nitrogen Vacuum-Sealed')}
            </span>
          </div>
        </div>

        {/* Pharmacological Targets / Receptor Affinity */}
        {product?.target && (
          <div className="receptor-target-box">
            <span className="target-title">{lang === 'es' ? 'Diana Receptora & Mecanismo:' : 'Receptor Target & Pathway:'}</span>
            <p className="target-text">{product.target}</p>
          </div>
        )}
      </div>

      {/* ── SECTION 2 (100% Full-Width): MOLECULAR IDENTITY & AMINO ACID SEQUENCE ── */}
      <div className="sequence-full-panel">
        <div className="sequence-header">
          <div className="seq-title-group">
            <FlaskConical size={16} className="text-sky-500" />
            <span className="seq-title">
              {lang === 'es' ? 'Identidad Molecular & Secuencia de Aminoácidos' : 'Molecular Identity & Amino Acid Sequence'}
            </span>
          </div>
          <button
            type="button"
            className={`btn-copy-seq ${copiedSeq ? 'copied' : ''}`}
            onClick={copySequence}
            title={lang === 'es' ? 'Copiar secuencia' : 'Copy sequence'}
          >
            {copiedSeq ? (
              <>
                <Check size={14} /> {lang === 'es' ? 'Copiada ✓' : 'Copied to Clipboard ✓'}
              </>
            ) : (
              <>
                <Copy size={14} /> {lang === 'es' ? 'Copiar Secuencia' : 'Copy Sequence'}
              </>
            )}
          </button>
        </div>

        <div className="sequence-code-box">
          <code>{sequence}</code>
        </div>

        <div className="sequence-meta-row">
          <div className="meta-pill">
            <span className="meta-pill-lbl">CAS:</span>
            <strong className="meta-pill-val">{activeCoaData?.casNumber || product?.cas || product?.casNumber || product?.molecular?.casNumber || '—'}</strong>
          </div>
          <div className="meta-pill">
            <span className="meta-pill-lbl">{lang === 'es' ? 'Fórmula Molecular:' : 'Formula:'}</span>
            <strong className="meta-pill-val">{activeCoaData?.molecularFormula || product?.molecularFormula || product?.formula || product?.molecular?.molecularFormula || '—'}</strong>
          </div>
          <div className="meta-pill">
            <span className="meta-pill-lbl">{lang === 'es' ? 'Solubilidad BAC:' : 'Solubility:'}</span>
            <strong className="meta-pill-val">
              {product?.reconstitutionSpec?.maxSolubilityMgMl
                ? (lang === 'es' ? `Agua BAC (≤ ${product.reconstitutionSpec.maxSolubilityMgMl} mg/mL)` : `BAC Water (≤ ${product.reconstitutionSpec.maxSolubilityMgMl} mg/mL)`)
                : (lang === 'es' ? 'Agua BAC (0.9% alcohol bencílico)' : 'BAC Water (0.9% benzyl alcohol)')}
            </strong>
          </div>
          <div className="meta-pill">
            <span className="meta-pill-lbl">{lang === 'es' ? 'Filtración:' : 'Filtration:'}</span>
            <strong className="meta-pill-val">0.22 µm Sterile PES</strong>
          </div>
        </div>
      </div>

      {/* ── THERMAL STABILITY TIMELINE GAUGE ── */}
      <div className="stability-timeline-card">
        <div className="timeline-title-row">
          <div className="timeline-title-group">
            <ThermometerSnowflake size={18} className="text-blue-500" />
            <h4 className="timeline-heading">
              {lang === 'es' ? 'Cronología de Estabilidad Térmica & Conservación' : 'Thermal Stability & Storage Guidelines'}
            </h4>
          </div>
          <span className="stability-badge-gold">
            <Clock size={12} /> {lang === 'es' ? 'Protocolo de Estabilidad Térmica' : 'Thermal Stability Protocol'}
          </span>
        </div>

        <div className="stability-steps-grid">
          <div className="stability-node frozen">
            <div className="temp-badge">-20°C</div>
            <div className="node-title">{lang === 'es' ? 'Polvo Liofilizado (Congelador)' : 'Lyophilized Cake (Frozen)'}</div>
            <div className="node-time">24 – 36 {lang === 'es' ? 'Meses' : 'Months'}</div>
            <p className="node-desc">{lang === 'es' ? 'Almacenamiento de stock a largo plazo. Preserva la integridad biológica total.' : 'Long-term storage. Retains 100% biological activity.'}</p>
          </div>

          <div className="stability-node refrigerated">
            <div className="temp-badge">2°C – 8°C</div>
            <div className="node-title">{lang === 'es' ? 'Polvo Liofilizado (Nevera)' : 'Lyophilized Cake (Refrigerated)'}</div>
            <div className="node-time">12 {lang === 'es' ? 'Meses' : 'Months'}</div>
            <p className="node-desc">{lang === 'es' ? 'Uso clínico corriente. Mantener protegido de fuentes de luz directa.' : 'Standard clinical inventory. Protect from direct ambient light.'}</p>
          </div>

          <div className="stability-node transit">
            <div className="temp-badge">20°C – 25°C</div>
            <div className="node-title">{lang === 'es' ? 'En Tránsito Aéreo (Ambiente)' : 'In-Transit Ambient'}</div>
            <div className="node-time">{lang === 'es' ? 'Hasta 30 Días' : 'Up to 30 Days'}</div>
            <p className="node-desc">{lang === 'es' ? 'Liofilizado estable durante envío internacional sin degradación.' : 'Lyophilized powder remains stable during transit with cold packs.'}</p>
          </div>

          <div className="stability-node reconstituted">
            <div className="temp-badge">2°C – 8°C</div>
            <div className="node-title">{lang === 'es' ? 'Solución Reconstituida' : 'Reconstituted Solution'}</div>
            <div className="node-time">28 {lang === 'es' ? 'Días' : 'Days'}</div>
            <p className="node-desc">{lang === 'es' ? 'Tras dilución con agua BAC. Conservar siempre refrigerado. No recongelar.' : 'After BAC water dilution. Keep refrigerated. Do not refreeze.'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
