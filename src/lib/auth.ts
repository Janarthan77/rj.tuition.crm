import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { decode } from '@auth/core/jwt';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';

const JWT_SECRET =
  process.env.JWT_SECRET ??
  (process.env.NODE_ENV !== 'production' ? 'fallback-secret-key-for-dev' : '');
const AUTH_SECRET =
  process.env.AUTH_SECRET ??
  process.env.NEXTAUTH_SECRET ??
  (process.env.NODE_ENV !== 'production' ? 'dev-auth-secret-fallback' : '');

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

function extractSessionCookie(
  cookies: Record<string, string>,
  baseName: string
): string {
  if (cookies[baseName]) return cookies[baseName];

  // Reassemble chunked NextAuth v5 cookies (e.g. authjs.session-token.0, .1, ...)
  const chunks: string[] = [];
  for (let i = 0; ; i++) {
    const chunk = cookies[`${baseName}.${i}`];
    if (chunk === undefined) break;
    chunks.push(chunk);
  }
  return chunks.join('');
}

export interface AuthTokenPayload extends jwt.JwtPayload {
  id: string;
  email?: string | null;
  name?: string | null;
  role: string;
  ownerId?: string | null;
}

export async function verifyAuth(request: NextRequest | Request): Promise<AuthTokenPayload> {
  // 1. Check Bearer JWT header (for API / mobile / script clients)
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ') && authHeader !== 'Bearer undefined') {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return decoded as AuthTokenPayload;
      } catch {
        throw new Error('Invalid JWT token');
      }
    }
  }

  // 2. Use NextAuth's native session resolution (handles request cookies & secrets automatically)
  try {
    const session = await auth();
    if (session?.user?.id) {
      return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
        ownerId: session.user.ownerId ?? null,
      };
    }
  } catch {
    // Fall through to manual cookie decoding if auth() has no request async context
  }

  // 3. Fallback: decode NextAuth session cookie directly from the Request header
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const cookies = parseCookieHeader(cookieHeader);
    const secureName = '__Secure-authjs.session-token';
    const standardName = 'authjs.session-token';

    const secureToken = extractSessionCookie(cookies, secureName);
    const standardToken = extractSessionCookie(cookies, standardName);
    const token = secureToken || standardToken;
    const salt = secureToken ? secureName : standardName;

    if (token) {
      try {
        const decoded = await decode({
          token,
          secret: AUTH_SECRET,
          salt,
        });
        if (decoded) {
          return decoded as AuthTokenPayload;
        }
      } catch {
        throw new Error('Invalid NextAuth session token');
      }
    }
  }

  throw new Error('Unauthorized');
}

/**
 * Role-based access guard. Returns decoded token or throws a 403 response.
 * Usage: const decoded = await requireRoles(request, ['admin', 'teacher', 'superadmin']);
 */
export async function requireRoles(
  request: NextRequest | Request,
  allowedRoles: string[]
): Promise<jwt.JwtPayload> {
  const decoded = await verifyAuth(request);
  const role = (decoded.role as string) || '';
  if (role !== 'superadmin' && !allowedRoles.includes(role)) {
    throw NextResponse.json(
      { error: `Forbidden: role '${role}' is not allowed to perform this action.` },
      { status: 403 }
    );
  }
  return decoded;
}

/**
 * Plan-based access guard. Checks if the user has an allowed plan tier.
 * Superadmin bypasses plan checks.
 */
export async function requirePlan(
  request: NextRequest | Request,
  allowedPlans: string[]
): Promise<jwt.JwtPayload> {
  const decoded = await verifyAuth(request);
  const role = (decoded.role as string) || '';
  if (role === 'superadmin') return decoded;

  const userId = decoded.id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, isActive: true },
  });

  if (!user || !user.isActive) {
    throw NextResponse.json(
      { error: 'Account is inactive or not found.' },
      { status: 403 }
    );
  }

  const userPlan = user.plan || 'Free';
  if (!allowedPlans.includes(userPlan)) {
    throw NextResponse.json(
      { error: `Plan '${userPlan}' does not have access to this feature. Required plan: ${allowedPlans.join(', ')}.` },
      { status: 403 }
    );
  }

  return decoded;
}

/**
 * Feature-flag access guard. Checks if the user has the specified feature enabled.
 */
export async function requireFeature(
  request: NextRequest | Request,
  featureName: string
): Promise<jwt.JwtPayload> {
  const decoded = await verifyAuth(request);
  const role = (decoded.role as string) || '';
  if (role === 'superadmin') return decoded;

  const userId = decoded.id as string;
  const feature = await prisma.userFeature.findUnique({
    where: {
      userId_featureName: {
        userId,
        featureName,
      },
    },
  });

  if (!feature || !feature.isEnabled) {
    throw NextResponse.json(
      { error: `Feature '${featureName}' is not enabled for your account.` },
      { status: 403 }
    );
  }

  return decoded;
}

/**
 * Get the ownerId for any role — admins ARE the owner, others reference their ownerId.
 * Superadmin returns null (platform-wide scope).
 */
export function resolveOwnerId(decoded: jwt.JwtPayload): string | null {
  if (decoded.role === 'admin') return decoded.id as string;
  return (decoded.ownerId as string) || null;
}
