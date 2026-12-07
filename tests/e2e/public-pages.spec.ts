import { test, expect } from '@playwright/test';

test.describe('public ContestX journeys', () => {
  test('visitor can open the main public pages', async ({ page }) => {
    for (const path of ['/', '/contests', '/about', '/contact']) {
      const response = await page.goto(path);
      expect(response, `navigation to ${path}`).not.toBeNull();
      expect(response!.status(), `${path} response status`).toBeLessThan(400);
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });

  test('contests page renders without an uncaught page error', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('/contests');
    await expect(page.locator('body')).not.toBeEmpty();
    expect(pageErrors).toEqual([]);
  });

  test('login and profile routes are reachable', async ({ page }) => {
    const login = await page.goto('/login');
    expect(login?.status()).toBeLessThan(400);
    const profile = await page.goto('/profile');
    expect(profile?.status()).toBeLessThan(500);
  });
});
