import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/calendar');
});

test('renders the timeline with the people column and day headers', async ({ page }) => {
  const timeline = page.getByTestId('calendar-timeline');
  await expect(timeline).toBeVisible();
  await expect(timeline.getByText('Alina Uzhva')).toBeVisible();
});

test('shows a leave bar for the seeded approved request', async ({ page }) => {
  await expect(page.getByTestId('calendar-leave-bar').first()).toBeVisible();
});

test('stepping to the next month changes the month label', async ({ page }) => {
  const label = page.getByTestId('calendar-month-label');
  const before = await label.textContent();

  await page.getByRole('button', { name: 'Next month' }).click();

  await expect(label).not.toHaveText(before ?? '');
});

test('turning off public holidays removes the holiday markers', async ({ page }) => {
  await expect(page.getByTestId('calendar-holiday').first()).toBeVisible();

  await page.getByRole('button', { name: /View settings/ }).click();
  await page.getByRole('switch', { name: 'Show public holidays' }).click();

  await expect(page.getByTestId('calendar-holiday')).toHaveCount(0);
});

test('the calendar tab shows a month grid and a day opens the detail panel', async ({ page }) => {
  const header = page.getByTestId('calendar-page-header');
  await header.getByRole('link', { name: 'Calendar', exact: true }).click();

  const grid = page.getByTestId('calendar-month-grid');
  await expect(grid).toBeVisible();

  await grid.getByTestId('calendar-month-day').filter({ hasText: /\d/ }).first().click();
  await expect(page.getByTestId('calendar-day-panel')).toBeVisible();
});

test('the my view renders a month grid without the timeline tabs', async ({ page }) => {
  const header = page.getByTestId('calendar-page-header');
  await header.getByRole('link', { name: 'My', exact: true }).click();

  await expect(page.getByTestId('calendar-month-grid')).toBeVisible();
  await expect(header.getByRole('link', { name: 'Timeline' })).toHaveCount(0);
});
