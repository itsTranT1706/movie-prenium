'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Film, Tv, Globe, Layers, Bell, Clapperboard, Users, X, CalendarDays } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { NavigationLink, PhePhimTooltip } from '@/shared/components/ui';
import { useAuth } from '@/features/auth';
import { useNotifications } from '@/features/notification/hooks/use-notifications';
import { MobileNotification } from './MobileNotification';
import { GENRES, COUNTRIES } from '@/shared/constants/filter-options';

const SERIES_OPTIONS = [
    { name: 'Phim Bộ', slug: 'phim-bo' },
    { name: 'Phim Lẻ', slug: 'phim-le' },
    { name: 'Hoạt Hình', slug: 'hoat-hinh' },
    { name: 'TV Shows', slug: 'tv-shows' },
    { name: 'Chiếu Rạp', slug: 'phim-chieu-rap' }
];

/**
 * Premium Mobile Brand Header & Category Navigation (Unified Independent Component)
 * - Row 1: Brand logo "PHEPHIM" & Notification Bell (authenticated)
 * - Row 2: Horizontal scroll categories navigation
 * - Sleek glassmorphism and thin border separator
 */
export function MobileHeader() {
    const pathname = usePathname();
    const { user, isAuthenticated, isActivated: isPremium } = useAuth();
    const [isScrolled, setIsScrolled] = useState(false);
    const [activePanel, setActivePanel] = useState<'series' | 'genres' | 'countries' | null>(null);

    // Monitor page scroll to dynamically adjust transparency, blur and borders (Netflix-style)
    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 10) {
                setIsScrolled(true);
            } else {
                setIsScrolled(false);
            }
        };

        // Run once on mount
        handleScroll();

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    
    // Notifications States & Hook
    const {
        notifications,
        unreadCount,
        isLoading,
        hasMore,
        fetchNextPage,
        markAsRead,
        markAllAsRead,
        deleteAll,
    } = useNotifications();

    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [showReminder, setShowReminder] = useState(false);

    // Show reminder tooltip on first session load if there are unread notifications
    useEffect(() => {
        if (unreadCount > 0 && !isNotificationOpen) {
            const hasSeen = sessionStorage.getItem('seen_notification_reminder_mobile');
            if (!hasSeen) {
                setShowReminder(true);
                sessionStorage.setItem('seen_notification_reminder_mobile', 'true');

                const timer = setTimeout(() => {
                    setShowReminder(false);
                }, 60000); // 1 minute (60 seconds)

                return () => clearTimeout(timer);
            }
        } else if (isNotificationOpen) {
            setShowReminder(false);
        }
    }, [unreadCount, isNotificationOpen]);

    // Hide on login, register, and watch pages to match "Pure-Watch" immersive feel
    if (!pathname) return null;
    const hiddenRoutes = ['/login', '/register', '/about', '/terms', '/privacy', '/dmca', '/contact', '/watch/', '/movies/', '/profile'];
    const shouldHide = hiddenRoutes.some(route => pathname.toLowerCase().startsWith(route)) || !isPremium;
    if (shouldHide) return null;

    const categories = [
        { id: 'movies', href: '/movies', label: 'Movies', icon: Film, isPanel: false },
        { id: 'series', href: '/movies', label: 'Series', icon: Tv, isPanel: true },
        { id: 'genres', href: '/genres', label: 'Thể Loại', icon: Layers, isPanel: true },
        { id: 'countries', href: '/movies', label: 'Quốc Gia', icon: Globe, isPanel: true },
        { id: 'schedule', href: '/lich-chieu', label: 'Lịch chiếu', icon: CalendarDays, isPanel: false },
        { id: 'cast-crew', href: '/cast-crew', label: 'Cast & Crew', icon: Users, isPanel: false },
    ];

    return (
        <>
            <header className={`lg:hidden fixed top-0 left-0 right-0 z-40 pt-4 pb-2.5 px-4 safe-area-pt transition-colors duration-300 border-b ${
                isScrolled 
                    ? 'bg-zinc-950/95 border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.5)]' 
                    : 'bg-transparent border-transparent shadow-none'
            }`}>
                {/* Row 1: Brand Logo & Notification Bell */}
                <div className="flex items-center justify-between mb-3 px-1">
                    <NavigationLink href="/" className="flex items-center active:scale-95 transition-transform">
                        <img
                            src="/logo-phephim-remake.webp"
                            alt="PhePhim Logo"
                            className="h-12 w-auto object-contain scale-[1.1] origin-left"
                        />
                    </NavigationLink>
 
                    {isAuthenticated && user && (
                        <div className="relative">
                            <PhePhimTooltip
                                text="Bạn có thông báo mới! 🔔"
                                forceShow={showReminder}
                                position="bottom"
                                align="right"
                                widthClass="w-44"
                            >
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => {
                                        setIsNotificationOpen(true);
                                        setShowReminder(false);
                                    }}
                                    className="p-2 text-zinc-400 hover:text-white bg-white/5 active:bg-white/10 rounded-full active:scale-90 transition-all outline-none"
                                    aria-label="Notifications"
                                >
                                    <Bell className="w-5 h-5" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] bg-red-600 text-white text-[9px] font-black flex items-center justify-center border border-[#0a0a0a] rounded-full px-0.5 animate-pulse">
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </motion.button>
                            </PhePhimTooltip>
                        </div>
                    )}
                </div>

                {/* Row 2: Categories horizontally scrollable */}
                <div className="flex items-center justify-start gap-3 overflow-x-auto scrollbar-hide py-1 px-1">
                    {categories.map((cat) => {
                        const isPanelActive = activePanel === cat.id;
                        const isActive = (!cat.isPanel && (pathname === cat.href || pathname.startsWith(cat.href + '/'))) || isPanelActive;
                        const Icon = cat.icon;

                        const content = (
                            <>
                                {isActive && (
                                    <motion.div
                                        layoutId="activeCategoryBg"
                                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                        className="absolute inset-0 bg-white -z-10 rounded-full"
                                    />
                                )}
                                <Icon className={`w-3.5 h-3.5 transition-colors duration-300 ${isActive ? 'text-black' : 'text-zinc-400'}`} />
                                <span className="transition-colors duration-300">{cat.label}</span>
                            </>
                        );

                        const className = `relative flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-300 shrink-0 border-2 overflow-hidden outline-none ${isActive
                            ? 'text-black border-transparent shadow-lg scale-105'
                            : 'bg-white/5 text-zinc-300 border-white/20 hover:bg-white/10 hover:border-white/35'
                        }`;

                        return cat.isPanel ? (
                            <button
                                key={cat.id}
                                onClick={() => setActivePanel(isPanelActive ? null : cat.id as any)}
                                className={className}
                            >
                                {content}
                            </button>
                        ) : (
                            <NavigationLink
                                key={cat.id}
                                href={cat.href}
                                className={className}
                            >
                                {content}
                            </NavigationLink>
                        );
                    })}
                </div>
            </header>

            {/* Bottom Sheet Panels for Series and Genres */}
            <AnimatePresence>
                {activePanel && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setActivePanel(null)}
                            className="fixed inset-0 z-[100010] bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
                            drag="y"
                            dragConstraints={{ top: 0, bottom: 0 }}
                            dragElastic={{ top: 0, bottom: 0.5 }}
                            onDragEnd={(e, info) => {
                                if (info.offset.y > 100 || info.velocity.y > 500) {
                                    setActivePanel(null);
                                }
                            }}
                            className="fixed bottom-0 left-0 right-0 z-[100010] bg-zinc-950 border-t border-white/10 rounded-t-3xl p-5 pb-8 max-h-[80vh] flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.5)] cursor-grab active:cursor-grabbing"
                        >
                            <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6 shrink-0" />
                            <div className="flex items-center justify-between mb-6 shrink-0">
                                <h3 className="text-xl font-black text-white uppercase tracking-wider">
                                    {activePanel === 'series' ? 'Duyệt Phim' : activePanel === 'genres' ? 'Thể Loại' : 'Quốc Gia'}
                                </h3>
                                <button onClick={() => setActivePanel(null)} className="p-2 bg-white/5 rounded-full text-zinc-400 hover:text-white pointer-events-auto">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="overflow-y-auto scrollbar-hide flex flex-wrap gap-2.5 touch-pan-y" onPointerDownCapture={(e) => e.stopPropagation()}>
                                {(activePanel === 'series' ? SERIES_OPTIONS : activePanel === 'genres' ? GENRES : COUNTRIES).map(item => (
                                    <NavigationLink
                                        key={item.slug}
                                        href={activePanel === 'series' ? `/movies?type=${item.slug}` : activePanel === 'genres' ? `/movies?genres=${item.slug}` : `/movies?countries=${item.slug}`}
                                        onClick={() => setActivePanel(null)}
                                        className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-full text-sm font-bold text-zinc-300 hover:text-white hover:bg-white/20 transition-all active:scale-95 text-center flex-grow sm:flex-grow-0"
                                    >
                                        {item.name}
                                    </NavigationLink>
                                ))}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Render Standalone Mobile Notification Card Overlay */}
            {isAuthenticated && user && (
                <MobileNotification
                    isOpen={isNotificationOpen}
                    onClose={() => setIsNotificationOpen(false)}
                    notifications={notifications}
                    unreadCount={unreadCount}
                    isLoading={isLoading}
                    hasMore={hasMore}
                    onMarkAsRead={markAsRead}
                    onMarkAllAsRead={markAllAsRead}
                    onDeleteAll={deleteAll}
                    onFetchMore={fetchNextPage}
                />
            )}

            {/* Spacer to push content below the fixed header (except on homepage where the hero carousel overlays under the transparent header) */}
            {pathname !== '/' && <div className="lg:hidden h-28" />}
        </>
    );
}
