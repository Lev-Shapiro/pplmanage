// Must live at the client root, not client/src/ — Next.js requires
// proxy.ts beside the top-level route directory, and app/ lives at
// client/app (not client/src/app).
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';
import { SESSION_COOKIE_NAME } from '@/shared/session-cookie';

const handleI18nRouting = createMiddleware(routing);

function stripLocalePrefix(pathname: string) {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) {
      return '/';
    }
    if (pathname.startsWith(`/${locale}/`)) {
      return pathname.slice(locale.length + 1);
    }
  }
  return pathname;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const normalizedPathname = stripLocalePrefix(pathname);
  const isPublicRoute =
    normalizedPathname.startsWith('/auth') || normalizedPathname.startsWith('/legal');
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);

  if (!hasSession && !isPublicRoute) {
    const signInUrl = new URL('/auth/sign-in', request.url);
    signInUrl.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(signInUrl);
  }

  if (hasSession && normalizedPathname.startsWith('/auth/sign-in')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  const response = handleI18nRouting(request);
  if (!isPublicRoute) {
    response.headers.set('Cache-Control', 'no-store');
  }
  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
