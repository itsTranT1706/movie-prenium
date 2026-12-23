'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth';
import { AdminSidebar } from '@/features/admin/components/admin-sidebar';
import { AdminHeader } from '@/features/admin/components/admin-header';
import { adminThemeClasses } from '@/features/admin/admin-fonts';
import { SidebarInset, SidebarProvider } from '@/features/admin/ui/sidebar';
import { TooltipProvider } from '@/features/admin/ui/tooltip';
import { cn } from '@/shared/lib/utils';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { user, isLoading, isAuthenticated } = useAuth();
    const router = useRouter();
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Dialogs, menus and tooltips render in portals on <body>; put the theme there too.
    useEffect(() => {
        document.body.classList.add(...adminThemeClasses);
        return () => document.body.classList.remove(...adminThemeClasses);
    }, []);

    useEffect(() => {
        if (!isLoading && isMounted) {
            if (!isAuthenticated || user?.role !== 'ADMIN') {
                router.replace('/');
            }
        }
    }, [isLoading, isAuthenticated, user, router, isMounted]);

    if (!isMounted || isLoading) {
        return (
            <div className={cn(adminThemeClasses, 'flex items-center justify-center min-h-[100dvh]')}>
                <Loader2 className="w-5 h-5 text-ad-muted-foreground animate-spin" strokeWidth={1.5} />
            </div>
        );
    }

    if (!user || user.role !== 'ADMIN') {
        return null;
    }

    return (
        <TooltipProvider>
            <SidebarProvider className={cn(adminThemeClasses)}>
                <AdminSidebar />
                <SidebarInset className="flex min-w-0 flex-1 flex-col">
                    <AdminHeader />
                    <main className="mx-auto size-full max-w-360 flex-1 px-4 py-6 sm:px-6">{children}</main>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
