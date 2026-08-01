import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const PASSWORD = process.env.SEED_USER_PASSWORD ?? 'devpassword';
const DEMO_EMAIL = 'lev.shapiro@globalcloudteam.example';

test('a protected route redirects to sign-in and returns after signing in', async ({ page }) => {
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=%2Ftasks/);

  await page.getByLabel('Email').fill(DEMO_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/tasks$/);
});

test('wrong credentials show the generic error and stay on the page', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill(DEMO_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});

test('an unknown email produces the same message as a wrong password', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill('nobody@globalcloudteam.example');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
});

test('sign out ends the session and the back button cannot restore it', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill(DEMO_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('button', { name: /Lev/ }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in/);

  await page.goBack();
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});
