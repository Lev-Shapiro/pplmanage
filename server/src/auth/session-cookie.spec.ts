import { sessionCookieOptions } from './session-cookie';

describe('sessionCookieOptions', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('is not secure when NODE_ENV is unset', () => {
    delete process.env.NODE_ENV;
    delete process.env.SESSION_COOKIE_SECURE;

    expect(sessionCookieOptions().secure).toBe(false);
  });

  it('is secure when NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.SESSION_COOKIE_SECURE;

    expect(sessionCookieOptions().secure).toBe(true);
  });

  it('is not secure when NODE_ENV is development', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.SESSION_COOKIE_SECURE;

    expect(sessionCookieOptions().secure).toBe(false);
  });

  it('SESSION_COOKIE_SECURE=false overrides NODE_ENV=production', () => {
    process.env.NODE_ENV = 'production';
    process.env.SESSION_COOKIE_SECURE = 'false';

    expect(sessionCookieOptions().secure).toBe(false);
  });

  it('SESSION_COOKIE_SECURE=true overrides an unset NODE_ENV', () => {
    delete process.env.NODE_ENV;
    process.env.SESSION_COOKIE_SECURE = 'true';

    expect(sessionCookieOptions().secure).toBe(true);
  });
});
