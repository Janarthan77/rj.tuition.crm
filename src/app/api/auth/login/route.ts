import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { verifyPassword, hashPassword } from '@/lib/password';
import { getDefaultDashboardForRole } from '@/lib/auth-routes';

const JWT_SECRET =
  process.env.JWT_SECRET ??
  (process.env.NODE_ENV !== 'production' ? 'fallback-secret-key-for-dev' : '');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Your account is currently inactive. Please contact your administrator.' },
        { status: 403 }
      );
    }

    const { valid, needsRehash } = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (needsRehash) {
      try {
        const newHash = await hashPassword(password);
        await prisma.user.update({
          where: { id: user.id },
          data: { password: newHash },
        });
      } catch (err) {
        console.warn('Failed to rehash password on JWT login:', err);
      }
    }

    const normalizedRole = user.role.toLowerCase();

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: normalizedRole,
        name: user.name,
        ownerId: user.ownerId ?? null,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return NextResponse.json({
      message: 'Login successful',
      token,
      redirectTo: getDefaultDashboardForRole(normalizedRole),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: normalizedRole,
        ownerId: user.ownerId ?? null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
