import { test, expect } from '@playwright/test';

test('contact form provides client-side required-field feedback', async ({ page }) => {
  // Next.js may compile this route on first access during a dev-server E2E run.
  // DOMContentLoaded avoids waiting for unrelated late-loading assets.
  test.setTimeout(60_000);
  await page.goto('/contact', { waitUntil: 'domcontentloaded', timeout: 60_000 });

  const submit = page.getByRole('button', { name: /send message/i });
  await expect(submit).toBeVisible({ timeout: 15_000 });
  await submit.click();
  // Native required controls prevent an empty submission; custom forms may show inline feedback.
  const invalidCount = await page.locator(':invalid').count();
  const alertCount = await page.getByRole('alert').count();
  expect(invalidCount + alertCount).toBeGreaterThan(0);
});
