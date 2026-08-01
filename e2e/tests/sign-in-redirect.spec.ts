import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const PASSWORD = process.env.SEED_USER_PASSWORD ?? 'devpassword';
const DEMO_EMAIL = 'lev.shapiro@globalcloudteam.example';

test('a successful sign-in navigates away from /auth/sign-in', async ({ page, context }) => {
  await page.goto('/auth/sign-in');
  // WebKit hydrates the sign-in form slightly slower than Chromium; filling
  // before hydration attaches the controlled-input handlers gets silently
  // wiped once React takes over. Waiting for the network to settle avoids
  // that race without masking the actual bug under test.
  await page.waitForLoadState('networkidle');

  await page.getByLabel('Email').fill(DEMO_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);

  const signInResponse = page.waitForResponse(
    (response) => response.url().includes('/auth/sign-in') && response.request().method() === 'POST',
  );

  await page.getByRole('button', { name: 'Sign in' }).click();

  const response = await signInResponse;
  expect(response.status()).toBe(200);

  // Prove the session cookie set by the sign-in response was actually
  // stored by the browser. A Secure cookie issued over plain HTTP is
  // silently dropped by Safari/WebKit, even though the response is 200.
  const cookies = await context.cookies();
  const sessionCookie = cookies.find((cookie) => cookie.name === 'gc_session');
  expect(sessionCookie, 'gc_session cookie should be stored after sign-in').toBeDefined();

  await expect(page).toHaveURL(/\/$/, { timeout: 5000 });

  // The middleware re-checks auth on every navigation. If the session cookie
  // set by the sign-in response was not actually stored/sent by the browser
  // (e.g. a Secure cookie over plain HTTP), a follow-up navigation to a
  // protected route bounces the user right back to sign-in with `next=`,
  // even though the sign-in call above returned 200. Reloading proves the
  // session actually persisted rather than us catching the URL mid-flight.
  await page.reload();
  await expect(page).not.toHaveURL(/\/auth\/sign-in/, { timeout: 5000 });
  await expect(page).toHaveURL(/\/$/, { timeout: 5000 });
});
