'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Search, ChevronDown, User, Heart, Play, LogOut, Menu, X, Loader2, Bell, Layers, History } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';
import MovieCard from '@/shared/components/ui/movie-card';
import { NavigationLink } from '@/shared/components/ui';
import { useLoading } from '@/shared/contexts';
import { NewBadge } from '@/shared/components/ui/new-badge';
import { GENRES, COUNTRIES } from '@/shared/constants/filter-options';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';

import { NotificationBell } from '@/features/notification';
/**
 * Premium Header Component
 * - Fixed, transparent at top
 * - Compact, cinema-style
 * - Smooth scroll transition
 */
export default function Header() {
    const router = useRouter();
    const pathname = usePathname();
    const { user, logout, isActivated: isPremium } = useAuth();
    const { showLoading } = useLoading();

    // --- All state hooks must be declared before any conditional return ---
    const [isScrolled, setIsScrolled] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isGenresOpen, setIsGenresOpen] = useState(false);
    const [isCountriesOpen, setIsCountriesOpen] = useState(false);

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const [searchHistory, setSearchHistory] = useState<string[]>([]);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const MAX_VISIBLE_RESULTS = 4;
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Load search history from localStorage on mount
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const history = JSON.parse(localStorage.getItem('phephim_search_history') || '[]');
            setSearchHistory(history);
        }
    }, []);

    // Save search query helper
    const saveSearchQuery = useCallback((query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        setSearchHistory((prev) => {
            const filtered = prev.filter((q) => q !== trimmed);
            const newHistory = [trimmed, ...filtered].slice(0, 8);
            localStorage.setItem('phephim_search_history', JSON.stringify(newHistory));
            return newHistory;
        });
    }, []);

    // Debounce search query input
    useEffect(() => {
        if (!searchQuery.trim()) {
            setDebouncedSearchQuery('');
            return;
        }
        const timeoutId = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 500); // 500ms debounce
        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Query for movies matching debounced search query
    const { data: searchResultsResponse, isLoading: isSearching } = useQuery({
        queryKey: ['movies', 'search', debouncedSearchQuery],
        queryFn: () => apiClient.searchMovies(debouncedSearchQuery),
        enabled: !!debouncedSearchQuery.trim() && isSearchOpen,
    });

    const searchResults = searchResultsResponse?.success && searchResultsResponse.data ? searchResultsResponse.data : [];

    // Focus search input when modal opens
    useEffect(() => {
        if (isSearchOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isSearchOpen]);

    // Close search on ESC key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isSearchOpen) {
                setIsSearchOpen(false);
                setSearchQuery('');
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSearchOpen]);

    // Close search modal - memoized to prevent recreation
    const closeSearch = useCallback(() => {
        setIsSearchOpen(false);
        setSearchQuery('');
    }, []);

    // Memoize visible results to prevent recalculation
    const visibleResults = useMemo(() =>
        searchResults.slice(0, MAX_VISIBLE_RESULTS),
        [searchResults]
    );

    // Hide header if the user is not premium (or during auth check)
    // ⚠️ This return must come AFTER all hooks above — Rules of Hooks
    if (!isPremium) {
        return null;
    }

    // Close search and navigate to movie
    const handleMovieClick = (movie: Movie) => {
        setIsSearchOpen(false);
        setSearchQuery('');

        // Use the centralized utility to get the correct URL ID
        const identifier = getWatchUrlId(movie as any) || movie.slug || movie.id;
        router.push(`/movies/${identifier}`);
    };

    const handleLogout = () => {
        setShowLogoutConfirm(true);
        setIsUserMenuOpen(false);
    };

    const confirmLogout = () => {
        logout();
        toast.info('Bạn đã đăng xuất');
        setShowLogoutConfirm(false);
        router.push('/');
    };

    const navLinks = [
        { href: '/', label: 'Home' },
        { href: '/topics', label: 'Topics' },
        { href: '/movies', label: 'Movies' },
        { href: '/series', label: 'Series' },
    ];

    return (
        <>
            <header
                className={`hidden lg:block fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled
                    ? 'bg-black/95 backdrop-blur-sm'
                    : 'bg-gradient-to-b from-black/90 to-transparent'
                    }`}
            >
                <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-14 lg:h-16">
                        {/* Logo */}
                        <NavigationLink href="/" loadingType="fade" className="flex items-center mr-6 lg:mr-12">
                            <img
                                src="/logo-phephim-remake.png"
                                alt="PhePhim Logo"
                                className="h-12 lg:h-[60px] w-auto object-contain scale-[1.5] lg:scale-[1.8] origin-left"
                            />
                        </NavigationLink>

                        {/* Navigation - Desktop */}
                        <nav className="hidden lg:flex items-center gap-6">
                            {navLinks.map((link) => (
                                <NavigationLink
                                    key={link.href}
                                    href={link.href}
                                    className="text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    {link.label}
                                </NavigationLink>
                            ))}

                            {/* Genres Dropdown */}
                            <div className="relative">
                                <button
                                    onClick={() => setIsGenresOpen(!isGenresOpen)}
                                    onBlur={() => setTimeout(() => setIsGenresOpen(false), 150)}
                                    className="flex items-center gap-1 text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    <span>Genres</span>
                                    <ChevronDown className={`w-4 h-4 transition-transform ${isGenresOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {isGenresOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-56 bg-black/90 backdrop-blur-md border border-white/10 rounded shadow-xl py-2 z-50">
                                        <div className="grid grid-cols-2 gap-1 px-2">
                                            {GENRES.map((genre) => (
                                                <NavigationLink
                                                    key={genre.slug}
                                                    href={`/genre/${genre.slug}`}
                                                    className="px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded transition-colors"
                                                >
                                                    {genre.name}
                                                </NavigationLink>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Countries Dropdown */}
                            <div className="relative">
                                <button
                                    onClick={() => setIsCountriesOpen(!isCountriesOpen)}
                                    onBlur={() => setTimeout(() => setIsCountriesOpen(false), 150)}
                                    className="flex items-center gap-1 text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    <span>Countries</span>
                                    <ChevronDown className={`w-4 h-4 transition-transform ${isCountriesOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {isCountriesOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-96 bg-black/90 backdrop-blur-md border border-white/10 rounded shadow-xl py-2 z-50">
                                        <div className="grid grid-cols-3 gap-1 px-2">
                                            {COUNTRIES.map((country) => (
                                                <NavigationLink
                                                    key={country.slug}
                                                    href={`/country/${country.slug}`}
                                                    className="px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded transition-colors text-center break-words"
                                                >
                                                    {country.name}
                                                </NavigationLink>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <NavigationLink
                                href="/watch-together"
                                className="text-sm text-gray-300 hover:text-white transition-colors flex items-center"
                            >
                                Watch Together
                                <NewBadge />
                            </NavigationLink>
                        </nav>

                        {/* Right Actions */}
                        <div className="flex items-center gap-2">
                            {/* Search */}
                            <button
                                onClick={() => setIsSearchOpen(true)}
                                className="p-2 text-gray-300 hover:text-white transition-colors"
                                aria-label="Search"
                            >
                                <Search className="w-5 h-5" />
                            </button>

                            {/* PheReviews Experience Entry */}
                            <Link
                                href="/reviews"
                                className="hidden xl:flex items-center gap-1 px-6 py-2 border-x border-white/10 hover:bg-white/[0.03] transition-all group"
                            >
                                <div className="w-12 h-12 overflow-hidden flex items-center justify-center group-hover:scale-110 transition-all">
                                    <img src="/phereviewslogo.png" alt="PheReviews Logo" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex flex-col text-left">
                                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-none mb-1">Trải nghiệm</span>
                                    <span className="text-sm font-black text-white uppercase tracking-tighter leading-none">PheReviews</span>
                                </div>
                            </Link>

                            {/* Notifications */}
                            <NotificationBell />

                            {/* User Menu or Login Button */}
                            {user ? (
                                <div className="relative group">
                                    <button
                                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                        onBlur={() => setTimeout(() => setIsUserMenuOpen(false), 200)}
                                        className="relative rounded-full transition-transform active:scale-95 outline-none"
                                    >
                                        <div className="w-9 h-9 rounded-full border border-white/10 overflow-hidden relative shadow-sm group-hover:border-white/50 transition-all ring-2 ring-transparent group-hover:ring-white/10">
                                            <Image
                                                src={user.avatar || `https://i.pravatar.cc/150?u=${user.id}`}
                                                alt={user.name || 'User avatar'}
                                                fill
                                                className="object-cover"
                                                sizes="36px"
                                                unoptimized
                                            />
                                        </div>
                                        {/* Status Indicator (Online/AI feel) */}
                                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-black rounded-full" />
                                    </button>

                                    {isUserMenuOpen && (
                                        <div className="absolute top-full right-0 mt-2 w-64 z-50 animate-in fade-in slide-in-from-top-1 duration-200">
                                            <div className="bg-black border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden rounded-none flex flex-col">
                                                {/* User Header */}
                                                <div className="px-4 py-4 border-b border-white/10 bg-[#0a0a0a]">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-none overflow-hidden relative border border-white/10 bg-zinc-900 flex-shrink-0">
                                                            <Image
                                                                src={user.avatar || `https://i.pravatar.cc/150?u=${user.id}`}
                                                                alt=""
                                                                fill
                                                                className="object-cover"
                                                                unoptimized
                                                            />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-black text-white truncate uppercase tracking-widest">{user.name || 'Thành viên'}</p>
                                                            <p className="text-[10px] text-gray-500 truncate tracking-wide mt-0.5">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Menu Items */}
                                                <div className="flex flex-col bg-black divide-y divide-white/5">
                                                    <NavigationLink href="/profile" className="flex items-center gap-3 px-4 py-3.5 text-sm text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-colors group/item">
                                                        <User className="w-4 h-4 text-gray-500 group-hover/item:text-white transition-colors" />
                                                        <span className="font-medium tracking-wide">Hồ sơ cá nhân</span>
                                                    </NavigationLink>
                                                    <NavigationLink href="/profile?tab=favorites" className="flex items-center gap-3 px-4 py-3.5 text-sm text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-colors group/item">
                                                        <Heart className="w-4 h-4 text-gray-500 group-hover/item:text-white transition-colors" />
                                                        <span className="font-medium tracking-wide">Danh sách của tôi</span>
                                                    </NavigationLink>
                                                    <NavigationLink href="/profile?tab=continue-watching" className="flex items-center gap-3 px-4 py-3.5 text-sm text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-colors group/item">
                                                        <Play className="w-4 h-4 text-gray-500 group-hover/item:text-white transition-colors" />
                                                        <span className="font-medium tracking-wide">Đang xem dở</span>
                                                    </NavigationLink>
                                                </div>

                                                {/* Logout */}
                                                <div className="border-t border-white/10 bg-[#050505]">
                                                    <button
                                                        onClick={handleLogout}
                                                        className="flex items-center gap-3 w-full px-4 py-4 text-[11px] font-black text-zinc-500 hover:text-white hover:bg-red-600 transition-all uppercase tracking-[0.2em] group/logout"
                                                    >
                                                        <LogOut className="w-4 h-4 group-hover/logout:text-white transition-colors" />
                                                        <span>Đăng xuất</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <NavigationLink
                                    href={`/login?redirect=${encodeURIComponent(pathname)}`}
                                    className="flex items-center"
                                >
                                    <div className={`px-4 py-1.5 rounded transition-all duration-500 ${isScrolled
                                            ? 'bg-white text-black shadow-lg'
                                            : 'bg-white/10 text-white/70 border border-white/10 backdrop-blur-md hover:bg-white/20 hover:text-white'
                                        }`}>
                                        <span className="text-sm font-medium">
                                            Đăng nhập
                                        </span>
                                    </div>
                                </NavigationLink>
                            )}

                            {/* Mobile Menu */}
                            <button
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                                className="lg:hidden p-2 text-gray-300 hover:text-white"
                            >
                                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {isMobileMenuOpen && (
                    <div className="lg:hidden bg-black/95 border-t border-gray-800">
                        <nav className="container py-3 flex flex-col gap-1">
                            {navLinks.map((link) => (
                                <NavigationLink
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="px-2 py-2 text-sm text-gray-300 hover:text-white"
                                >
                                    {link.label}
                                </NavigationLink>
                            ))}
                            <NavigationLink
                                href="/watch-together"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="px-2 py-2 text-sm text-gray-300 hover:text-white"
                            >
                                Watch Together
                            </NavigationLink>
                        </nav>
                    </div>
                )}
            </header>

            {/* Search Modal */}
            {isSearchOpen && (
                <div
                    ref={searchContainerRef}
                    className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-2xl overflow-y-auto"
                >
                    {/* Cinematic Background Elements (Option 1) */}
                    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                        <div
                            className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-white/5 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDuration: '8s' }}
                        />
                        <div
                            className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-slate-500/5 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDuration: '10s' }}
                        />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-white/[0.02] blur-[150px] rounded-full" />
                    </div>
                    <div className="container py-6">
                        <button
                            onClick={closeSearch}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white z-10"
                        >
                            <X className="w-6 h-6" />
                        </button>

                        <div className="max-w-4xl mx-auto pt-12">
                            {/* Search Input */}
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                {isSearching && (
                                    <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 animate-spin" />
                                )}
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Tìm kiếm phim, series... (Ví dụ: Ngôi trường xác sống)"
                                    className="w-full pl-12 pr-12 py-4 bg-gray-900/50 border border-white/10 rounded-xl text-white text-lg placeholder-gray-500 focus:outline-none focus:border-white transition-all focus:shadow-[0_0_20px_rgba(255,255,255,0.05)]"
                                />
                            </div>

                            {/* Search Results */}
                            {searchQuery.trim() && (
                                <div className="mt-6">
                                    {isSearching ? (
                                        <div className="flex items-center justify-center py-12">
                                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                                            <span className="ml-3 text-gray-400">Đang tìm kiếm...</span>
                                        </div>
                                    ) : searchResults.length > 0 ? (
                                        <>
                                            <p className="text-gray-400 text-sm mb-4">
                                                Tìm thấy {searchResults.length} kết quả
                                                {MAX_VISIBLE_RESULTS < searchResults.length && (
                                                    <span className="text-gray-600"> • Hiển thị {visibleResults.length}/{searchResults.length}</span>
                                                )}
                                            </p>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
                                                {visibleResults.map((movie, index) => (
                                                    <div
                                                        key={movie.id || movie.slug}
                                                        onClick={() => {
                                                            setIsSearchOpen(false);
                                                            showLoading('fade');
                                                            const identifier = getWatchUrlId(movie as any) || movie.slug || movie.id;
                                                            router.push(`/movies/${identifier}`);
                                                        }}
                                                        className="w-full cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform duration-200"
                                                    >
                                                        <MovieCard
                                                            movie={{
                                                                id: movie.id,
                                                                externalId: movie.externalId,
                                                                title: movie.title,
                                                                posterUrl: movie.posterUrl,
                                                                backdropUrl: movie.backdropUrl,
                                                                trailerUrl: movie.trailerUrl,
                                                                rating: movie.rating,
                                                                year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : undefined,
                                                                quality: movie.quality,
                                                                genres: movie.genres,
                                                                lang: movie.lang,
                                                                episodeCurrent: movie.episodeCurrent,
                                                                originalTitle: movie.originalTitle,
                                                                mediaType: movie.mediaType,
                                                                ageRating: movie.ageRating,
                                                            }}
                                                            enablePreview={false}
                                                            priority={index < 4}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                            {/* View All Button - Netflix Premium Style */}
                                            <div className="flex justify-center mt-8 pt-6 border-t border-white/[0.08]">
                                                <button
                                                    onClick={() => {
                                                        showLoading('skeleton');
                                                        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                                                        closeSearch();
                                                    }}
                                                    className="group relative w-full px-6 py-4 overflow-hidden rounded-xl transition-all duration-500 hover:scale-[1.01] active:scale-[0.99] shadow-2xl shadow-black/50 hover:shadow-white/5 cursor-pointer"
                                                >
                                                    {/* Base gradient background - Premium Neutral Silver/White */}
                                                    <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 opacity-90 group-hover:opacity-100 transition-opacity duration-500 border border-white/10" />

                                                    {/* Glow effect on hover */}
                                                    <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.03] transition-colors duration-500" />

                                                    {/* Animated shine line */}
                                                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />

                                                    {/* Content Container */}
                                                    <div className="relative flex items-center justify-center gap-3">
                                                        <Search className="w-5 h-5 text-white/50 group-hover:text-white transition-colors" />
                                                        <span className="text-white/80 group-hover:text-white text-base font-bold tracking-wider uppercase drop-shadow-sm transition-colors">
                                                            Xem toàn bộ kết quả
                                                        </span>
                                                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white/5 group-hover:bg-white/10 transition-all duration-300 group-hover:translate-x-1">
                                                            <ChevronDown className="w-4 h-4 text-white rotate-[-90deg]" />
                                                        </div>
                                                    </div>

                                                    {/* Subtle border overlay */}
                                                    <div className="absolute inset-0 rounded-xl border border-white/10 group-hover:border-white/20 pointer-events-none transition-colors" />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center py-12">
                                            <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                            <p className="text-gray-400">
                                                Không tìm thấy kết quả cho &quot;{searchQuery}&quot;
                                            </p>
                                            <p className="text-gray-600 text-sm mt-2">
                                                Thử tìm kiếm với từ khóa khác
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Search tips when empty */}
                            {!searchQuery.trim() && (
                                <div className="mt-8 text-center">
                                    <p className="text-gray-500 text-sm">
                                        Gợi ý: Tìm kiếm theo tên phim tiếng Việt hoặc tiếng Anh
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                                        {['Hành động', 'Tình cảm', 'Kinh dị', 'Hoạt hình'].map((tag) => (
                                            <button
                                                key={tag}
                                                onClick={() => setSearchQuery(tag)}
                                                className="px-3 py-1.5 bg-gray-800 text-gray-400 text-sm rounded-full hover:bg-gray-700 hover:text-white transition-colors"
                                            >
                                                {tag}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Premium Logout Confirmation Dialog for Header using shared components */}
            <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
                <DialogContent className="max-w-md p-8" hideCloseButton>
                    <DialogHeader className="text-left mb-10">
                        <DialogTitle className="mb-3 text-2xl font-bold">Đăng xuất</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không? Trải nghiệm xem phim của bạn sẽ bị gián đoạn.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex items-center justify-end gap-4">
                        <Button
                            variant="ghost"
                            rounded="none"
                            onClick={() => setShowLogoutConfirm(false)}
                            className="text-white/40 hover:text-white px-6 h-12 font-bold transition-all"
                        >
                            Hủy
                        </Button>
                        <Button
                            variant="default"
                            rounded="none"
                            onClick={confirmLogout}
                            className="px-10 h-12 bg-white text-black font-black rounded-none hover:bg-zinc-200 transition-all active:scale-[0.98] flex items-center gap-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Đăng xuất
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
