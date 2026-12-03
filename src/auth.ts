import NextAuth, { CredentialsSignin } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { verifyPassword, hashPassword } from '@/lib/password';
import { authConfig } from './auth.config';

class InvalidCredentialsError extends CredentialsSignin {
  code = 'invalid_credentials';
}

class InactiveAccountError extends CredentialsSignin {
  code = 'account_inactive';
}

class CaptchaVerificationError extends CredentialsSignin {
  code = 'captcha_failed';
}

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  turnstileToken: z.string().optional(),
});

async function verifyTurnstileToken(token?: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) return true;
  if (!token) return false;

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: secretKey,
        response: token,
      }),
    });
    const data = await res.json();
    return Boolean(data?.success);
  } catch (error) {
    logger.error({ error }, 'Turnstile verification request failed');
    return false;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        turnstileToken: { label: 'Captcha Token', type: 'text' },
      },
      async authorize(credentials) {
        const parsedCredentials = loginSchema.safeParse(credentials);
        if (!parsedCredentials.success) {
          throw new InvalidCredentialsError();
        }

        const { email, password, turnstileToken } = parsedCredentials.data;
        const normalizedEmail = email.toLowerCase();

        const captchaOk = await verifyTurnstileToken(turnstileToken);
        if (!captchaOk) {
          logger.warn({ email: normalizedEmail }, 'Login failed: Captcha verification failed');
          throw new CaptchaVerificationError();
        }

        logger.info({ email: normalizedEmail }, 'Attempting login');

        const user = await prisma.user.findFirst({
          where: {
            email: {
              equals: normalizedEmail,
              mode: 'insensitive',
            },
          },
        });

        if (!user) {
          logger.warn({ email: normalizedEmail }, 'Login failed: User not found');
          throw new InvalidCredentialsError();
        }

        if (!user.isActive) {
          logger.warn({ email: normalizedEmail, userId: user.id }, 'Login failed: Account inactive');
          throw new InactiveAccountError();
        }

        const { valid, needsRehash } = await verifyPassword(password, user.password);
        if (!valid) {
          logger.warn({ email: normalizedEmail, userId: user.id }, 'Login failed: Invalid password');
          throw new InvalidCredentialsError();
        }

        if (needsRehash) {
          try {
            const newHash = await hashPassword(password);
            await prisma.user.update({
              where: { id: user.id },
              data: { password: newHash },
            });
          } catch (rehashErr) {
            logger.warn({ userId: user.id, error: rehashErr }, 'Failed to upgrade password hash');
          }
        }

        const normalizedRole = user.role.toLowerCase();
        logger.info({ userId: user.id, email: user.email, role: normalizedRole }, 'Login successful');

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: normalizedRole,
          ownerId: user.ownerId ?? null,
        };
      },
    }),
  ],
});
