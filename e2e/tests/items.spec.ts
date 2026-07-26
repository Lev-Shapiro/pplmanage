import { expect, test } from '@playwright/test';

test('creates an item through the UI form and sees it in the list', async ({ page }) => {
  const itemName = `Test item ${Date.now()}`;

  await page.goto('/items');
  await page.getByPlaceholder('Item name').fill(itemName);
  await page.getByRole('button', { name: 'Add item' }).click();

  await expect(page.getByText(itemName)).toBeVisible();
});
