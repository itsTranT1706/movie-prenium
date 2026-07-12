'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
    LayoutDashboard, 
    Images, 
    BarChart3, 
    Settings, 
    ChevronRight,
    Play,
    Clapperboard,
    Activity,
    PenTool,
    FolderTree,
    FileText,
    BellRing,
    Users,
    Subtitles,
    SkipForward
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

const navItems = [
    { name: 'Tổng quan', href: '/admin', icon: LayoutDashboard },
    { name: 'Quản lý người dùng', href: '/admin/users', icon: Users },
    { name: 'Banner chính', href: '/admin/banners', icon: Images },
    { name: 'Danh sách phim', href: '/admin/curated', icon: Clapperboard },
    { name: 'Quản lý Phụ đề', href: '/admin/subtitles', icon: Subtitles },
    { name: 'Danh sách Review', href: '/admin/reviews', icon: FileText },
    { name: 'Gửi thông báo', href: '/admin/notifications', icon: BellRing },
    { name: 'Viết Review', href: '/admin/reviews/new', icon: PenTool },
    { name: 'Chuyên mục Review', href: '/admin/reviews/categories', icon: FolderTree },
    { name: 'Thống kê', href: '/admin/analytics', icon: BarChart3 },
    { name: 'Giám sát CronJob', href: '/admin/cron-logs', icon: Activity },
    { name: 'Đồng bộ Diễn viên', href: '/admin/actor-sync', icon: Users },
    { name: 'Skip Intro', href: '/admin/skip-intro', icon: SkipForward },
];

export function AdminSidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-64 flex-shrink-0 bg-[#121214] border-r border-white/5 flex flex-col hidden lg:flex">
            {/* Brand Logo */}
            <div className="h-16 flex items-center px-6 border-b border-white/5">
                <Link href="/" className="flex items-center">
                    <img 
                        src="/logo-phephim-remake.png" 
                        alt="PhePhim Logo" 
                        className="h-12 w-auto object-contain scale-[1.5] origin-left"
                    />
                </Link>
            </div>

            {/* Navigation Navigation */}
            <nav className="flex-1 py-6 px-4 space-y-1">
                <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold px-3 mb-4">
                    Quản trị hệ thống
                </div>
                
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                "group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                                isActive 
                                    ? "bg-white/10 text-white" 
                                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                            )}
                        >
                            <item.icon className={cn(
                                "w-4.5 h-4.5 transition-colors duration-200",
                                isActive ? "text-[#e50914]" : "text-zinc-500 group-hover:text-zinc-300"
                            )} />
                            <span>{item.name}</span>
                            
                            {isActive && (
                                <motion.div 
                                    layoutId="active-nav"
                                    className="absolute left-0 w-1 h-6 bg-[#e50914] rounded-r-full"
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                />
                            )}
                            
                            {isActive && (
                                <ChevronRight className="w-3.5 h-3.5 ml-auto text-[#e50914]" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Bottom Section */}
            <div className="p-4 border-t border-white/5">
                <Link 
                    href="/admin/settings"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                >
                    <Settings className="w-4.5 h-4.5 text-zinc-500" />
                    <span>Cài đặt hệ thống</span>
                </Link>
            </div>
        </aside>
    );
}
