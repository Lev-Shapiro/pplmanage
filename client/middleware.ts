// Must live at the client root, not client/src/ — Next.js requires
// middleware.ts beside the top-level route directory, and app/ lives at
// client/app (not client/src/app).
import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
