'use client';

import { AuthProvider } from '../hooks';

export function AuthProviderWrapper({ children, initialIsActivated }: { children: React.ReactNode; initialIsActivated?: boolean }) {
    return <AuthProvider initialIsActivated={initialIsActivated}>{children}</AuthProvider>;
}
