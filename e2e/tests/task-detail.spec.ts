import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test.use({ viewport: { width: 1440, height: 900 } });

async function openTaskDetail(page: Page, title: string, tab: 'todo' | 'completed' = 'todo') {
  await page.goto(tab === 'completed' ? '/tasks?filter=completed' : '/tasks');
  const row = page.getByTestId('task-row').filter({ hasText: title });
  await expect(row).toBeVisible();
  await row.getByRole('link', { name: title, exact: true }).click();
  await expect(page).toHaveURL(/\/tasks\/[^/?]+$/);
}

async function createTask(page: Page, title: string) {
  await page.goto('/tasks');
  await page.getByRole('button', { name: 'New task' }).click();

  const dialog = page.getByRole('dialog', { name: 'New task' });
  await dialog.getByLabel('Title').fill(title);

  await dialog.getByLabel('Person').fill('Lev Shapiro');
  await dialog.getByRole('button', { name: 'Lev Shapiro' }).click();

  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

test('clicking a task title on the list navigates to /tasks/:id and shows that title', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  await expect(page.getByTestId('task-detail-title')).toHaveText('Complete security training');
});

test('the description renders', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  await expect(page.getByTestId('task-detail-description')).toContainText(
    'Finish the annual security awareness course.',
  );
});

test('sidebar shows Type, Assignee, Starts on, and Due on for a task with a due date', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  const sidebar = page.getByTestId('task-detail-sidebar');
  await expect(sidebar).toContainText('Type');
  await expect(sidebar).toContainText('Assignee');
  await expect(sidebar).toContainText('Lev Shapiro');
  await expect(sidebar).toContainText('Starts on');
  await expect(sidebar).toContainText('22 Jul');
  await expect(sidebar).toContainText('Due on');
  await expect(sidebar).toContainText('7 Aug');
});

test('Associated to shows for a workflow-sourced task and not for a plain task', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  const workflowSidebar = page.getByTestId('task-detail-sidebar');
  await expect(workflowSidebar).toContainText('Associated to');
  await expect(workflowSidebar).toContainText('Alina Uzhva');

  await openTaskDetail(page, 'Submit Q3 budget review');

  await expect(page.getByTestId('task-detail-sidebar')).not.toContainText('Associated to');
});

test('an open task shows Complete task and neither Completed by nor Completed at', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  await expect(page.getByRole('button', { name: 'Complete task' })).toBeVisible();
  await expect(page.getByTestId('task-detail-sidebar')).not.toContainText('Completed by');
  await expect(page.getByTestId('task-detail-sidebar')).not.toContainText('Completed at');
});

test('a completed task shows Reopen task, Completed by and Completed at', async ({ page }) => {
  await openTaskDetail(page, 'Renew NDA with Acme Corp', 'completed');

  await expect(page.getByRole('button', { name: 'Reopen task' })).toBeVisible();
  const sidebar = page.getByTestId('task-detail-sidebar');
  await expect(sidebar).toContainText('Completed by');
  await expect(sidebar).toContainText('Lev Shapiro');
  await expect(sidebar).toContainText('Completed at');
});

test('the activity feed lists an entry with an actor and a relative timestamp', async ({ page }) => {
  await openTaskDetail(page, 'Renew NDA with Acme Corp', 'completed');

  const items = page.getByTestId('task-detail-activity-feed').getByTestId('task-detail-activity-item');
  await expect(items.first()).toContainText('Lev Shapiro');
  await expect(items.first()).toContainText('completed the task');
  await expect(items.first()).toContainText(/ago/i);
});

test('posting a comment adds it to the feed', async ({ page }) => {
  await openTaskDetail(page, 'Complete security training');

  const commentBody = `Looks good, approving ${Date.now()}.`;
  await page.getByTestId('task-detail-comment-input').fill(commentBody);
  await page.getByRole('button', { name: 'Comment' }).click();

  await expect(page.getByTestId('task-detail-activity-feed')).toContainText(commentBody);
});

test('unchecking Show all activity hides system entries, leaving comments only', async ({ page }) => {
  await openTaskDetail(page, 'Renew NDA with Acme Corp', 'completed');

  const checkbox = page.getByRole('checkbox', { name: 'Show all activity' });
  await expect(checkbox).toBeChecked();

  const feed = page.getByTestId('task-detail-activity-feed');
  await expect(feed).toContainText('completed the task');

  await checkbox.uncheck();

  await expect(feed).not.toContainText('completed the task');
  await expect(feed).toContainText('Countersigned copy is filed in the shared drive.');
});

test('completing from the detail page flips the action to Reopen task and reveals Completed at', async ({
  page,
}) => {
  const title = `Detail complete flow ${Date.now()}`;
  await createTask(page, title);
  await openTaskDetail(page, title);

  await page.getByRole('button', { name: 'Complete task' }).click();

  await expect(page.getByRole('button', { name: 'Reopen task' })).toBeVisible();
  await expect(page.getByTestId('task-detail-sidebar')).toContainText('Completed at');
});

test('the overflow menu offers Edit and Delete; editing a task changes it', async ({ page }) => {
  const originalTitle = `Detail edit flow ${Date.now()}`;
  const updatedTitle = `${originalTitle} updated`;
  await createTask(page, originalTitle);
  await openTaskDetail(page, originalTitle);

  await page.getByTestId('task-detail-overflow-button').click();
  await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit' }).click();
  const titleField = page.getByLabel('Title');
  await expect(titleField).toHaveValue(originalTitle);
  await titleField.fill(updatedTitle);
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByTestId('task-detail-title')).toHaveText(updatedTitle);
});

test('deleting a task from the overflow menu returns to the list without it', async ({ page }) => {
  const title = `Detail delete flow ${Date.now()}`;
  await createTask(page, title);
  await openTaskDetail(page, title);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTestId('task-detail-overflow-button').click();
  await page.getByRole('button', { name: 'Delete' }).click();

  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.getByTestId('task-row').filter({ hasText: title })).toHaveCount(0);
});

test('an unknown id renders a not-found state rather than crashing', async ({ page }) => {
  const response = await page.goto('/tasks/00000000-0000-0000-0000-000000000000');

  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('task-not-found')).toBeVisible();
});
