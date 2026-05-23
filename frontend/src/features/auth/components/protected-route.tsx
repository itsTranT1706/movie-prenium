'use client';

import { useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks';

interface ProtectedRouteProps {
    children: ReactNode;
    redirectTo?: string;
}

export function ProtectedRoute({ children, redirectTo = '/login' }: ProtectedRouteProps) {
    const router = useRouter();
    const { isAuthenticated, isLoading } = useAuth();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            const currentPath = window.location.pathname + window.location.search;
            router.push(`${redirectTo}?redirect=${encodeURIComponent(currentPath)}`);
        }
    }, [isAuthenticated, isLoading, router, redirectTo]);

    // Show loading state - Standard Nyan Cat + Spinner soul
    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] pt-20 flex flex-col items-center justify-center">
                <div className="relative flex items-center justify-center">
                    <div className="animate-pulse">
                        <div className="w-16 h-16 border-4 border-[#e50914] border-t-transparent rounded-full animate-spin" />
                    </div>
                </div>
                <p className="text-gray-400 mt-4">Loading...</p>
                
                <div className="fixed bottom-0 right-0 w-full pointer-events-none flex justify-center">
                    <img
                        src="https://gist.githubusercontent.com/brudnak/aba00c9a1c92d226f68e8ad8ba1e0a40/raw/nyan-cat.gif"
                        alt="Loading..."
                        className="h-24 w-auto object-contain mb-2 mr-4"
                    />
                </div>
            </div>
        );
    }

    // Don't render if not authenticated
    if (!isAuthenticated) {
        return null;
    }

    return <>{children}</>;
}
