'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/features/auth/hooks';
import { SplashIntro } from '@/features/home/components/splash-intro';
import { authService } from '@/features/auth/api/auth.service';

interface PremiumGuardProps {
    children: React.ReactNode;
}

export default function PremiumGuard({ children }: PremiumGuardProps) {
    const pathname = usePathname();
    const { user, isLoading: authLoading } = useAuth();
    const [isActivated, setIsActivated] = useState<boolean | null>(null);

    // Admin routes: bypass all premium checks — admin layout handles its own auth
    const isAdminRoute = pathname.startsWith('/admin');

    // List of public/auth routes that do NOT require premium guard redirection
    const isPublicRoute = 
        isAdminRoute ||
        pathname === '/' || 
        pathname === '/login' || 
        pathname === '/register' || 
        pathname === '/about' || 
        pathname === '/contact' || 
        pathname === '/dmca' || 
        pathname === '/privacy' || 
        pathname === '/terms' || 
        pathname.startsWith('/reviews');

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

        // For regular users: call /top-banners to verify premium tier (TierGuard check)
        authService.request<any[]>('/top-banners')
            .then((res) => {
                if (res.success && res.data) {
                    setIsActivated(true);
                } else {
                    setIsActivated(false);
                }
            })
            .catch(() => {
                setIsActivated(false);
            });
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

    return <>{children}</>;
}
