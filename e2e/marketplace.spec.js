import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  test(`browse & auth pages render with zero axe violations (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /What We Do/i })).toBeVisible();
    const homeScan = await new AxeBuilder({ page }).analyze();
    expect(homeScan.violations).toEqual([]);

    await page.goto('/location');
    await expect(page.getByRole('heading', { name: /Check Your Location/i })).toBeVisible();
    const locScan = await new AxeBuilder({ page }).analyze();
    expect(locScan.violations).toEqual([]);

    await page.goto('/browse');
    await expect(page.getByRole('heading', { name: /Nearby Surplus Deals/i })).toBeVisible();
    const browseScan = await new AxeBuilder({ page }).analyze();
    expect(browseScan.violations).toEqual([]);

    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: /Sign in/i })).toBeVisible();
    const authScan = await new AxeBuilder({ page }).analyze();
    expect(authScan.violations).toEqual([]);
  });
}
