import { getSessionCookie } from 'better-auth/cookies';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/forgot-password', '/reset-password', '/sign-in', '/sign-up'] as const;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (process.env.NODE_ENV !== 'production' && process.env.DEMO_MODE === 'true') {
    return NextResponse.next();
  }
  const isAuthApi = pathname.startsWith('/api/auth/');
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const hasSession = Boolean(getSessionCookie(request));

  if (isAuthApi) return NextResponse.next();

  if (isPublic) {
    return hasSession
      ? NextResponse.redirect(new URL('/overview', request.url))
      : NextResponse.next();
  }

  if (!hasSession) {
    const signIn = new URL('/sign-in', request.url);
    signIn.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|webmanifest|xml|txt)).*)',
  ],
};
