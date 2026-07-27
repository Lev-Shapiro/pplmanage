import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/people/teams');
});

function teamCards(page: import('@playwright/test').Page) {
  return page.locator(
    'xpath=//div[contains(., "Team lead")][contains(., "members")][not(.//div[contains(., "Team lead")][contains(., "members")])]',
  );
}

test('shows the Teams heading and renders 33 team cards', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Teams' })).toBeVisible();
  await expect(teamCards(page)).toHaveCount(33);
});

test('first card is "[Ext] Biobanking" with its lead and member count', async ({ page }) => {
  const firstCard = teamCards(page).first();

  await expect(firstCard).toContainText('[Ext] Biobanking');
  await expect(firstCard).toContainText('Team lead');
  await expect(firstCard).toContainText('Kostiantyn Abramenkov');
  await expect(firstCard).toContainText('Head of Business Unit');
  await expect(firstCard).toContainText('2 members');
});

test('a lead-less team card shows an Assign team lead control instead of a lead name', async ({ page }) => {
  const websitesCard = teamCards(page).filter({ hasText: '[Ext] [INFUSE] Websites' });

  await expect(websitesCard).toHaveCount(1);
  await expect(websitesCard.getByRole('button', { name: 'Assign team lead' })).toBeVisible();
  await expect(websitesCard).not.toContainText('Kostiantyn Abramenkov');
});

test('"[Ext] Y TREE" card shows 22 members with a 6-avatar stack and a +16 overflow pill', async ({ page }) => {
  const yTreeCard = teamCards(page).filter({ hasText: '[Ext] Y TREE' });

  await expect(yTreeCard).toContainText('22 members');

  const avatarStack = yTreeCard.locator('div').filter({ hasText: '+16' }).last();
  await expect(avatarStack.getByRole('img')).toHaveCount(6);
  await expect(avatarStack.getByText('+16', { exact: true })).toBeVisible();
});
