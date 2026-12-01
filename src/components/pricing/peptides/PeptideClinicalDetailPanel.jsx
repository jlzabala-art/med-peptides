'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  Clock,
  Droplets,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getPeptideClinicalSummary } from '@/constants/peptidePharmacology';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import CopyableId from '@/components/ui/CopyableId';
import PriceScheduleExpandedActions from '@/components/pricing/shared/PriceScheduleExpandedActions';
import './PeptideClinicalDetailPanel.css';

function resolveRegulatoryLabel(row, isEs) {
  if (!row?.fdaStatus && !row?.fdaBucket) return null;
  if (isEs) {
    if (row.fdaBucket === 'fda_503a') return { label: '503A Magistral', positive: true };
    if (row.fdaBucket === 'fda_approved') return { label: 'Aprobado FDA', positive: true };
    if (row.fdaBucket === 'clinical_ind') return { label: 'Fase Clínica IND', positive: false };
    return { label: 'Estándar Analítico', positive: false };
  }
  const shortText = String(row.fdaStatus?.shortBadge || '503A').replace(/\s*✓\s*$/u, '').trim();
  const positive = row.fdaBucket === 'fda_503a' || row.fdaBucket === 'fda_approved';
  return { label: shortText, positive };
}

/**
 * PeptideClinicalDetailPanel
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified Google Cloud Console Master-Detail Inspector for /pricing/peptides.
 * Shared across Laptop DataTable expandable rows and Mobile PeptideMobileCard.
 *
 * Structure:
 *  - Band 1: Compact GCP metadata strip (vial format, route, half-life, CAS, regulatory)
 *  - Band 2: Balanced 1fr/1fr clinical + exact per-vial reconstitution cards
 *            (reconstitution card promotes to top on mobile; MoA uses progressive disclosure)
 *  - Band 3: Single crisp bilingual action footer (PriceScheduleExpandedActions)
 */
