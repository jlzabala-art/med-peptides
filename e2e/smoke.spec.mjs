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

  test('GLOW monograph /p/glow has no Lotusland or price leaks on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const res = await page.goto('/p/glow');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/lotusland/i);
    expect(bodyText).not.toMatch(/[$€]\s*\d+|\bAED\s*\d+/i);
  });

  test('vial label PDF /api/vial-label/glow returns valid PDF', async ({ request }) => {
    const res = await request.get('/api/vial-label/glow');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type'] || '').toContain('application/pdf');
  });

  test('raw API datasheet /raw/virgin-olive-oil has no fabricated chemistry', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const res = await page.goto('/raw/virgin-olive-oil');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Na2SeO3');
    expect(bodyText).not.toContain('GHS06');
    expect(bodyText).not.toMatch(/Lyophilized sterile vial/i);
  });

  test('clinical blog index navigates to article cleanly on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const res = await page.goto('/blog');
    expect(res?.status()).toBeLessThan(400);
    const firstPost = page.locator('a[href^="/blog/"]').first();
    if ((await firstPost.count()) > 0) {
      await firstPost.click();
      await page.waitForURL(/\/blog\/.+/);
      await expect(page.locator('article, h1').first()).toBeVisible();
    }
  });

  test('home opens Vaul GcpMobileSheet quick-category drawer on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const res = await page.goto('/');
    expect(res?.status()).toBeLessThan(400);
    const browseBtn = page.getByRole('button', { name: /Browse Categories/i });
    await expect(browseBtn).toBeVisible();
    await browseBtn.click();
    await expect(page.getByText('Quick Clinical Categories')).toBeVisible();
  });

  test('B2B client quote /b2b/quotes/magenta/QT-MAG-20261224 renders cleanly on mobile without leaks', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    const res = await page.goto('/b2b/quotes/magenta/QT-MAG-20261224');
    expect(res?.status()).toBe(200);
    await expect(page.locator('text=$157,847.25 >> visible=true').first()).toBeVisible();
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Something went wrong|ReferenceError|Cannot access/i);
    expect(bodyText).not.toMatch(/mediluxe|25%\s*discount|6%\s*commission/i);
    expect(bodyText).toContain('2027-03-24');
    expect(bodyText).toContain('1026993-38-3');
    expect(bodyText).toContain('108174-48-7');

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasHorizontalOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test('ETERNA hub loads cleanly without Safari history.replaceState loop or SecurityError', async ({ page }) => {
    const pageErrors = [];
    const securityErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
      if (/SecurityError|replaceState/i.test(err.message)) securityErrors.push(err.message);
    });
    await page.addInitScript(() => {
      window.__atlasReplaceCount = 0;
      const orig = window.history.replaceState.bind(window.history);
      window.history.replaceState = (...args) => {
        window.__atlasReplaceCount += 1;
        return orig(...args);
      };
    });

    const res = await page.goto('/eterna?audience=b2c&module=proage&lang=en&currency=USD');
    expect(res?.status()).toBe(200);
    await page.waitForTimeout(1500);
    const replaceCount = await page.evaluate(() => window.__atlasReplaceCount || 0);
    expect(replaceCount).toBeLessThan(15);
    expect(securityErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
