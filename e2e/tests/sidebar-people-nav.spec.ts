import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('clicking the People sidebar row opens the submenu instead of navigating to the empty People page', async ({ page }) => {
  const sidebar = page.getByTestId('sidebar-nav-desktop');
  await sidebar.getByRole('link', { name: 'People', exact: true }).click();

  await expect(page.getByRole('link', { name: 'Directory', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Teams', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Org chart', exact: true })).toBeVisible();

  await expect(page).not.toHaveURL(/\/people$/);
});

test('the People dropdown is not clipped by the sidebar and its links are clickable at their real screen position', async ({ page }) => {
  const sidebar = page.getByTestId('sidebar-nav-desktop');
  await sidebar.getByRole('button', { name: 'People submenu' }).click();

  const directoryLink = page.getByRole('link', { name: 'Directory', exact: true });
  await expect(directoryLink).toBeVisible();

  const box = await directoryLink.boundingBox();
  if (!box) throw new Error('Directory link has no bounding box');
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  const hitsDirectoryLink = await directoryLink.evaluate((el, point) => {
    const hitElement = document.elementFromPoint(point.x, point.y);
    return hitElement !== null && el.contains(hitElement);
  }, center);
  expect(hitsDirectoryLink).toBe(true);

  await page.mouse.click(center.x, center.y);
  await expect(page).toHaveURL(/\/people\/directory$/);
});
