'use client';

import React, { useEffect, useState } from 'react';
import ConditionalRender from './conditional-render';

interface PremiumLayoutLoaderProps {
    children: React.ReactNode;
}

export default function PremiumLayoutLoader({ children }: PremiumLayoutLoaderProps) {
    const [layouts, setLayouts] = useState<{
        Header: React.ComponentType<any>;
        Footer: React.ComponentType<any>;
        MobileHeader: React.ComponentType<any>;
        MobileBottomNav: React.ComponentType<any>;
        ScrollToTop: React.ComponentType<any>;
    } | null>(null);

    useEffect(() => {
        // Dynamic client-side loading to prevent preload on decoy mode
        Promise.all([
            import('./header'),
            import('./footer'),
            import('@/features/mobile/components/MobileHeader'),
            import('@/features/mobile/components/MobileBottomNav'),
            import('@/shared/components/ui/scroll-to-top')
        ]).then(([
            headerMod,
            footerMod,
            mobileHeaderMod,
            mobileBottomNavMod,
            scrollToTopMod
        ]) => {
            setLayouts({
                Header: headerMod.default,
                Footer: footerMod.default,
                MobileHeader: mobileHeaderMod.MobileHeader,
                MobileBottomNav: mobileBottomNavMod.MobileBottomNav,
                ScrollToTop: scrollToTopMod.ScrollToTop
            });
        }).catch(err => {
            console.error('Failed to load premium layouts:', err);
        });
    }, []);

    if (!layouts) {
        // During dynamic loading, we render just children to match layout structure
        return <>{children}</>;
    }

    const { Header, Footer, MobileHeader, MobileBottomNav, ScrollToTop } = layouts;

    return (
        <>
            <ConditionalRender hiddenRoutes={['/login', '/register', '/admin']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                <Header />
                <MobileHeader />
            </ConditionalRender>

            {children}

            <ConditionalRender hiddenRoutes={['/login', '/register', '/admin']} hiddenPrefixes={['/watch-together/', '/admin/', '/reviews']}>
                <div className="hidden md:block w-full">
                    <Footer />
                </div>
            </ConditionalRender>

            <ConditionalRender hiddenRoutes={['/login', '/register', '/admin']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                <MobileBottomNav />
            </ConditionalRender>

            <ConditionalRender hiddenRoutes={['/login', '/register', '/admin']} hiddenPrefixes={['/watch-together/', '/admin/']}>
                <ScrollToTop />
            </ConditionalRender>
        </>
    );
}
