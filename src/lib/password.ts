import argon2 from 'argon2';
import bcrypt from 'bcryptjs';

export interface PasswordVerifyResult {
  valid: boolean;
  needsRehash: boolean;
}

/**
 * Verifies a plaintext password against a stored Argon2, bcrypt, or legacy plaintext hash.
 * Flags bcrypt and plaintext entries so callers can transparently upgrade them to Argon2.
 */
export async function verifyPassword(
  plainPassword: string,
  storedPassword: string
): Promise<PasswordVerifyResult> {
  if (!plainPassword || !storedPassword) {
    return { valid: false, needsRehash: false };
  }

  if (storedPassword.startsWith('$argon2')) {
    try {
      const valid = await argon2.verify(storedPassword, plainPassword);
      return { valid, needsRehash: false };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  if (
    storedPassword.startsWith('$2a$') ||
    storedPassword.startsWith('$2b$') ||
    storedPassword.startsWith('$2y$')
  ) {
    try {
      const valid = await bcrypt.compare(plainPassword, storedPassword);
      return { valid, needsRehash: valid };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  // Legacy plaintext fallback
  const valid = plainPassword === storedPassword;
  return { valid, needsRehash: valid };
}

/**
 * Hashes a plaintext password using Argon2id.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword);
}
