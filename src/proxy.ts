import NextAuth from 'next-auth';
import type { NextRequest } from 'next/server';
import { authConfig } from './auth.config';
import { getDefaultDashboardForRole, isRouteAllowedForRole } from './lib/auth-routes';

const { auth } = NextAuth(authConfig);

const AUTH_ROUTES = ['/login', '/forgot-password'];

const handler = auth((req) => {
  const isLoggedIn = !!req.auth?.user;
  const userRole = req.auth?.user?.role;
  const { pathname, search } = req.nextUrl;

  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isAuthRoute) {
    if (isLoggedIn) {
      const target = getDefaultDashboardForRole(userRole);
      return Response.redirect(new URL(target, req.nextUrl));
    }
    return;
  }

  if (!isLoggedIn) {
    const loginUrl = new URL('/login', req.nextUrl);
    const intendedPath = `${pathname}${search}`;
    if (intendedPath && intendedPath !== '/') {
      loginUrl.searchParams.set('callbackUrl', intendedPath);
    }
    return Response.redirect(loginUrl);
  }

  if (!isRouteAllowedForRole(pathname, userRole)) {
    const target = getDefaultDashboardForRole(userRole);
    if (pathname !== target) {
      return Response.redirect(new URL(target, req.nextUrl));
    }
  }
});

export function proxy(req: NextRequest) {
  return (handler as (req: NextRequest) => Response | Promise<Response>)(req);
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
