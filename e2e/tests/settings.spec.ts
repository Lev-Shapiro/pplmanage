import { expect, test } from '@playwright/test';

const SETTINGS_GROUP_HEADINGS = ['General', 'Basic', 'HR', 'Payroll', 'Security'];

test('settings index renders all five groups', async ({ page }) => {
  await page.goto('/settings');

  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();

  for (const groupHeading of SETTINGS_GROUP_HEADINGS) {
    await expect(page.getByRole('heading', { name: groupHeading, exact: true })).toBeVisible();
  }
});

test('search narrows the tiles and drops empty groups', async ({ page }) => {
  await page.goto('/settings');

  await page.locator('#settings-search').fill('role');

  await expect(page.getByRole('link', { name: 'Roles and permissions' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Departments' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Payroll', exact: true })).toHaveCount(0);
});

test('an undesigned tile opens its placeholder page instead of a 404', async ({ page }) => {
  await page.goto('/settings');

  await page.getByRole('link', { name: 'Departments' }).click();

  await expect(page).toHaveURL(/\/settings\/departments$/);
  await expect(page.getByRole('heading', { name: 'Departments', exact: true })).toBeVisible();
  await expect(page.getByText(/404|could not be found/i)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Roles and permissions' })).toHaveCount(0);
});

test('a People data field toggle survives a reload', async ({ page }) => {
  await page.goto('/settings/people-data');

  const personalGroup = page.getByRole('button', { name: 'Personal', exact: true });
  const cityOfResidenceToggle = page.getByRole('switch', { name: 'City of residence' });

  await personalGroup.click();
  const wasEnabled = (await cityOfResidenceToggle.getAttribute('aria-checked')) === 'true';

  const fieldSaved = page.waitForResponse(
    (response) =>
      response.request().method() === 'PATCH' && response.url().includes('/people-data/fields/'),
  );
  await cityOfResidenceToggle.click();
  await fieldSaved;

  await page.reload();
  await personalGroup.click();

  await expect(cityOfResidenceToggle).toHaveAttribute(
    'aria-checked',
    wasEnabled ? 'false' : 'true',
  );
});

test('a role permission change survives Save and reload', async ({ page }) => {
  await page.goto('/settings/roles');
  await page.getByRole('link', { name: 'All people' }).click();

  const publishAnnouncements = page.getByRole('checkbox', { name: /publish announcements/i });
  const wasChecked = await publishAnnouncements.isChecked();
  await publishAnnouncements.setChecked(!wasChecked);

  const permissionsSaved = page.waitForResponse(
    (response) => response.request().method() === 'PUT' && response.url().includes('/permissions'),
  );
  await page.getByRole('button', { name: 'Save' }).click();
  await permissionsSaved;

  await page.reload();

  await expect(publishAnnouncements).toBeChecked({ checked: !wasChecked });
});

test('Cancel discards an unsaved role permission change', async ({ page }) => {
  await page.goto('/settings/roles');
  await page.getByRole('link', { name: 'All people' }).click();

  const manageCompanyLinks = page.getByRole('checkbox', { name: /manage company links/i });
  const wasChecked = await manageCompanyLinks.isChecked();
  await manageCompanyLinks.setChecked(!wasChecked);

  await page.getByRole('button', { name: 'Cancel' }).click();

  await expect(manageCompanyLinks).toBeChecked({ checked: wasChecked });
});
