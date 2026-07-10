import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { decode } from '@auth/core/jwt';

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
 * Role-based access guard. Returns decoded token or throws a 403 NextResponse.
 * Usage: const decoded = await requireRoles(request, ['owner', 'teacher']);
 */
export async function requireRoles(
  request: NextRequest | Request,
  allowedRoles: string[]
): Promise<jwt.JwtPayload> {
  const decoded = await verifyAuth(request);
  const role = (decoded.role as string) || '';
  if (!allowedRoles.includes(role)) {
    throw NextResponse.json(
      { error: `Forbidden: role '${role}' is not allowed to perform this action.` },
      { status: 403 }
    );
  }
  return decoded;
}

/**
 * Get the ownerId for any role — owners ARE the owner, others reference their ownerId.
 */
export function resolveOwnerId(decoded: jwt.JwtPayload): string | null {
  if (decoded.role === 'owner') return decoded.id as string;
  return (decoded.ownerId as string) || null;
}
