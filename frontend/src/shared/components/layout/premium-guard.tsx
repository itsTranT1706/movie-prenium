'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/features/auth/hooks';
import { SplashIntro } from '@/features/home/components/splash-intro';
import { isPublicRoute as isPublicPath } from '@/shared/lib/auth/public-routes';
import { Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';

const PremiumLayoutLoader = dynamic(() => import('./premium-layout-loader'), {
    ssr: false,
});

interface PremiumGuardProps {
    children: React.ReactNode;
}

export default function PremiumGuard({ children }: PremiumGuardProps) {
    const pathname = usePathname();
    const { isActivated: backendActivated, isLoading: authLoading } = useAuth();

    // Admin routes: bypass all premium checks — admin layout (and the middleware) handle their own auth
    const isAdminRoute = pathname.startsWith('/admin');
    const isPublicRoute = isPublicPath(pathname);

    // null while auth is loading. Derived, not stored: the value is the backend's `isActivated` from /auth/me.
    const isActivated: boolean | null = isAdminRoute ? true : authLoading ? null : backendActivated;

    useEffect(() => {
        // Only redirect to home page if they are on a premium route and verified to be non-premium
        if (isActivated === false && !isPublicRoute) {
            window.location.href = '/';
        }
    }, [isActivated, isPublicRoute]);

    // Show splash intro on premium pages during authentication and premium verification checks
    if (isActivated === null && !isPublicRoute) {
        return (
            <SplashIntro>
                <div className="min-h-screen bg-black" />
            </SplashIntro>
        );
    }

    // Prevent rendering children while redirecting to avoid flashing premium content
    if (isActivated === false && !isPublicRoute) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-zinc-500 animate-spin" />
            </div>
        );
    }

    if (isActivated) {
        return <PremiumLayoutLoader>{children}</PremiumLayoutLoader>;
    }

    return <>{children}</>;
}
