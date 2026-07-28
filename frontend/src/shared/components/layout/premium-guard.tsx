'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/features/auth/hooks';
import { SplashIntro } from '@/features/home/components/splash-intro';
import { authService } from '@/features/auth/api/auth.service';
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
    const { user, isLoading: authLoading } = useAuth();
    const [isActivated, setIsActivated] = useState<boolean | null>(null);

    // Admin routes: bypass all premium checks — admin layout handles its own auth
    const isAdminRoute = pathname.startsWith('/admin');
    const isDevRoute = pathname.startsWith('/dev');

    // List of public/auth routes that do NOT require premium guard redirection
    const isPublicRoute = 
        isAdminRoute ||
        isDevRoute ||
        pathname === '/' || 
        pathname === '/login' || 
        pathname === '/register' || 
        pathname === '/about' || 
        pathname === '/contact' || 
        pathname === '/dmca' || 
        pathname === '/privacy' || 
        pathname === '/terms';

    useEffect(() => {
        // Admin routes bypass check entirely
        if (isAdminRoute) {
            setIsActivated(true);
            return;
        }

        if (authLoading) return;

        if (!user) {
            setIsActivated(false);
            return;
        }

        // ADMIN role always gets premium access — no need to call API
        if (user.role === 'ADMIN') {
            setIsActivated(true);
            return;
        }

        // Read cookie value first to avoid unnecessary requests
        const currentCookie = typeof document !== 'undefined'
            ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
            : null;
        
        if (currentCookie === 'true') {
            setIsActivated(true);
            return;
        } else if (currentCookie === 'false') {
            setIsActivated(false);
            return;
        }

        // For regular users: check if user.isActivated is true, or user.tier is PRO
        const isUserActivated = !!(user.isActivated || user.tier === 'PRO');
        setIsActivated(isUserActivated);
        
        // Write the cookie if not set
        if (typeof document !== 'undefined') {
            document.cookie = `is_activated=${isUserActivated}; path=/; max-age=31536000`;
        }
    }, [user, authLoading, isAdminRoute, pathname]);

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
