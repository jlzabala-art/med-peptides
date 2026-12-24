import { describe, it, expect } from 'vitest';
import {
  normalizeQuoteItemKey,
  computeInboundMessageIdHash,
  computeSemanticFingerprint,
  computeItemOverlapScore,
  classifyInboundDecision,
} from '../inboundQuoteDedupe';

describe('inboundQuoteDedupe (4-layer anti-duplicate engine)', () => {
  it('normalizes peptide names consistently across formatting variations', () => {
    expect(normalizeQuoteItemKey('Cartalax (10g)')).toBe('cartalax');
    expect(normalizeQuoteItemKey('Thymogen (Glu-Trp)')).toBe('thymogen');
    expect(normalizeQuoteItemKey('SNAP-8 10 g')).toBe('snap8');
  });

  it('produces identical semantic fingerprint regardless of item order or casing', () => {
    const fpA = computeSemanticFingerprint({
      direction: 'client_rfq',
      entityKey: 'Magenta Pharma Medicine Trading LLC',
      items: [
        { name: 'Cartalax', quantityGrams: 10 },
        { name: 'SNAP-8', quantityGrams: 10 },
      ],
    });
    const fpB = computeSemanticFingerprint({
      direction: 'client_rfq',
      entityKey: 'MAGENTA PHARMA LLC',
      items: [
        { name: 'snap-8 (10g)', quantityGrams: 10 },
        { name: 'CARTALAX', quantityGrams: 10 },
      ],
    });
    expect(fpA).toBe(fpB);
  });

  it('Layer 1: skips exact duplicate Message-ID immediately', () => {
    const h1 = computeInboundMessageIdHash('<abc@mail.com>');
    const h2 = computeInboundMessageIdHash('<abc@mail.com>');
    expect(h1).toBe(h2);
    const res = classifyInboundDecision({ messageExists: true, direction: 'client_rfq', confidence: 0.99 });
    expect(res.action).toBe('skip_duplicate');
  });

  it('Layer 3: skips duplicate client RFQ with same fingerprint, merges priced supplier reply', () => {
    const clientDup = classifyInboundDecision({
      fingerprintMatch: { id: 'rfq-1', status: 'pending' },
      direction: 'client_rfq',
      hasIncomingPrices: false,
    });
    expect(clientDup.action).toBe('skip_duplicate');
    expect(clientDup.matchedId).toBe('rfq-1');

    const supplierReply = classifyInboundDecision({
      fingerprintMatch: { id: 'SQ-LOTUS-1', status: 'awaiting' },
      direction: 'supplier_quote',
      hasIncomingPrices: true,
    });
    expect(supplierReply.action).toBe('merge_quoted');
    expect(supplierReply.matchedId).toBe('SQ-LOTUS-1');
  });

  it('Layer 4: flags partial overlap >= 70% or low confidence for Admin review', () => {
    const overlap = computeItemOverlapScore(
      [{ name: 'Cartalax' }, { name: 'Thymogen' }, { name: 'Testagen' }],
      [{ name: 'Cartalax' }, { name: 'Thymogen' }, { name: 'Testagen' }, { name: 'SNAP-8' }]
    );
    expect(overlap).toBeCloseTo(0.75);

    const partial = classifyInboundDecision({
      overlapMatch: { id: 'SQ-OLD-1', score: overlap },
      direction: 'supplier_quote',
      confidence: 0.9,
    });
    expect(partial.action).toBe('needs_review');

    const lowConf = classifyInboundDecision({ direction: 'unknown', confidence: 0.4 });
    expect(lowConf.action).toBe('needs_review');
  });
});
