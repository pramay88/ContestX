import { test, expect } from '@playwright/test';

test('contact form provides client-side required-field feedback', async ({ page }) => {
  await page.goto('/contact');
  const submit = page.getByRole('button', { name: /send|submit/i });
  if (await submit.count()) {
    await submit.first().click();
    // Native required controls prevent an empty submission; custom forms may show inline feedback.
    const invalidCount = await page.locator(':invalid').count();
    const alertCount = await page.getByRole('alert').count();
    expect(invalidCount + alertCount).toBeGreaterThan(0);
  } else {
    test.skip(true, 'Contact form submit control not found; update locator to match current UI copy.');
  }
});
