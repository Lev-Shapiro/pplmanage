import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('shows a time-of-day greeting for the current user', async ({ page }) => {
  await expect(page.getByText(/Good (morning|afternoon|evening), Lev/)).toBeVisible();
});

test('sidebar lists all primary nav items on desktop', async ({ page }) => {
  const sidebar = page.getByTestId('sidebar-nav-desktop');
  await expect(sidebar).toBeVisible();

  for (const name of [
    'Home',
    'Inbox',
    'People',
    'Calendar',
    'Requests',
    'Tasks',
    'Documents',
    'Assets',
    'Knowledge base',
  ]) {
    await expect(sidebar.getByRole('link', { name, exact: true })).toBeVisible();
  }
});

test('who\'s out today card lists Alina Uzhva', async ({ page }) => {
  const whosOutCard = page.getByTestId('whos-out-card');
  await expect(whosOutCard).toBeVisible();
  await expect(whosOutCard.getByText('Alina Uzhva')).toBeVisible();
});

test('feed shows the Learning budget reminder post by Anna Kovaleshchenko', async ({ page }) => {
  const post = page.getByTestId('post-card').filter({ hasText: 'Learning budget reminder' });
  await expect(post).toBeVisible();
  await expect(post.getByText('Anna Kovaleshchenko')).toBeVisible();
});

test('leave balance carousel shows paid leave then advances to unpaid leave', async ({ page }) => {
  const carousel = page.getByTestId('leave-balance-carousel');
  await expect(carousel).toBeVisible();
  await expect(carousel.getByText('Paid leave')).toBeVisible();
  await expect(carousel.getByText('7.84')).toBeVisible();

  await carousel.getByRole('button', { name: 'Next slide' }).click();

  await expect(carousel.getByText('Unpaid leave')).toBeVisible();
  await expect(carousel.getByText('2 of 4')).toBeVisible();
});

test('company links card shows the company website link', async ({ page }) => {
  const companyLinksCard = page.getByTestId('company-links-card');
  await expect(companyLinksCard).toBeVisible();
  await expect(companyLinksCard.getByText('Website Global Cloud')).toBeVisible();
});

test('requesting time off from Quick actions succeeds', async ({ page }) => {
  const quickActionsCard = page.getByTestId('quick-actions-card');
  await quickActionsCard.getByRole('button', { name: 'Request time off' }).click();

  const dialog = page.getByRole('dialog', { name: 'Request time off' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Leave type').selectOption({ label: 'Paid leave' });

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);

  await dialog.getByLabel('Start date').fill(toIsoDate(today));
  await dialog.getByLabel('End date').fill(toIsoDate(tomorrow));

  await dialog.getByRole('button', { name: 'Submit request' }).click();

  await expect(page.getByTestId('request-time-off-success')).toBeVisible();
});

test('reacting to a post adds and removes a reaction pill', async ({ page }) => {
  const post = page.getByTestId('post-card').filter({ hasText: 'Welcome to the new Home page' });
  await expect(post).toBeVisible();

  await post.getByRole('button', { name: 'Add reaction' }).click();
  await page.getByRole('button', { name: '👍', exact: true }).click();

  const reactionPill = post.getByRole('button', { name: /👍\s*1/ });
  await expect(reactionPill).toBeVisible();

  await reactionPill.click();
  await expect(reactionPill).not.toBeVisible();
});
