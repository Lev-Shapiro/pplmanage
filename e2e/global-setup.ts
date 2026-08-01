import { mkdir } from 'fs/promises';
import path from 'path';
import { request } from '@playwright/test';

const ADMIN_EMAIL = 'lev.shapiro@globalcloudteam.example';
const MEMBER_EMAIL = 'dmytro.baitalyuk@globalcloudteam.example';
const SIGN_IN_PATH = '/auth/sign-in';
const DEFAULT_API_URL = 'http://localhost:4242';
const CLIENT_SLOT_PORT_BASE = 3100;
const API_SLOT_PORT_BASE = 4300;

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

async function saveSignedInState(
  apiBaseUrl: string,
  email: string,
  password: string,
  storageStatePath: string,
): Promise<void> {
  const context = await request.newContext({ baseURL: apiBaseUrl });

  try {
    const response = await context.post(SIGN_IN_PATH, {
      data: { email, password },
    });

    if (!response.ok()) {
      const body = await response.text();
      throw new Error(
        `Failed to sign in ${email} at ${apiBaseUrl}${SIGN_IN_PATH}: ${response.status()} ${body}`,
      );
    }

    await context.storageState({ path: storageStatePath });
  } finally {
    await context.dispose();
  }
}

export default async function globalSetup(): Promise<void> {
  const apiBaseUrl = resolveApiBaseUrl();
  const password = process.env.SEED_USER_PASSWORD ?? 'devpassword';
  const authDir = path.join(__dirname, '.auth');

  await mkdir(authDir, { recursive: true });

  await saveSignedInState(
    apiBaseUrl,
    ADMIN_EMAIL,
    password,
    path.join(authDir, 'admin.json'),
  );
  await saveSignedInState(
    apiBaseUrl,
    MEMBER_EMAIL,
    password,
    path.join(authDir, 'member.json'),
  );
}
