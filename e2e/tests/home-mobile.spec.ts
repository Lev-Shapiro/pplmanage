import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 393, height: 852 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('hamburger opens the drawer with nav items while the desktop sidebar stays hidden', async ({
  page,
}) => {
  const hamburger = page.getByRole('button', { name: 'Menu' });
  await expect(hamburger).toBeVisible();
  await expect(page.getByTestId('sidebar-nav-desktop')).toBeHidden();

  await hamburger.click();

  const drawer = page.getByTestId('mobile-nav-drawer');
  await expect(drawer).toBeVisible();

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
    await expect(drawer.getByRole('link', { name, exact: true })).toBeVisible();
  }
});

test('Quick actions appears above the first feed post in document order', async ({ page }) => {
  await expect(page.getByTestId('quick-actions-card')).toBeVisible();
  await expect(page.getByTestId('post-card').first()).toBeVisible();

  const quickActionsPrecedesFirstPost = await page.evaluate(() => {
    const quickActions = document.querySelector('[data-testid="quick-actions-card"]');
    const firstPost = document.querySelector('[data-testid="post-card"]');
    if (!quickActions || !firstPost) return false;
    const position = quickActions.compareDocumentPosition(firstPost);
    return Boolean(position & Node.DOCUMENT_POSITION_FOLLOWING);
  });

  expect(quickActionsPrecedesFirstPost).toBe(true);
});
