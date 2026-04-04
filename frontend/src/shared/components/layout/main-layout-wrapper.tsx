'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/utils';

interface MainLayoutWrapperProps {
    children: React.ReactNode;
}

export default function MainLayoutWrapper({ children }: MainLayoutWrapperProps) {
    const pathname = usePathname();
    const isAdmin = pathname.startsWith('/admin/');
    const isWatchTogether = pathname.startsWith('/watch-together/');

    return (
        <main className={cn(
            "min-h-screen",
            (!isAdmin && !isWatchTogether) ? "pt-12 lg:pt-0 pb-16 lg:pb-0" : ""
        )}>
            {children}
        </main>
    );
}
