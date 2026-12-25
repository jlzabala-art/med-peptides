import { describe, it, expect } from 'vitest';
import { computeAgencyPricingBreakdown, computePriceDeltaPct } from '../procurementCalculations';
import { resolvePostLoginDestination } from '../../../utils/authRedirect';

describe('procurementCalculations', () => {
  it('computes exact Magenta/Lotusland -25% discount + 6% commission breakdown', () => {
    const b = computeAgencyPricingBreakdown(198550, 25, 6);
    expect(b.supplierNetUSD).toBe(148912.5);
    expect(b.commissionUSD).toBe(8934.75);
    expect(b.clientTotalUSD).toBe(157847.25);
  });

  it('computes price delta percentage safely', () => {
    expect(computePriceDeltaPct(100, 100)).toBe(0);
    expect(computePriceDeltaPct(110, 100)).toBe(10);
    expect(computePriceDeltaPct(100, 0)).toBeNull();
  });
});

describe('authRedirect.resolvePostLoginDestination', () => {
  it('routes admins, account managers, and standard roles safely', () => {
    expect(resolvePostLoginDestination({ isAdmin: true, storedTarget: '/patient' })).toBe('/admin');
    expect(resolvePostLoginDestination({ isAdmin: true, storedTarget: '/admin/quotes' })).toBe('/admin/quotes');
    expect(resolvePostLoginDestination({ isAccountManager: true })).toBe('/admin/prescriptions');
    expect(resolvePostLoginDestination({ role: 'doctor' })).toBe('/doctor');
    expect(resolvePostLoginDestination({ role: 'pending' })).toBe('/auth?tab=register');
  });

  it('blocks external protocol-relative open redirects', () => {
    expect(resolvePostLoginDestination({ role: 'patient', storedTarget: '//evil.com' })).toBe('/patient');
  });
});
