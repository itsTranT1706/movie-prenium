'use client';

import { AuthProvider } from '../hooks';

export function AuthProviderWrapper({ children, initialIsPremium }: { children: React.ReactNode; initialIsPremium?: boolean }) {
    return <AuthProvider initialIsPremium={initialIsPremium}>{children}</AuthProvider>;
}
