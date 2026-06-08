'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/utils';

interface MainLayoutWrapperProps {
    children: React.ReactNode;
}

export default function MainLayoutWrapper({ children }: MainLayoutWrapperProps) {
    const pathname = usePathname();
    const isAdmin = pathname.startsWith('/admin/');
    const isWatchTogether = pathname.startsWith('/watch-together/');

    useEffect(() => {
        // Scroll to top on page change, except for the watch page
        if (!pathname.startsWith('/watch')) {
            window.scrollTo(0, 0);
        }
    }, [pathname]);

    return (
        <main className={cn(
            "min-h-screen",
            (!isAdmin && !isWatchTogether) ? "pb-16 lg:pb-0" : ""
        )}>
            {children}
        </main>
    );
}
