'use client';

import { usePathname } from 'next/navigation';

interface ConditionalRenderProps {
    children: React.ReactNode;
    hiddenRoutes?: string[];
}

export default function ConditionalRender({
    children,
    hiddenRoutes = ['/login', '/register']
}: ConditionalRenderProps) {
    const pathname = usePathname();

    if (hiddenRoutes.includes(pathname)) {
        return null;
    }

    return <>{children}</>;
}
