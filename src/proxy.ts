import NextAuth from "next-auth"
import type { NextRequest } from "next/server"
import { authConfig } from "./auth.config"

const { auth } = NextAuth(authConfig)

const handler = auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  const isAuthRoute = pathname === '/login' || pathname === '/forgot-password';

  if (isAuthRoute) {
    if (isLoggedIn) {
      // If user is already logged in, redirect them to dashboard
      // Currently the dashboard is at /
      return Response.redirect(new URL('/', req.nextUrl));
    }
    return;
  }

  if (!isLoggedIn) {
    return Response.redirect(new URL('/login', req.nextUrl));
  }
});

export function proxy(req: NextRequest) {
  return (handler as (req: NextRequest) => Response | Promise<Response>)(req);
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
