import { test, expect } from '@playwright/test';

test.describe('public ContestX journeys', () => {
  test('visitor can open the main public pages', async ({ page }) => {
    for (const path of ['/', '/contests', '/about', '/contact']) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response, `navigation to ${path}`).not.toBeNull();
      expect(response!.status(), `${path} response status`).toBeLessThan(400);
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });

  test('contact message type icon does not overlap the selected label', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });

    const select = page.locator('#contact-type');
    const icon = page.locator('.cx-form-select-icon');

    await expect(select).toBeVisible();
    await expect(icon).toBeVisible();

    const metrics = await page.evaluate(() => {
      const selectElement = document.querySelector<HTMLSelectElement>('#contact-type');
      const iconElement = document.querySelector<SVGElement>('.cx-form-select-icon');

      if (!selectElement || !iconElement) {
        throw new Error('Contact type select or leading icon is missing');
      }

      const selectRect = selectElement.getBoundingClientRect();
      const iconRect = iconElement.getBoundingClientRect();
      const paddingLeft = Number.parseFloat(getComputedStyle(selectElement).paddingLeft);

      return {
        paddingLeft,
        iconRightFromSelect: iconRect.right - selectRect.left,
      };
    });

    expect(
      metrics.paddingLeft,
      'select text padding should clear the leading icon with a visible gap',
    ).toBeGreaterThanOrEqual(metrics.iconRightFromSelect + 8);
  });

  test('contests page renders without an uncaught page error', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('/contests', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toBeEmpty();
    expect(pageErrors).toEqual([]);
  });

  test('login and profile routes are reachable', async ({ page }) => {
    const login = await page.goto('/login', { waitUntil: 'domcontentloaded' });
    expect(login?.status()).toBeLessThan(400);
    const profile = await page.goto('/profile', { waitUntil: 'domcontentloaded' });
    expect(profile?.status()).toBeLessThan(500);
  });
});

test.describe('responsive layout consistency', () => {
  for (const viewport of [
    { width: 1440, height: 900, label: 'desktop' },
    { width: 1366, height: 768, label: 'laptop' },
    { width: 768, height: 1024, label: 'tablet' },
    { width: 390, height: 844, label: 'mobile' },
    { width: 320, height: 720, label: 'small mobile' },
  ]) {
    test(`public pages have no horizontal overflow at ${viewport.label}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      for (const path of ['/', '/contests', '/about', '/contact']) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('body')).not.toBeEmpty();

        const dimensions = await page.evaluate(() => ({
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
        }));

        expect(
          Math.max(dimensions.documentWidth, dimensions.bodyWidth),
          `${path} should not overflow horizontally at ${viewport.width}px`,
        ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
      }
    });
  }

  test('homepage hero stays within the first desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const hero = page.locator('.cx-hero');
    await expect(hero).toBeVisible();

    const bounds = await hero.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeLessThan(760);
  });

  test('contest calendar uses compact day cells on laptop screens', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/contests', { waitUntil: 'domcontentloaded' });

    const dayCell = page.locator('.cx-calendar-day').first();
    await expect(dayCell).toBeVisible({ timeout: 15_000 });

    const bounds = await dayCell.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeLessThanOrEqual(80);
  });
});
