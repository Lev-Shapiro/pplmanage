import path from 'path';
import { expect, test } from '@playwright/test';

const CLIENT_SLOT_PORT_BASE = 3100;
const API_SLOT_PORT_BASE = 4300;
const DEFAULT_API_URL = 'http://localhost:4242';

function resolveApiBaseUrl(): string {
  if (process.env.E2E_API_URL) {
    return process.env.E2E_API_URL;
  }

  const clientUrl = new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3000');
  const clientPort = Number(clientUrl.port);

  if (Number.isFinite(clientPort) && clientPort >= CLIENT_SLOT_PORT_BASE) {
    const apiPort = API_SLOT_PORT_BASE + (clientPort - CLIENT_SLOT_PORT_BASE);
    return `${clientUrl.protocol}//${clientUrl.hostname}:${apiPort}`;
  }

  return DEFAULT_API_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

test.describe('as an administrator', () => {
  test('sees the Settings entry and can open every settings route', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();

    for (const path of ['/settings', '/settings/people-data', '/settings/roles']) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });
});

test.describe('as a non-administrator', () => {
  test.use({ storageState: path.join(__dirname, '..', '.auth', 'member.json') });

  test('sees no Settings entry', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(0);
  });

  test('is redirected away from a typed settings URL', async ({ page }) => {
    await page.goto('/settings/roles');
    await expect(page).toHaveURL(/\/$/);
  });

  test('is refused by the settings API directly', async ({ request }) => {
    expect((await request.get(`${API_BASE_URL}/roles`)).status()).toBe(403);
    expect((await request.get(`${API_BASE_URL}/people-data/tabs/PERSONAL`)).status()).toBe(403);
  });
});
