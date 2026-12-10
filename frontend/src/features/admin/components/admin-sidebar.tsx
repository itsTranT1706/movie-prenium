'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    Images,
    BarChart3,
    Settings,
    Clapperboard,
    Activity,
    PenTool,
    FolderTree,
    FileText,
    BellRing,
    Users,
    Subtitles,
    SkipForward,
    Flag,
    ChevronDown,
    UserRoundSearch,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

interface NavItem {
    name: string;
    href: string;
    icon: React.ElementType;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

const sidebarGroups: NavGroup[] = [
    {
        title: 'Hệ thống',
        items: [
            { name: 'Tổng quan', href: '/admin', icon: LayoutDashboard },
            { name: 'Thống kê', href: '/admin/analytics', icon: BarChart3 },
        ],
    },
    {
        title: 'Quản lý phim',
        items: [
            { name: 'Danh sách phim', href: '/admin/curated', icon: Clapperboard },
            { name: 'Banner chính', href: '/admin/banners', icon: Images },
            { name: 'Phụ đề', href: '/admin/subtitles', icon: Subtitles },
            { name: 'Đồng bộ diễn viên', href: '/admin/actor-sync', icon: UserRoundSearch },
            { name: 'Skip intro', href: '/admin/skip-intro', icon: SkipForward },
        ],
    },
    {
        title: 'Tương tác',
        items: [
            { name: 'Danh sách review', href: '/admin/reviews', icon: FileText },
            { name: 'Viết review', href: '/admin/reviews/new', icon: PenTool },
            { name: 'Chuyên mục', href: '/admin/reviews/categories', icon: FolderTree },
            { name: 'Báo cáo lỗi', href: '/admin/reports', icon: Flag },
        ],
    },
    {
        title: 'Vận hành',
        items: [
            { name: 'Người dùng', href: '/admin/users', icon: Users },
            { name: 'Gửi thông báo', href: '/admin/notifications', icon: BellRing },
            { name: 'Cron job', href: '/admin/cron-logs', icon: Activity },
            { name: 'Cài đặt', href: '/admin/settings', icon: Settings },
        ],
    },
];

function NavGroupComponent({ group, pathname }: { group: NavGroup; pathname: string }) {
    const isGroupActive = group.items.some(item => pathname === item.href);
    const [isExpanded, setIsExpanded] = useState(isGroupActive);

    // Auto-expand if a child becomes active (e.g. navigation from outside)
    useEffect(() => {
        if (isGroupActive) setIsExpanded(true);
    }, [isGroupActive]);

    return (
        <div className="pt-6 first:pt-0">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
                className="w-full h-8 flex items-center justify-between px-2 rounded-md text-xs text-admin-muted hover:text-admin-secondary transition-colors duration-150 ease-admin focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary"
            >
                <span>{group.title}</span>
                <ChevronDown
                    className={cn(
                        'w-4 h-4 transition-transform duration-200 ease-admin',
                        !isExpanded && '-rotate-90'
                    )}
                    strokeWidth={1.5}
                />
            </button>

            {isExpanded && (
                <div className="mt-1 space-y-0.5">
                    {group.items.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={cn(
                                    'relative h-9 flex items-center gap-2.5 px-2 rounded-lg text-sm transition-colors duration-150 ease-admin focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-secondary',
                                    isActive
                                        ? 'bg-admin-raised text-admin-text shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                                        : 'text-admin-secondary hover:text-admin-text hover:bg-admin-card'
                                )}
                            >
                                {isActive && (
                                    <span className="absolute -left-3 top-2 bottom-2 w-0.5 rounded-full bg-admin-accent" />
                                )}
                                <Icon
                                    className={cn('w-4 h-4 shrink-0', isActive ? 'text-admin-text' : 'text-admin-muted')}
                                    strokeWidth={1.5}
                                />
                                <span className="truncate">{item.name}</span>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function AdminSidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-[248px] flex-shrink-0 bg-admin-sidebar border-r border-admin-line flex-col hidden lg:flex custom-scrollbar overflow-y-auto">
            <div className="h-16 flex items-center gap-2 px-5 border-b border-admin-line shrink-0 sticky top-0 bg-admin-sidebar z-10">
                <Link href="/" className="flex items-center">
                    <img
                        src="/logo-phephim-remake.webp"
                        alt="PhePhim"
                        className="h-12 w-auto object-contain scale-[1.5] origin-left"
                    />
                </Link>
                <span className="ml-auto text-xs text-admin-muted">Quản trị</span>
            </div>

            <nav className="flex-1 py-5 px-3">
                {sidebarGroups.map((group) => (
                    <NavGroupComponent key={group.title} group={group} pathname={pathname} />
                ))}
            </nav>
        </aside>
    );
}
