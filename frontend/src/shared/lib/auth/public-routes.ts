/**
 * Routes anyone may open. Every other route is premium: the web server only renders it for a session the backend
 * confirms (see proxy.ts), and PremiumGuard mirrors the same list on the client.
 */
const PUBLIC_PATHS = ['/', '/login', '/register', '/about', '/contact', '/dmca', '/privacy', '/terms'];
const PUBLIC_PREFIXES = ['/admin', '/dev'];

export function isPublicRoute(pathname: string): boolean {
    return PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
