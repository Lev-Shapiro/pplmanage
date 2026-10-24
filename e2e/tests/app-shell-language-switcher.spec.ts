import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('top navbar lets an authenticated user switch the app to Ukrainian', async ({ page }) => {
  const navbar = page.getByRole('banner');
  await expect(navbar).toBeVisible();

  const languageSwitcher = navbar.getByRole('combobox', { name: 'Language' });
  await expect(languageSwitcher).toBeVisible();

  await languageSwitcher.selectOption({ label: 'Українська' });

  await expect(navbar.getByRole('button', { name: 'Швидко додати' })).toBeVisible();
});
