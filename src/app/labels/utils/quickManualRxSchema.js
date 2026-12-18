import { z } from 'zod';

export const QMRX_DRAFT_KEY = 'atlas_quick_manual_rx_draft_v1';

export const quickManualRxPartSchema = z.object({
  formulaQuery: z.string().trim().min(1, 'Formula or product title is required').max(160),
  volume: z.string().trim().max(60).optional().default(''),
  ingredientChips: z.array(z.string().trim().max(100)).optional().default([]),
  directions: z.string().trim().max(400).optional().default(''),
  batchNumber: z.string().trim().max(60).optional().default(''),
  expiryDate: z.string().trim().max(30).optional().default(''),
});

export const quickManualRxSchema = z.object({
  patientName: z.string().trim().min(2, 'Patient name is required').max(140),
  doctorName: z.string().trim().max(140).optional().default(''),
  clinicName: z.string().trim().max(140).optional().default(''),
  parts: z.array(quickManualRxPartSchema).min(1, 'At least one prescription part is required').max(12),
});

export function loadQuickManualRxDraft() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(QMRX_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveQuickManualRxDraft(draft) {
  if (typeof window === 'undefined' || !draft) return;
  try {
    window.localStorage.setItem(QMRX_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota errors
  }
}

export function clearQuickManualRxDraft() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(QMRX_DRAFT_KEY);
  } catch {
    // ignore
  }
}
