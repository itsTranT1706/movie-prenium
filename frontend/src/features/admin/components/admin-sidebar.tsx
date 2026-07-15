'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    LayoutDashboard, 
    Images, 
    BarChart3, 
    Settings, 
    ChevronRight,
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
    Database,
    MessageSquare
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

interface NavItem {
    name: string;
    href: string;
    icon: React.ElementType;
}

interface NavGroup {
    title: string;
    icon: React.ElementType;
    items: NavItem[];
}

const sidebarGroups: NavGroup[] = [
    {
        title: "Hệ thống",
        icon: Database,
        items: [
            { name: 'Tổng quan', href: '/admin', icon: LayoutDashboard },
            { name: 'Thống kê', href: '/admin/analytics', icon: BarChart3 },
        ]
    },
    {
        title: "Quản lý Phim",
        icon: Clapperboard,
        items: [
            { name: 'Danh sách phim', href: '/admin/curated', icon: Clapperboard },
            { name: 'Banner chính', href: '/admin/banners', icon: Images },
            { name: 'Quản lý Phụ đề', href: '/admin/subtitles', icon: Subtitles },
            { name: 'Đồng bộ Diễn viên', href: '/admin/actor-sync', icon: Users },
            { name: 'Skip Intro', href: '/admin/skip-intro', icon: SkipForward },
        ]
    },
    {
        title: "Tương tác",
        icon: MessageSquare,
        items: [
            { name: 'Danh sách Review', href: '/admin/reviews', icon: FileText },
            { name: 'Viết Review', href: '/admin/reviews/new', icon: PenTool },
            { name: 'Chuyên mục', href: '/admin/reviews/categories', icon: FolderTree },
            { name: 'Báo cáo lỗi', href: '/admin/reports', icon: Flag },
        ]
    },
    {
        title: "Vận hành",
        icon: Activity,
        items: [
            { name: 'Quản lý người dùng', href: '/admin/users', icon: Users },
            { name: 'Gửi thông báo', href: '/admin/notifications', icon: BellRing },
            { name: 'Giám sát CronJob', href: '/admin/cron-logs', icon: Activity },
            { name: 'Cài đặt', href: '/admin/settings', icon: Settings },
        ]
    }
];

function NavGroupComponent({ group, pathname }: { group: NavGroup; pathname: string }) {
    const isGroupActive = group.items.some(item => pathname === item.href);
    const [isExpanded, setIsExpanded] = useState(isGroupActive);

    // Auto-expand if a child becomes active (e.g. navigation from outside)
    useEffect(() => {
        if (isGroupActive) setIsExpanded(true);
    }, [isGroupActive]);

    return (
        <div className="mb-2">
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-all group"
            >
                <div className="flex items-center gap-3">
                    <group.icon className={cn(
                        "w-4.5 h-4.5 transition-colors duration-200",
                        isGroupActive ? "text-[#e50914]" : "text-zinc-500 group-hover:text-zinc-300"
                    )} />
                    <span className={cn(isGroupActive && "text-white")}>{group.title}</span>
                </div>
                <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <ChevronDown className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300" />
                </motion.div>
            </button>

            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden"
                    >
                        <div className="pt-1 pb-2 pl-9 space-y-1">
                            {group.items.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.name}
                                        href={item.href}
                                        className={cn(
                                            "relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                                            isActive 
                                                ? "bg-white/10 text-white" 
                                                : "text-zinc-400 hover:text-white hover:bg-white/5"
                                        )}
                                    >
                                        <span>{item.name}</span>
                                        
                                        {isActive && (
                                            <motion.div 
                                                layoutId="active-nav"
                                                className="absolute left-[-16px] w-1 h-5 bg-[#e50914] rounded-r-full"
                                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                            />
                                        )}
                                        
                                        {isActive && (
                                            <ChevronRight className="w-3.5 h-3.5 ml-auto text-[#e50914]" />
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export function AdminSidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-[280px] flex-shrink-0 bg-[#121214] border-r border-white/5 flex flex-col hidden lg:flex custom-scrollbar overflow-y-auto">
            {/* Brand Logo */}
            <div className="h-16 flex items-center px-6 border-b border-white/5 shrink-0 sticky top-0 bg-[#121214] z-10">
                <Link href="/" className="flex items-center">
                    <img 
                        src="/logo-phephim-remake.webp" 
                        alt="PhePhim Logo" 
                        className="h-12 w-auto object-contain scale-[1.5] origin-left"
                    />
                </Link>
            </div>

            {/* Navigation Groups */}
            <nav className="flex-1 py-6 px-4">
                <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold px-3 mb-4">
                    Quản trị hệ thống
                </div>
                
                {sidebarGroups.map((group) => (
                    <NavGroupComponent key={group.title} group={group} pathname={pathname} />
                ))}
            </nav>
        </aside>
    );
}
