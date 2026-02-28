'use client';

import { usePathname } from 'next/navigation';

interface ConditionalRenderProps {
    children: React.ReactNode;
    hiddenRoutes?: string[];
    hiddenPrefixes?: string[];
}

export default function ConditionalRender({
    children,
    hiddenRoutes = ['/login', '/register'],
    hiddenPrefixes = []
}: ConditionalRenderProps) {
    const pathname = usePathname();

    const isHidden =
        hiddenRoutes.includes(pathname) ||
        hiddenPrefixes.some(prefix => pathname.startsWith(prefix));

    if (isHidden) {
        return null;
    }

    return <>{children}</>;
}
