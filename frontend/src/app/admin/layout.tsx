'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/features/auth';
import { AdminSidebar } from '@/features/admin/components/admin-sidebar';
import { AdminHeader } from '@/features/admin/components/admin-header';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { user, isLoading, isAuthenticated } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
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
            <div className="flex items-center justify-center min-h-[100dvh] bg-[#09090b]">
                <Loader2 className="w-8 h-8 text-[#e50914] animate-spin" />
            </div>
        );
    }

    if (!user || user.role !== 'ADMIN') {
        return null;
    }

    return (
        <div className="flex min-h-[100dvh] bg-[#09090b] text-white">
            {/* Sidebar */}
            <AdminSidebar />

            <div className="flex-1 flex flex-col min-w-0">
                {/* Header */}
                <AdminHeader />

                {/* Main Content */}
                <main className="flex-1 overflow-x-hidden overflow-y-auto page-content-scroll">
                    <div className="container mx-auto px-4 py-8 max-w-7xl">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
