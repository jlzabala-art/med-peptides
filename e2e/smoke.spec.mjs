import { test, expect } from '@playwright/test';

test.describe('Atlas Health Services — Public Smoke Suite', () => {
  test('landing page loads cleanly with zero mobile horizontal overflow', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const res = await page.goto('/');
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('#public-unified-footer')).toBeVisible();
    await expect(page.locator('[aria-label*="Atlas AI"]').first()).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasHorizontalOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test('login page renders sign-in form', async ({ page }) => {
    const res = await page.goto('/login');
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible();
  });

  test('peptide reconstitution calculator loads', async ({ page }) => {
    const res = await page.goto('/calculator');
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator('main').first()).toBeVisible();
  });

  test('peptide monograph /p/bpc-157 renders cleanly', async ({ page }) => {
    const res = await page.goto('/p/bpc-157');
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator('h1').first()).toBeVisible();
  });
});
