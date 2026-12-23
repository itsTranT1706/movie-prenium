import { NextRequest, NextResponse } from 'next/server';
import { isPublicRoute } from '@/shared/lib/auth/public-routes';
import { fetchServerSession, REFRESH_COOKIE } from '@/shared/lib/auth/server-session';

const isAdminRoute = (pathname: string) => pathname === '/admin' || pathname.startsWith('/admin/');

/**
 * Premium pages are not served to anyone the backend does not confirm as PRO/ADMIN, and the admin pages only to an
 * ADMIN. This is the real gate: the client guards only hide UI, and the old `is_activated` cookie could be typed into
 * DevTools by anyone.
 */
export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const admin = isAdminRoute(pathname);
    if (!admin && isPublicRoute(pathname)) return NextResponse.next();

    const session = await fetchServerSession(request.cookies.get(REFRESH_COOKIE)?.value);
    const allowed = admin ? session.role === 'ADMIN' : session.isActivated;
    if (allowed) return NextResponse.next();

    return NextResponse.redirect(new URL('/', request.url));
}

export const config = {
    // Pages only: skip Next internals, the API rewrite and the files of /public, which sit at the root or in the two
    // folders named here. Never skip by extension alone: "/movies/<slug>.tmdb.1.json" is a page.
    matcher: ['/((?!_next/|api/|pulse-phephim/|rate/|[^/]+\\.(?:ico|png|jpe?g|gif|svg|webp|avif|mp3|mp4|webm|woff2?|ttf|txt|xml|json|webmanifest|map)$).*)'],
};
