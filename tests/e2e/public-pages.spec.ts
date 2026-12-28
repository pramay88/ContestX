import { test, expect } from '@playwright/test';

test.describe('public ContestX journeys', () => {
  test('visitor can open the main public pages', async ({ page }) => {
    for (const path of ['/', '/contests', '/about', '/contact', '/login']) {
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
    { width: 1024, height: 768, label: 'small laptop' },
    { width: 768, height: 1024, label: 'tablet' },
    { width: 430, height: 932, label: 'large mobile' },
    { width: 390, height: 844, label: 'mobile' },
    { width: 360, height: 800, label: 'compact mobile' },
    { width: 320, height: 720, label: 'small mobile' },
  ]) {
    test(`public pages have no horizontal overflow at ${viewport.label}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      for (const path of ['/', '/contests', '/about', '/contact', '/login']) {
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

  test('homepage hero stacks without overlapping on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const copy = page.locator('.cx-hero-copy');
    const visual = page.locator('.cx-hero-visual');
    await expect(copy).toBeVisible();
    await expect(visual).toBeVisible();

    const [copyBounds, visualBounds] = await Promise.all([
      copy.boundingBox(),
      visual.boundingBox(),
    ]);

    expect(copyBounds).not.toBeNull();
    expect(visualBounds).not.toBeNull();
    expect(
      visualBounds!.y,
      'the live schedule panel should begin after the hero copy',
    ).toBeGreaterThanOrEqual(copyBounds!.y + copyBounds!.height - 1);

    const columns = await page.locator('.cx-hero').evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns,
    );
    expect(columns.trim().split(/\s+/)).toHaveLength(1);
  });

  test('contact and login primary actions remain reachable on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    const contactSubmit = page.getByRole('button', { name: /send message/i });
    await expect(contactSubmit).toBeVisible();
    await contactSubmit.scrollIntoViewIfNeeded();
    await expect(contactSubmit).toBeInViewport();

    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    const loginSubmit = page.getByRole('button', { name: /sign in to contestx/i });
    await expect(loginSubmit).toBeVisible();
    await loginSubmit.scrollIntoViewIfNeeded();
    await expect(loginSubmit).toBeInViewport();
  });


  test('mobile contests view exposes working filter controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/contests', { waitUntil: 'domcontentloaded' });

    const filterButton = page.getByTestId('mobile-contest-filters-trigger');
    const dialog = page.getByTestId('mobile-contest-filters-dialog');

    // Verify the filter trigger is available.
    await expect(filterButton).toBeVisible();
    await expect(filterButton).toBeEnabled();
    await expect(filterButton).toHaveAttribute('aria-expanded', 'false');

    // Open the filter dialog.
    await filterButton.click();

    await expect(filterButton).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');

    // Verify platform checkboxes are interactive.
    const checkbox = dialog.getByRole('checkbox').first();

    await expect(
      checkbox,
      'A selectable platform checkbox should be available inside the dialog'
    ).toBeVisible();

    await expect(checkbox).toBeEnabled({ timeout: 15_000 });

    const wasChecked = await checkbox.isChecked();

    await checkbox.setChecked(!wasChecked);

    await expect(checkbox).toBeChecked({ checked: !wasChecked });

    // Verify Apply is visible and reachable.
    const applyButton = dialog.getByTestId('mobile-contest-filters-apply');

    await expect(applyButton).toBeVisible();
    await expect(applyButton).toBeInViewport();

    await applyButton.click();

    await expect(dialog).toBeHidden();
    await expect(filterButton).toHaveAttribute('aria-expanded', 'false');

    // Reopen and verify Escape closes the dialog.
    await filterButton.click();

    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(filterButton).toHaveAttribute('aria-expanded', 'false');
  });


  test('contest sidebar does not stretch to fill the viewport on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contests', { waitUntil: 'domcontentloaded' });

    const sidebar = page.locator('.cx-contests-aside');
    await expect(sidebar).toBeVisible();

    const bounds = await sidebar.boundingBox();
    expect(bounds).not.toBeNull();
    expect(
      bounds!.height,
      'the upcoming-contests panel should fit its content instead of filling the viewport',
    ).toBeLessThan(700);

    const position = await sidebar.evaluate((element) => getComputedStyle(element).position);
    expect(position).toBe('static');
  });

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