export default function PeptideClinicalDetailPanel({
  row,
  lang = null,
  currency = 'EUR',
  compact = false,
  onFilterByPeptide = null,
}) {
  const workspace = usePublicWorkspace();
  const effectiveLang = (lang || workspace?.lang || 'en').toLowerCase();
  const isEs = effectiveLang === 'es';

  if (!row) return null;

  const clinical = getPeptideClinicalSummary(
    row.productName,
    row.therapeuticClass || row.category,
    effectiveLang,
    row.dosage
  );

  const normName = String(row.productName || '').toLowerCase();
  const isPelletSynergyCandidate =
    /bpc-157|cjc|ipamorelin|sermorelin|tesamorelin|epitalon|ghk-cu|nad\+|mots-c|pt-141|kisspeptin|gonadorelin|hcg|aod/.test(
      normName
    ) ||
    /longevity|hormone|endocrine|gh|regenerative|repair|metabolic/i.test(
      String(row.therapeuticClass || row.category || '')
    );

  const pelletParams = new URLSearchParams();
  if (isEs) pelletParams.set('lang', 'es');
  if (currency) pelletParams.set('currency', currency);
  const pelletHref = `/pricing/pellets${pelletParams.toString() ? `?${pelletParams.toString()}` : ''}`;

  const targetSlug = row.slug || row.productId || row.id || '';
  const cleanDoseParam = String(row.dosage || '').replace(/\s+/g, '').toLowerCase();
  const monographParams = new URLSearchParams();
  if (cleanDoseParam) monographParams.set('dose', cleanDoseParam);
  if (isEs) monographParams.set('lang', 'es');
  const monographUrl = targetSlug
    ? `/p/${encodeURIComponent(targetSlug)}${monographParams.toString() ? `?${monographParams.toString()}` : ''}`
    : null;

  const regulatory = resolveRegulatoryLabel(row, isEs);
  const synergyText = clinical.synergy || clinical.stack;
  const resolvedUnitPrice = Number(row.clinicPrice ?? row.unitPrice ?? row.price_1x ?? row.price ?? 0);

  return (
    <div
      className={`pdp-root${compact ? ' is-compact' : ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* ── Band 1: Compact GCP Metadata Strip ──────────────────────────── */}
      <div className="pdp-meta-strip">
        {row.dosage && (
          <span className="pdp-meta-chip is-vial">
            {row.dosage} · 10R
          </span>
        )}

        <span className="pdp-meta-chip is-route">
          <Activity size={11} color="#5f6368" />
          <span>{clinical.route || 'SubQ'}</span>
        </span>

        {clinical.halfLife && (
          <span className="pdp-meta-chip">
            <Clock size={11} color="#5f6368" />
            <span>
              {isEs ? 'T½:' : 'Half-life:'} {clinical.halfLife}
            </span>
          </span>
        )}

        {clinical.casNumber && (
          <span className="pdp-meta-cas">
            <span className="pdp-meta-cas-label">CAS</span>
            <CopyableId value={clinical.casNumber} />
          </span>
        )}

        {regulatory && (
          <span
            className={`pdp-meta-chip ${
              regulatory.positive ? 'is-regulatory' : 'is-regulatory-neutral'
            }`}
          >
            <ShieldCheck size={11} />
            <span>{regulatory.label}</span>
          </span>
        )}
      </div>

      {/* ── Band 2: Balanced 2-Column Spec Grid ─────────────────────────── */}
      <div className="pdp-grid">
        {/* Card A: Clinical Profile & Synergies */}
        <section className="pdp-card pdp-card-clinical">
          <div>
            <div className="pdp-section-label">
              <Sparkles size={12} color="#5f6368" />
              <span>{isEs ? 'Indicación Clínica Primaria' : 'Primary Clinical Indication'}</span>
            </div>
            <p className="pdp-indication-text">{clinical.indication}</p>
          </div>

          {/* Progressive Disclosure: Open by default on Desktop, Collapsible on Mobile */}
          <details className="pdp-moa-details" open={!compact}>
            <summary className="pdp-moa-summary">
              <span className="pdp-section-label">
                <Activity size={12} color="#5f6368" />
                <span>{isEs ? 'Mecanismo de Acción y Vía Diana' : 'Mechanism of Action & Target Pathway'}</span>
              </span>
              <ChevronDown size={14} className="pdp-moa-chevron" />
            </summary>
            <div className="pdp-moa-body">
              <p className="pdp-moa-text">{clinical.moa}</p>
              {clinical.targetSystem && (
                <div className="pdp-pathway-row">
                  <span className="pdp-pathway-key">
                    {isEs ? 'Vía Diana:' : 'Target Pathway:'}
                  </span>
                  <span className="pdp-pathway-val">{clinical.targetSystem}</span>
                </div>
              )}
            </div>
          </details>

          {synergyText && (
            <div className="pdp-synergy-block">
              <div className="pdp-section-label">
                <Layers size={12} color="#5f6368" />
                <span>{isEs ? 'Sinergias Clínicas' : 'Clinical Synergies'}</span>
              </div>
              <p className="pdp-synergy-text">{synergyText}</p>
              {(clinical.crossSellName || isPelletSynergyCandidate) && (
                <div className="pdp-synergy-links">
                  {clinical.crossSellName && typeof onFilterByPeptide === 'function' && (
                    <button
                      type="button"
                      className="pdp-synergy-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFilterByPeptide(clinical.crossSellName);
                      }}
                    >
                      <ArrowUpRight size={13} />
                      <span>
                        {isEs
                          ? `Ver ${clinical.crossSellName} (Sinergia)`
                          : `View ${clinical.crossSellName} (Stack)`}
                      </span>
                    </button>
                  )}
                  {isPelletSynergyCandidate && (
                    <Link
                      href={pelletHref}
                      className="pdp-synergy-link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ArrowUpRight size={13} />
                      <span>
                        {isEs ? 'Explorar Pellets BHRT' : 'Explore BHRT Hormone Pellets'}
                      </span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Card B: Exact Per-Vial Reconstitution & U-100 Syringe Math */}
        <section className="pdp-card pdp-card-recon">
          <div className="pdp-section-head pdp-card-header-divider">
            <span className="pdp-section-label">
              <Droplets size={12} color="#5f6368" />
              <span>
                {isEs
                  ? 'Reconstitución y Regla Jeringa (U-100)'
                  : 'Reconstitution & Syringe Math (U-100)'}
              </span>
            </span>

            {clinical.computedForVialMg ? (
              <span className="pdp-vial-badge">
                {isEs
                  ? `Calculado · vial ${clinical.computedForVialMg} mg`
                  : `Calculated · ${clinical.computedForVialMg} mg vial`}
              </span>
            ) : clinical.isBlend ? (
              <span className="pdp-vial-badge is-blend">
                {isEs ? 'Fórmula Combinada' : 'Multi-Peptide Blend'}
              </span>
            ) : null}
          </div>

          <div className="pdp-recon-headline">{clinical.recon}</div>

          <div className="pdp-syringe-callout">{clinical.syringeCalc}</div>

          <div className="pdp-spec-list">
            <div className="pdp-spec-row">
              <span className="pdp-spec-key">
                {isEs ? 'Pauta estándar' : 'Standard dose'}
              </span>
              <span className="pdp-spec-val">{clinical.dose}</span>
            </div>

            {clinical.vialYield && (
              <div className="pdp-spec-row">
                <span className="pdp-spec-key">
                  {isEs ? 'Rendimiento' : 'Vial yield'}
                </span>
                <span className="pdp-spec-val">{clinical.vialYield}</span>
              </div>
            )}

            {clinical.stability && (
              <div className="pdp-spec-row">
                <span className="pdp-spec-key">
                  {isEs ? 'Estabilidad' : 'Storage'}
                </span>
                <span className="pdp-spec-val">{clinical.stability}</span>
              </div>
            )}

            {clinical.hardware && (
              <div className="pdp-spec-row">
                <span className="pdp-spec-key">
                  {isEs ? 'Insumos' : 'Hardware'}
                </span>
                <span className="pdp-spec-val">{clinical.hardware}</span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ── Band 3: Single Clean Unified Action Footer ──────────────────── */}
      <div className="pdp-footer">
        <PriceScheduleExpandedActions
          item={{
            ...row,
            name: row.productName || row.name,
            packSize: row.dosage || (isEs ? 'Vial Liofilizado' : 'Lyophilized Vial'),
            sku: row.sku || row.id,
          }}
          lang={effectiveLang}
          currency={currency}
          unitPrice={resolvedUnitPrice}
          categoryLabel={row.therapeuticClass || row.category || (isEs ? 'Viales de Péptidos' : 'Peptide Vials')}
          monographUrl={monographUrl}
          noTopBorder={true}
          onOpenCalculator={() => {
            if (typeof window !== 'undefined') {
              const slug = String(row.productName || row.name || 'bpc-157')
                .split('(')[0]
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
              const strengthToken = String(row.dosage || '10mg').replace(/\s+/g, '');
              window.location.href = `/calculator?peptide=${encodeURIComponent(slug)}&format=vial&strength=${encodeURIComponent(strengthToken)}${isEs ? '&lang=es' : ''}`;
            }
          }}
        />
      </div>
    </div>
  );
}
