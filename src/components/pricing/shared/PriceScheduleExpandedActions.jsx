'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  Calculator,
  Copy,
  FilePlus2,
  Sparkles,
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { useAtlasContext } from '@/context/AtlasContextProvider';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { buildPriceActionPayload } from './priceActionHelpers';
import './PriceScheduleActions.css';

/**
 * PriceScheduleExpandedActions
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified, non-redundant GCP action bar rendered inside expandableRender panels
 * across all /pricing/* DataTables (Quote & Quick View live in the row above).
 * Fully bilingual (EN/ES) and responsive on laptop & mobile (>=44px touch targets).
 */
export default function PriceScheduleExpandedActions({
  item,
  currency = 'EUR',
  unitPrice = null,
  formattedPrice = '',
  categoryLabel = '',
  monographUrl = null,
  lang = null,
  noTopBorder = false,
  onPrescribe = null,
  onOpenCalculator = null,
  onOpenMonograph = null,
}) {
  const { openAtlasAi } = useAtlasContext();
  const workspace = usePublicWorkspace();
  const { can } = useRoleAccess();
  const canPrescribe = can('create:prescriptions');
  const effectiveLang = (lang || workspace?.lang || 'en').toLowerCase();
  const isEs = effectiveLang === 'es';

  const payload = useMemo(
    () =>
      buildPriceActionPayload(item, {
        currency,
        unitPrice,
        formattedPrice,
        monographUrl,
        categoryLabel,
      }),
    [item, currency, unitPrice, formattedPrice, monographUrl, categoryLabel]
  );

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(payload.b2bSummaryText);
      toast.success(
        isEs
          ? `Resumen B2B de ${payload.name} copiado ✓`
          : `Copied ${payload.name} B2B summary`
      );
    } catch {
      toast.error(isEs ? 'No se pudo copiar al portapapeles' : 'Unable to copy to clipboard');
    }
  };

  const handleAskAi = (e) => {
    e.stopPropagation();
    openAtlasAi?.(payload.atlasContext);
  };

  return (
    <div
      className={`ps-expanded-actions${noTopBorder ? ' is-borderless' : ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button type="button" className="ps-expanded-btn" onClick={handleCopy}>
        <Copy size={14} />
        <span>{isEs ? 'Copiar Resumen B2B' : 'Copy B2B Summary'}</span>
      </button>

      <button type="button" className="ps-expanded-btn is-ai" onClick={handleAskAi}>
        <Sparkles size={14} />
        <span>{isEs ? 'Preguntar a Atlas AI' : 'Ask AI'}</span>
      </button>

      {canPrescribe && typeof onPrescribe === 'function' && (
        <button
          type="button"
          className="ps-expanded-btn"
          onClick={(e) => {
            e.stopPropagation();
            onPrescribe(item);
          }}
        >
          <FilePlus2 size={14} />
          <span>{isEs ? 'Prescribir / Usar en Rx' : 'Prescribe / Use in Rx'}</span>
        </button>
      )}

      {typeof onOpenCalculator === 'function' && (
        <button
          type="button"
          className="ps-expanded-btn"
          onClick={(e) => {
            e.stopPropagation();
            onOpenCalculator(item);
          }}
        >
          <Calculator size={14} />
          <span>{isEs ? 'Calculadora U-100' : 'Reconstitution Calc'}</span>
        </button>
      )}

      {(typeof onOpenMonograph === 'function' || payload.resolvedMonographUrl) && (
        <a
          href={payload.resolvedMonographUrl || '#'}
          className="ps-expanded-btn is-primary"
          onClick={(e) => {
            e.stopPropagation();
            if (typeof onOpenMonograph === 'function') {
              e.preventDefault();
              onOpenMonograph(item, payload.resolvedMonographUrl);
            }
          }}
        >
          <span>{isEs ? 'Abrir Monografía Completa' : 'Open Full Monograph'}</span>
          <ArrowRight size={14} />
        </a>
      )}
    </div>
  );
}
