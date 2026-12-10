'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth';
import { AdminSidebar } from '@/features/admin/components/admin-sidebar';
import { AdminHeader } from '@/features/admin/components/admin-header';
import { adminMono } from '@/features/admin/admin-fonts';
import { cn } from '@/shared/lib/utils';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { user, isLoading, isAuthenticated } = useAuth();
    const router = useRouter();
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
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
            <div className="flex items-center justify-center min-h-[100dvh] bg-admin-page">
                <Loader2 className="w-5 h-5 text-admin-muted animate-spin" strokeWidth={1.5} />
            </div>
        );
    }

    if (!user || user.role !== 'ADMIN') {
        return null;
    }

    return (
        <div className={cn(adminMono.variable, 'flex min-h-[100dvh] bg-admin-page text-admin-text')}>
            <AdminSidebar />

            <div className="flex-1 flex flex-col min-w-0">
                <AdminHeader />

                <main className="flex-1 overflow-x-hidden overflow-y-auto page-content-scroll">
                    <div className="mx-auto w-full max-w-[1440px] px-6 py-8 lg:px-8">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
