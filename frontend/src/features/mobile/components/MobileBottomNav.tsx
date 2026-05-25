'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Search, User, X, Loader2, Users, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { NavigationLink } from '@/shared/components/ui';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';
import MovieCard from '@/shared/components/ui/movie-card';
import { useLoading } from '@/shared/contexts';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { toast } from 'sonner';



/**
 * Premium Mobile Bottom Navigation Bar (Decoupled Module File)
 * - Fixed at bottom on mobile/tablet
 * - Hidden on desktop (lg+)
 * - App-like premium experience with red glowing dot indicators
 */
export function MobileBottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const { user, isActivated: isPremium } = useAuth();
    const { showLoading } = useLoading();

    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const [isVisible, setIsVisible] = useState(true);
    const lastScrollY = useRef(0);

    // Hide/show bottom bar on scroll
    useEffect(() => {
        const handleScroll = () => {
            if (isMenuOpen) {
                setIsVisible(true);
                return;
            }

            const currentScrollY = window.scrollY;

            // Show bottom bar when scrolling up or near the top
            if (currentScrollY < lastScrollY.current || currentScrollY < 50) {
                setIsVisible(true);
            } 
            // Hide bottom bar when scrolling down and not near the top
            else if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
                setIsVisible(false);
            }

            lastScrollY.current = currentScrollY;
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [isMenuOpen]);

    // Close search and menu on navigation
    useEffect(() => {
        setIsSearchOpen(false);
        setIsMenuOpen(false);
        setIsVisible(true); // Always show bottom bar on page navigation
    }, [pathname]);

    // Hide on certain pages
    if (!pathname) return null;
    const hiddenRoutes = ['/login', '/register', '/about', '/terms', '/privacy', '/dmca', '/contact'];
    const shouldHide = hiddenRoutes.some(route => pathname.toLowerCase().startsWith(route)) || !isPremium;
    if (shouldHide) return null;

    const navItems = [
        {
            href: '/',
            icon: Home,
            label: 'Home',
            isActive: pathname === '/' && !isSearchOpen
        },
        {
            href: '#search',
            icon: Search,
            label: 'Search',
            isActive: isSearchOpen || pathname === '/search',
            onClick: () => {
                setIsSearchOpen(true);
                setIsMenuOpen(false);
            }
        },
        {
            href: '/watch-together',
            icon: Users,
            label: 'Xem chung',
            isActive: pathname === '/watch-together' && !isSearchOpen
        },
        {
            href: user ? '/profile' : `/login?redirect=${encodeURIComponent(pathname)}`,
            icon: User,
            label: 'Account',
            isActive: pathname === '/profile' && !isSearchOpen
        },
    ];

    const detailedMenuItems = [
        {
            href: '/',
            icon: Home,
            label: 'Trang chủ',
            isActive: pathname === '/' && !isSearchOpen
        },
        {
            href: '#search',
            icon: Search,
            label: 'Tìm kiếm',
            isActive: isSearchOpen || pathname === '/search',
            onClick: () => {
                setIsSearchOpen(true);
                setIsMenuOpen(false);
            }
        },
        {
            href: '/watch-together',
            icon: Users,
            label: 'Phòng xem chung',
            isActive: pathname === '/watch-together' && !isSearchOpen
        },
        {
            href: user ? '/profile' : `/login?redirect=${encodeURIComponent(pathname)}`,
            icon: User,
            label: 'Tài khoản',
            isActive: pathname === '/profile' && !isSearchOpen
        }
    ];

    // Input change handler (clears results if query is empty)
    const handleInputChange = (val: string) => {
        setSearchQuery(val);
        if (!val.trim()) {
            setSearchResults([]);
        }
    };

    // Manual search trigger on submit
    const handleSearchSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        
        const trimmedQuery = searchQuery.trim();
        if (!trimmedQuery) {
            setSearchResults([]);
            return;
        }

        setIsSearching(true);
        try {
            const response = await apiClient.searchMovies(trimmedQuery);
            if (response.success && response.data) {
                setSearchResults(response.data);
            } else {
                setSearchResults([]);
            }
        } catch (error) {
            console.error('Search failed:', error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const closeSearch = () => {
        setIsSearchOpen(false);
        setSearchQuery('');
        setSearchResults([]);
    };

    return (
        <>
            {/* Bottom Navigation Bar */}
            <motion.div
                animate={{ 
                    y: isVisible ? 0 : 120,
                    opacity: isVisible ? 1 : 0,
                    pointerEvents: isVisible ? 'auto' : 'none'
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className="lg:hidden fixed bottom-6 left-4 right-4 z-[100005] flex items-end gap-2.5 mobile-bottom-nav-container"
            >

                {/* Left side: Single morphing nav container */}
                <div className="relative flex-1">

                    {/* Ambient glow behind */}
                    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-red-500/10 via-purple-500/5 to-red-500/10 rounded-full blur-xl opacity-60 pointer-events-none" />

                    <motion.div
                        layout
                        initial={false}
                        animate={{
                            backgroundColor: isMenuOpen ? 'rgba(15, 15, 18, 0.98)' : 'rgba(255, 255, 255, 0.05)',
                            borderColor: isMenuOpen ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.18)',
                            borderRadius: isMenuOpen ? '32px' : '28px',
                            boxShadow: isMenuOpen 
                                ? '0 20px 40px -15px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.05)' 
                                : '0 8px 32px -8px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.02)',
                        }}
                        transition={{ type: 'tween', ease: 'easeOut', duration: 0.25 }}
                        style={{
                            backdropFilter: isMenuOpen ? 'none' : 'blur(20px)',
                            WebkitBackdropFilter: isMenuOpen ? 'none' : 'blur(20px)',
                            transform: 'translateZ(0)',
                        }}
                        className="relative overflow-hidden border-2"
                    >
                        <AnimatePresence initial={false} mode="popLayout">
                            {!isMenuOpen ? (
                                <motion.div
                                    key="collapsed-nav"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.15 }}
                                    className="min-h-0 overflow-hidden w-full p-[3px] pb-[calc(3px+env(safe-area-inset-bottom))]"
                                >
                                    <div className="flex items-center w-full h-[50px]">
                                        {navItems.map((item) => {
                                            const Icon = item.icon;
                                            const isActive = item.isActive;

                                            const content = (
                                                <motion.div
                                                    whileTap={{ scale: 0.88 }}
                                                    className="relative flex items-center justify-center w-full h-full"
                                                >
                                                    {isActive && (
                                                        <motion.div
                                                            layoutId="activeMobileTabPill"
                                                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                                            className="absolute inset-0 bg-white/[0.12] border border-white/20 rounded-[25px] -z-10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]"
                                                        />
                                                    )}
                                                    {item.label === 'Account' && user ? (
                                                        <img
                                                            src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                                                            alt="Profile"
                                                            className={`w-7 h-7 rounded-full object-cover border transition-all duration-300 ${isActive ? 'scale-105 border-white' : 'border-gray-500'}`}
                                                        />
                                                    ) : (
                                                        <Icon
                                                            className={`w-5 h-5 transition-colors duration-300 ${isActive ? 'text-white' : 'text-zinc-400'}`}
                                                            strokeWidth={isActive ? 2.2 : 1.6}
                                                        />
                                                    )}
                                                </motion.div>
                                            );

                                            if (item.onClick) {
                                                return (
                                                    <button
                                                        key={item.label}
                                                        onClick={() => { item.onClick(); setIsMenuOpen(false); }}
                                                        className="relative group flex items-center justify-center flex-1 h-full rounded-[25px] transition-all duration-300"
                                                    >
                                                        {content}
                                                    </button>
                                                );
                                            }

                                            return (
                                                <NavigationLink
                                                    key={item.label}
                                                    href={item.href}
                                                    onClick={() => setIsMenuOpen(false)}
                                                    showLoading={false}
                                                    className="relative group flex items-center justify-center flex-1 h-full rounded-[25px] transition-all duration-300"
                                                >
                                                    {content}
                                                </NavigationLink>
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="expanded-menu"
                                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.97 }}
                                    transition={{ type: 'tween', ease: 'easeOut', duration: 0.2 }}
                                    className="min-h-0 overflow-hidden w-full p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
                                >
                                    {/* Iridescent blobs */}
                                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
                                    <div className="absolute -bottom-12 -left-6 w-36 h-36 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
                                    <div className="absolute top-2 -right-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                                    <div className="relative z-10 flex flex-col gap-0.5">
                                        {detailedMenuItems.map((item) => {
                                            const Icon = item.icon;
                                            const isActive = item.isActive;

                                            const itemContent = (
                                                <div className="relative flex items-center gap-3 px-3 py-3 rounded-2xl transition-colors duration-200">
                                                    {isActive && (
                                                        <motion.div
                                                            layoutId="activeDetailedItemBg"
                                                            className="absolute inset-0 bg-white/10 border border-white/10 rounded-2xl -z-10"
                                                            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                                                        />
                                                    )}
                                                    <div className={`flex items-center justify-center w-8 h-8 rounded-xl overflow-hidden`}>
                                                        {item.label === 'Tài khoản' && user ? (
                                                            <img
                                                                src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                                                                alt="Avatar"
                                                                className={`w-6 h-6 rounded-full object-cover border transition-all duration-300 ${isActive ? 'border-red-500 scale-105' : 'border-zinc-500'}`}
                                                            />
                                                        ) : (
                                                            <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-red-400 drop-shadow-[0_0_6px_rgba(239,68,68,0.5)]' : 'text-zinc-400'}`} strokeWidth={isActive ? 2.2 : 1.6} />
                                                        )}
                                                    </div>
                                                    <span className={`text-sm font-semibold tracking-tight ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                                                        {item.label}
                                                    </span>
                                                </div>
                                            );

                                            return (
                                                <motion.div
                                                    key={item.label}
                                                    whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                                                    whileTap={{ scale: 0.97 }}
                                                    className="rounded-2xl overflow-hidden"
                                                >
                                                    {item.onClick ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => { item.onClick(); setIsMenuOpen(false); }}
                                                            className="w-full text-left focus:outline-none block cursor-pointer"
                                                        >
                                                            {itemContent}
                                                        </button>
                                                    ) : (
                                                        <NavigationLink
                                                            href={item.href}
                                                            onClick={() => setIsMenuOpen(false)}
                                                            showLoading={false}
                                                            className="block w-full focus:outline-none cursor-pointer"
                                                        >
                                                            {itemContent}
                                                        </NavigationLink>
                                                    )}
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>

                {/* Right side: Plus / X button */}
                <div className="relative pb-[env(safe-area-inset-bottom)] shrink-0">
                    <motion.button
                        type="button"
                        onClick={() => {
                            const nextState = !isMenuOpen;
                            setIsMenuOpen(nextState);
                            if (nextState) {
                                setIsSearchOpen(false);
                            }
                        }}
                        whileTap={{ scale: 0.9 }}
                        initial={false}
                        animate={{
                            backgroundColor: isMenuOpen ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                            borderColor: isMenuOpen ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.18)',
                            boxShadow: isMenuOpen 
                                ? '0 12px 24px -6px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.1)' 
                                : '0 8px 16px -8px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.03)',
                        }}
                        transition={{ type: 'tween', ease: 'easeOut', duration: 0.25 }}
                        style={{
                            backdropFilter: isMenuOpen ? 'none' : 'blur(20px)',
                            WebkitBackdropFilter: isMenuOpen ? 'none' : 'blur(20px)',
                        }}
                        className="relative group flex items-center justify-center w-14 h-14 rounded-full border-2 text-white cursor-pointer focus:outline-none animate-none"
                        aria-label="Toggle menu"
                    >
                        <motion.div
                            initial={false}
                            animate={{ rotate: isMenuOpen ? 135 : 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="flex items-center justify-center"
                        >
                            <Plus className="w-5.5 h-5.5 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.15)]" strokeWidth={2.4} />
                        </motion.div>
                    </motion.button>
                </div>
            </motion.div>

            {/* Mobile Search Modal */}
            {isSearchOpen && (
                <div className="lg:hidden fixed inset-0 z-[60] bg-black/98 backdrop-blur-sm">
                    <div className="flex flex-col h-full">
                        {/* Search Header */}
                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 p-4 border-b border-white/10">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => handleInputChange(e.target.value)}
                                    placeholder="Tìm kiếm phim..."
                                    autoFocus
                                    className="w-full pl-10 pr-24 py-3 bg-white/10 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-white/30"
                                />
                                <button
                                    type="submit"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-white text-black hover:bg-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all active:scale-[0.97]"
                                >
                                    Tìm
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={closeSearch}
                                className="p-2 text-gray-400 hover:text-white"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </form>

                        {/* Search Results */}
                        <div className="flex-1 overflow-y-auto p-4 pb-32">
                            {isSearching ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
                                </div>
                            ) : searchResults.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-2 gap-3">
                                        {searchResults.slice(0, 6).map((movie, index) => (
                                            <div
                                                key={movie.id || movie.slug}
                                                onClick={() => {
                                                    closeSearch();
                                                    showLoading('fade');
                                                    const identifier = getWatchUrlId(movie as any) || movie.slug || movie.id;
                                                    router.push(`/movies/${identifier}`);
                                                }}
                                                className="cursor-pointer active:scale-95 transition-transform"
                                            >
                                                <MovieCard
                                                    movie={{
                                                        id: movie.id,
                                                        externalId: movie.externalId,
                                                        title: movie.title,
                                                        posterUrl: movie.posterUrl,
                                                        rating: movie.rating,
                                                        year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : undefined,
                                                        quality: movie.quality,
                                                    }}
                                                    enablePreview={false}
                                                    priority={index < 4}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* See All Button */}
                                    <button
                                        onClick={() => {
                                            closeSearch();
                                            router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                                        }}
                                        className="w-full mt-6 py-4 bg-white/10 hover:bg-white/20 active:scale-95 transition-all text-white rounded-xl font-bold border border-white/10 flex items-center justify-center gap-2"
                                    >
                                        <Search className="w-4 h-4" />
                                        <span>Xem tất cả kết quả cho "{searchQuery}"</span>
                                    </button>
                                </>
                            ) : searchQuery.trim() ? (
                                <div className="text-center py-12">
                                    <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-400">Không tìm thấy kết quả</p>
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <p className="text-gray-500">Nhập từ khóa để tìm kiếm</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Spacer for bottom nav */}
            <div className="lg:hidden h-24 mobile-bottom-nav-spacer" />
        </>
    );
}
