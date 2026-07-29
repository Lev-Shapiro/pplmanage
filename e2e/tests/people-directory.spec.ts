import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/people/directory');
});

test('shows the Directory heading and the total count line', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Directory' })).toBeVisible();
  await expect(page.getByText('Displaying 1 - 24 of 93 in total', { exact: true })).toBeVisible();
});

test('list view renders the six directory columns in order', async ({ page }) => {
  const headers = page.getByRole('columnheader');
  await expect(headers).toHaveText([
    'Full name',
    'Position',
    'Department',
    'Location',
    'Manager',
    'Starts on',
  ]);
});

test('first row shows Alina Fursenko with the start date formatted as DD.MM.YYYY', async ({ page }) => {
  const firstRow = page.getByRole('table').getByRole('row').nth(1);
  await expect(firstRow).toContainText('Alina Fursenko');
  await expect(firstRow).toContainText('Business Analyst');
  await expect(firstRow).toContainText('XCritical UA');
  await expect(firstRow).toContainText('Dnipro');
  await expect(firstRow).toContainText('Veronika Zaiets');
  await expect(firstRow).toContainText('07.11.2018');
});

test('clicking page 4 shows the last 21 employees', async ({ page }) => {
  const pageFour = page
    .getByRole('button', { name: '4', exact: true })
    .or(page.getByRole('link', { name: '4', exact: true }));
  await pageFour.click();

  await expect(page.getByText('Displaying 73 - 93 of 93 in total', { exact: true })).toBeVisible();

  const table = page.getByRole('table');
  const dataRows = table.getByRole('row').filter({ hasNot: page.getByRole('columnheader') });
  await expect(dataRows).toHaveCount(21);
});
