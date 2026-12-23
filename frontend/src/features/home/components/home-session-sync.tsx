'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/hooks';

// Once per page load: if the server keeps disagreeing (e.g. the backend is down), do not refresh in a loop.
let refreshed = false;

/**
 * The home page variant (blog or premium) is chosen on the server from the backend's answer about the refresh cookie.
 * When the browser's own /auth/me later disagrees (the server check timed out on a cold backend, or the router showed
 * a cached page from before login), re-render the server side once so it asks the backend again.
 */
export function HomeSessionSync({ serverActivated }: { serverActivated: boolean }) {
    const { isActivated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (isLoading || refreshed || isActivated === serverActivated) return;
        refreshed = true;
        router.refresh();
    }, [isLoading, isActivated, serverActivated, router]);

    return null;
}
