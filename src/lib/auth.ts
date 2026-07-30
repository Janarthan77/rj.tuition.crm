import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { decode } from '@auth/core/jwt';
import prisma from '@/lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-for-dev';
const AUTH_SECRET = process.env.AUTH_SECRET || 'fallback-secret-key-for-dev';

export async function verifyAuth(request: NextRequest | Request) {
  let token = '';

  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ') && authHeader !== 'Bearer undefined') {
    token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded as jwt.JwtPayload;
    } catch (error) {
      throw new Error('Invalid JWT token');
    }
  }

  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const cookies = Object.fromEntries(cookieHeader.split('; ').map(c => c.split('=')));
    token = cookies['authjs.session-token'] || cookies['__Secure-authjs.session-token'] || '';
    
    if (token) {
      try {
        const decoded = await decode({
          token,
          secret: AUTH_SECRET,
          salt: cookies['__Secure-authjs.session-token'] ? "__Secure-authjs.session-token" : "authjs.session-token"
        });
        if (decoded) {
          return decoded;
        }
      } catch (error) {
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
    select: { plan: true, isActive: true }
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
        featureName
      }
    }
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
 * Get the ownerId for any role — owners ARE the owner, others reference their ownerId.
 */
export function resolveOwnerId(decoded: jwt.JwtPayload): string | null {
  if (decoded.role === 'admin') return decoded.id as string;
  return (decoded.ownerId as string) || null;
}
