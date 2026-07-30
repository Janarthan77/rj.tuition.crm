import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import argon2 from 'argon2';
import bcrypt from 'bcryptjs';
import { logger } from '@/lib/logger';
import { authConfig } from './auth.config';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials, req) {
        const parsedCredentials = loginSchema.safeParse(credentials);
        if (!parsedCredentials.success) {
          return null;
        }

        const { email, password } = parsedCredentials.data;
        logger.info({ email }, "Attempting login");
        
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          logger.warn({ email }, "Login failed: User not found");
          return null;
        }

        if (user.role.toLowerCase() === 'superadmin') {
          logger.warn({ email, userId: user.id }, "Login failed: Superadmin accounts cannot log in to Tuition CRM");
          return null;
        }

        if (!user.isActive) {
          logger.warn({ email, userId: user.id }, "Login failed: Account inactive");
          return null;
        }

        let isValid = false;

        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
          isValid = await bcrypt.compare(password, user.password);
          if (isValid) {
            const newHash = await argon2.hash(password);
            await prisma.user.update({ where: { id: user.id }, data: { password: newHash } });
          }
        } else if (user.password.startsWith('$argon2')) {
          isValid = await argon2.verify(user.password, password);
        } else {
          // Plaintext
          isValid = password === user.password;
          if (isValid) {
            const newHash = await argon2.hash(password);
            await prisma.user.update({ where: { id: user.id }, data: { password: newHash } });
          }
        }

        if (isValid) {
          logger.info({ userId: user.id, email: user.email }, "Login successful");
          return { id: user.id, email: user.email, name: user.name, role: user.role, ownerId: user.ownerId };
        }

        logger.warn({ email }, "Login failed: Invalid password");
        return null;
      }
    })
  ],
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET || 'a-very-secret-fallback-key-for-dev',
});
