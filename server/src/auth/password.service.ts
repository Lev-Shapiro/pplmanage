import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';

const DUMMY_HASH_PLAINTEXT = 'globalcloud-dummy-verification-target';

@Injectable()
export class PasswordService {
  private dummyHash: string | null = null;

  hash(plaintext: string): Promise<string> {
    return hash(plaintext);
  }

  async verify(passwordHash: string, plaintext: string): Promise<boolean> {
    try {
      return await verify(passwordHash, plaintext);
    } catch {
      return false;
    }
  }

  async verifyDummy(plaintext: string): Promise<void> {
    this.dummyHash ??= await hash(DUMMY_HASH_PLAINTEXT);
    await this.verify(this.dummyHash, plaintext);
  }
}
