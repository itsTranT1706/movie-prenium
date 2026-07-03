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
import { cn } from '@/shared/lib/utils';

/**
 * Premium Mobile Bottom Navigation Bar
 * - Redesigned to match the requested style: Floating pill with labels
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
            label: 'Xem chung',
            isActive: pathname === '/watch-together' && !isSearchOpen
        },
        {
            href: user ? '/profile' : `/login?redirect=${encodeURIComponent(pathname)}`,
            icon: User,
            label: 'Tài khoản',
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
                setSearchResults(response.data?.items || []);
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
                className="mobile-bottom-nav-container lg:hidden fixed bottom-8 left-1/2 -translate-x-1/2 z-[100005] w-[90%] max-w-[360px]"
            >
                <div className="relative">
                    {/* Ambient glow behind */}
                    <div className="absolute inset-0 -z-10 bg-black/40 rounded-full blur-2xl pointer-events-none" />

                    <motion.div
                        layout
                        initial={false}
                        animate={{
                            backgroundColor: isMenuOpen ? 'rgba(15, 15, 18, 0.98)' : 'rgba(15, 15, 18, 0.95)',
                            borderColor: isMenuOpen ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                            borderRadius: isMenuOpen ? '32px' : '40px',
                            boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)',
                        }}
                        transition={{ type: 'tween', ease: 'easeOut', duration: 0.25 }}
                        style={{
                            // Backdrop blur is expensive on mobile, using higher opacity background instead
                            transform: 'translateZ(0)',
                        }}
                        className="relative overflow-hidden border border-white/10"
                    >
                        <AnimatePresence initial={false} mode="popLayout">
                            {!isMenuOpen ? (
                                <motion.div
                                    key="collapsed-nav"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.15 }}
                                    className="px-0.5 py-0.5"
                                >
                                    <div className="flex items-center justify-between w-full h-[46px]">
                                        {navItems.map((item, idx) => (
                                            <NavItem 
                                                key={item.label} 
                                                item={item} 
                                                isActive={item.isActive} 
                                                user={user} 
                                                onOpenMenu={() => setIsMenuOpen(true)}
                                            />
                                        ))}
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="expanded-menu"
                                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.97 }}
                                    transition={{ type: 'tween', ease: 'easeOut', duration: 0.2 }}
                                    className="p-4 pb-6"
                                >
                                    <div className="flex justify-between items-center mb-6 px-2">
                                        <span className="text-white/40 text-xs font-bold uppercase tracking-widest">Menu</span>
                                        <button 
                                            onClick={() => setIsMenuOpen(false)}
                                            className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/60"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        {detailedMenuItems.map((item) => {
                                            const Icon = item.icon;
                                            const isActive = item.isActive;

                                            const content = (
                                                <div className={cn(
                                                    "flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all duration-200",
                                                    isActive 
                                                        ? "bg-red-600/10 border-red-500/30 text-white" 
                                                        : "bg-white/5 border-white/5 text-white/60 hover:bg-white/10"
                                                )}>
                                                    <Icon className={cn("w-5 h-5", isActive && "text-red-500")} />
                                                    <span className="text-[11px] font-bold uppercase tracking-wider">{item.label}</span>
                                                </div>
                                            );

                                            return (
                                                <div key={item.label}>
                                                    {item.onClick ? (
                                                        <button onClick={() => { item.onClick!(); setIsMenuOpen(false); }} className="w-full">
                                                            {content}
                                                        </button>
                                                    ) : (
                                                        <NavigationLink href={item.href} onClick={() => setIsMenuOpen(false)} className="block">
                                                            {content}
                                                        </NavigationLink>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>
            </motion.div>

            {/* Mobile Search Modal - Using solid background for better mobile performance */}
            {isSearchOpen && (
                <div className="lg:hidden fixed inset-0 z-[60] bg-zinc-950/98">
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
                                    <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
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

function NavItem({ item, isActive, user, onOpenMenu }: { item: any, isActive: boolean, user: any, onOpenMenu?: () => void }) {
    const Icon = item.icon;
    const isProfile = item.label === 'Tài khoản';

    const content = (
        <motion.div
            whileTap={{ scale: 0.9 }}
            className="relative flex flex-col items-center justify-center w-full h-full gap-0 px-0.5"
        >
            {isActive && (
                <motion.div
                    layoutId="activeTabBg"
                    className="absolute inset-x-0 inset-y-0.5 bg-white/10 rounded-full -z-10"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
            )}
            
            {isProfile && user ? (
                <img
                    src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                    alt="Profile"
                    className={cn(
                        "w-7 h-7 rounded-full object-cover border transition-all duration-300",
                        isActive ? "border-red-600 scale-110" : "border-white/20"
                    )}
                />
            ) : (
                <>
                    <Icon
                        className={cn(
                            "w-4 h-4 transition-all duration-300",
                            isActive ? "text-red-600 scale-105" : "text-white/60"
                        )}
                        strokeWidth={isActive ? 2.5 : 2}
                    />
                    {!isProfile && (
                        <span className={cn(
                            "text-[7.5px] font-bold tracking-tight transition-colors duration-300 whitespace-nowrap",
                            isActive ? "text-white" : "text-white/40"
                        )}>
                            {item.label}
                        </span>
                    )}
                </>
            )}
        </motion.div>
    );

    const className = "flex-1 flex items-center justify-center h-full relative";

    if (item.onClick) {
        return (
            <button key={item.label} onClick={item.onClick} className={className}>
                {content}
            </button>
        );
    }

    return (
        <NavigationLink key={item.label} href={item.href} className={className} showLoading={false}>
            {content}
        </NavigationLink>
    );
}
