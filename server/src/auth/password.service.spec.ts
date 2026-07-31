import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(() => {
    service = new PasswordService();
  });

  it('verifies a hash against the original plaintext but not a different one', async () => {
    const plaintext = 'correct-horse-battery-staple';
    const hash = await service.hash(plaintext);

    await expect(service.verify(hash, plaintext)).resolves.toBe(true);
    await expect(service.verify(hash, 'wrong-password')).resolves.toBe(false);
  });

  it('produces an argon2id PHC string that never contains the plaintext', async () => {
    const plaintext = 'correct-horse-battery-staple';
    const hash = await service.hash(plaintext);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash.includes(plaintext)).toBe(false);
  });

  it('returns false without throwing for a malformed stored hash', async () => {
    await expect(service.verify('not-a-real-hash', 'anything')).resolves.toBe(
      false,
    );
  });

  it('resolves verifyDummy without throwing', async () => {
    await expect(service.verifyDummy('anything')).resolves.toBeUndefined();
  });
});
