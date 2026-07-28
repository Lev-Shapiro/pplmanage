import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/tasks');
});

test('header shows the Tasks title and a New task button', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New task' })).toBeVisible();
});

test('shows three tabs with a numeric count badge on To do', async ({ page }) => {
  const todoTab = page.getByTestId('task-tab-todo');
  await expect(todoTab).toBeVisible();
  await expect(todoTab).toContainText('To do');
  await expect(page.getByTestId('task-todo-count')).toHaveText('3');

  await expect(page.getByTestId('task-tab-created')).toContainText('Created');
  await expect(page.getByTestId('task-tab-completed')).toContainText('Completed');
});

test('switching tabs updates the filter query and survives a reload', async ({ page }) => {
  await page.getByTestId('task-tab-created').click();
  await expect(page).toHaveURL(/filter=created/);
  await expect(
    page.getByTestId('task-row').filter({ hasText: 'Prepare handover notes' }),
  ).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL(/filter=created/);
  await expect(
    page.getByTestId('task-row').filter({ hasText: 'Prepare handover notes' }),
  ).toBeVisible();
});

test('a To do row shows title, description, comment count, due-date badge and a Complete task button', async ({
  page,
}) => {
  const row = page.getByTestId('task-row').filter({ hasText: 'Submit Q3 budget review' });
  await expect(row).toBeVisible();

  await expect(row.getByText('Submit Q3 budget review')).toBeVisible();
  await expect(
    row.getByText('Walk finance through the Q3 numbers before the deadline.'),
  ).toBeVisible();
  await expect(row.getByTestId('task-row-comment-count')).toHaveText('2');
  await expect(row.getByTestId('task-row-due-badge')).toHaveText('31 Jul');
  await expect(row.getByRole('button', { name: 'Complete task' })).toBeVisible();
});

test('a Completed row shows a Reopen task button and no due-date badge', async ({ page }) => {
  await page.getByTestId('task-tab-completed').click();

  const row = page.getByTestId('task-row').filter({ hasText: 'Renew NDA with Acme Corp' });
  await expect(row).toBeVisible();
  await expect(row.getByRole('button', { name: 'Reopen task' })).toBeVisible();
  await expect(row.getByTestId('task-row-due-badge')).toHaveCount(0);
});

test('completing a task moves it out of To do and into Completed, decrementing the count badge', async ({
  page,
}) => {
  await expect(page.getByTestId('task-todo-count')).toHaveText('3');

  const row = page.getByTestId('task-row').filter({ hasText: 'Update onboarding checklist' });
  await row.getByRole('button', { name: 'Complete task' }).click();

  await expect(row).toHaveCount(0);
  await expect(page.getByTestId('task-todo-count')).toHaveText('2');

  await page.getByTestId('task-tab-completed').click();
  await expect(
    page.getByTestId('task-row').filter({ hasText: 'Update onboarding checklist' }),
  ).toBeVisible();
});

test('search filters the visible rows to matching title or description', async ({ page }) => {
  await page.getByTestId('task-search-input').fill('Q3');

  await expect(
    page.getByTestId('task-row').filter({ hasText: 'Submit Q3 budget review' }),
  ).toBeVisible();
  await expect(
    page.getByTestId('task-row').filter({ hasText: 'Update onboarding checklist' }),
  ).toHaveCount(0);
});

test('a search with no matches shows the No results found blank slate', async ({ page }) => {
  await page.getByTestId('task-search-input').fill('zzz-nonexistent-task-zzz');

  await expect(page.getByText('No results found')).toBeVisible();
  await expect(page.getByTestId('task-row')).toHaveCount(0);
});

test('New task opens a dialog with the create form fields and a Save button', async ({ page }) => {
  await page.getByRole('button', { name: 'New task' }).click();

  const dialog = page.getByRole('dialog', { name: 'New task' });
  await expect(dialog).toBeVisible();

  await expect(dialog.getByLabel('Title')).toBeVisible();
  await expect(dialog.getByLabel('Starts on')).toBeVisible();
  await expect(dialog.getByLabel('Due date')).toBeVisible();
  await expect(dialog.getByLabel('Description')).toBeVisible();
  await expect(dialog.getByLabel('Recipient')).toBeVisible();
  await expect(dialog.getByLabel('Person')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeVisible();
});
