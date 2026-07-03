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
    const [isSeriesOpen, setIsSeriesOpen] = useState(false);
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

    // Query for movies matching debounced query
    const { data: moviesResponse, isLoading: isSearchingMovies } = useQuery({
        queryKey: ['movies', 'search-movies', debouncedSearchQuery],
        queryFn: () => apiClient.searchMovies(debouncedSearchQuery, 1, 4),
        enabled: !!debouncedSearchQuery.trim() && isSearchOpen,
        staleTime: 5 * 60 * 1000,
    });

    // Query for actors matching debounced query
    const { data: actorsResponse, isLoading: isSearchingActors } = useQuery({
        queryKey: ['movies', 'search-actors', debouncedSearchQuery],
        queryFn: () => apiClient.searchActors(debouncedSearchQuery, 4),
        enabled: !!debouncedSearchQuery.trim() && isSearchOpen,
        staleTime: 5 * 60 * 1000,
    });

    // Query for companies matching debounced query
    const { data: companiesResponse, isLoading: isSearchingCompanies } = useQuery({
        queryKey: ['movies', 'search-companies', debouncedSearchQuery],
        queryFn: () => apiClient.searchCompanies(debouncedSearchQuery, 4),
        enabled: !!debouncedSearchQuery.trim() && isSearchOpen,
        staleTime: 5 * 60 * 1000,
    });

    const isSearching = isSearchingMovies || isSearchingActors || isSearchingCompanies;

    const searchResults = useMemo(() => {
        return {
            movies: moviesResponse?.success && moviesResponse.data?.items ? moviesResponse.data.items.slice(0, 4) : [],
            actors: actorsResponse?.success && actorsResponse.data?.items ? actorsResponse.data.items : [],
            productionCompanies: companiesResponse?.success && companiesResponse.data?.items ? companiesResponse.data.items : [],
            totals: {
                movies: moviesResponse?.success && typeof moviesResponse.data?.total === 'number' ? moviesResponse.data.total : 0,
                actors: actorsResponse?.success && typeof actorsResponse.data?.total === 'number' ? actorsResponse.data.total : 0,
                productionCompanies: companiesResponse?.success && typeof companiesResponse.data?.total === 'number' ? companiesResponse.data.total : 0,
            }
        };
    }, [moviesResponse, actorsResponse, companiesResponse]);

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

    // Memoize if we have any results
    const hasResults = useMemo(() => {
        return searchResults.movies.length > 0 || searchResults.actors.length > 0 || searchResults.productionCompanies.length > 0;
    }, [searchResults]);

    const activeSectionsCount = useMemo(() => {
        return [
            searchResults.movies.length > 0,
            searchResults.actors.length > 0,
            searchResults.productionCompanies.length > 0
        ].filter(Boolean).length;
    }, [searchResults]);

    const isSingleSection = activeSectionsCount === 1;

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
        { href: '/', label: 'Trang chủ' },
        { href: '/topics', label: 'Chủ đề' },
        { href: '/movies', label: 'Phim' },
        { href: '/cast-crew', label: 'Diễn viên' },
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
                                    <span>Thể loại</span>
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


                            {/* Series Dropdown */}
                            <div className="relative">
                                <button
                                    onClick={() => setIsSeriesOpen(!isSeriesOpen)}
                                    onBlur={() => setTimeout(() => setIsSeriesOpen(false), 150)}
                                    className="flex items-center gap-1 text-sm text-gray-300 hover:text-white transition-colors"
                                >
                                    <span>Series</span>
                                    <ChevronDown className={`w-4 h-4 transition-transform ${isSeriesOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {isSeriesOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-48 bg-black/90 backdrop-blur-md border border-white/10 rounded shadow-xl py-2 z-50">
                                        <div className="flex flex-col px-2">
                                            {[
                                                { name: 'Phim Bộ', slug: 'phim-bo' },
                                                { name: 'Phim Lẻ', slug: 'phim-le' },
                                                { name: 'TV Shows', slug: 'tv-shows' },
                                                { name: 'Hoạt Hình', slug: 'hoat-hinh' }
                                            ].map((type) => (
                                                <NavigationLink
                                                    key={type.slug}
                                                    href={`/series?type=${type.slug}`}
                                                    className="px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded transition-colors"
                                                >
                                                    {type.name}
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
                                    <span>Quốc gia</span>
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
                            <div className="px-2 py-1 flex flex-col gap-1 border-t border-gray-800 mt-1 pt-2">
                                <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-1">Series</span>
                                {[
                                    { name: 'Phim Bộ', slug: 'phim-bo' },
                                    { name: 'Phim Lẻ', slug: 'phim-le' },
                                    { name: 'TV Shows', slug: 'tv-shows' },
                                    { name: 'Hoạt Hình', slug: 'hoat-hinh' }
                                ].map((type) => (
                                    <NavigationLink
                                        key={type.slug}
                                        href={`/series?type=${type.slug}`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="pl-4 py-2 text-sm text-gray-400 hover:text-white"
                                    >
                                        {type.name}
                                    </NavigationLink>
                                ))}
                            </div>
                            <NavigationLink
                                href="/watch-together"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="px-2 py-2 text-sm text-gray-300 hover:text-white"
                            >
                                Xem chung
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
                    <div className="w-full h-full py-6 flex flex-col">
                        <button
                            onClick={closeSearch}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white z-10"
                        >
                            <X className="w-6 h-6" />
                        </button>

                        <div className="w-full max-w-4xl mx-auto pt-12">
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
                                    placeholder="Tìm kiếm phim, diễn viên, nhà sản xuất..."
                                    className="w-full pl-12 pr-12 py-4 bg-[#121214] border-2 border-white/20 rounded-lg text-white text-lg placeholder-zinc-500 focus:outline-none focus:border-white transition-all"
                                />
                            </div>
                        </div>

                        {/* Search Results */}
                        <div className={`${isSingleSection ? 'max-w-4xl' : 'max-w-[1600px]'} mx-auto pt-8 px-4 sm:px-6 lg:px-8 w-full`}>
                            {searchQuery.trim() && (
                                <div className="mt-6">
                                    {isSearching ? (
                                        <div className="flex items-center justify-center py-12">
                                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                                            <span className="ml-3 text-gray-400">Đang tìm kiếm...</span>
                                        </div>
                                    ) : hasResults ? (
                                        <>
                                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
                                                {/* Production Companies */}
                                                {(searchResults.productionCompanies.length > 0 || isSearchingCompanies) && (
                                                    <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-3 border-b border-white/10 pb-8 lg:border-b-0 lg:pb-0 lg:pr-8'}`}>
                                                        <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                            <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                            Nhà sản xuất
                                                            {!isSearchingCompanies && (
                                                                <span className="text-white/50 font-normal text-xs ml-1">({searchResults.productionCompanies.length}/{searchResults.totals.productionCompanies})</span>
                                                            )}
                                                        </h3>
                                                        <div className={`grid gap-6 lg:gap-8 ${isSingleSection ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-2'}`}>
                                                            {isSearchingCompanies ? (
                                                                Array.from({ length: 4 }).map((_, i) => (
                                                                    <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                                                                        <div className="w-16 h-16 lg:w-20 lg:h-20 rounded bg-white/5 shadow-md" />
                                                                        <div className="w-16 h-3 bg-white/10 rounded" />
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                searchResults.productionCompanies.map((company: any) => (
                                                                    <div key={company.id} className="flex flex-col items-center gap-2 cursor-pointer group">
                                                                        <div className="w-16 h-16 lg:w-20 lg:h-20 rounded bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-md group-hover:scale-105 transition-transform">
                                                                            {company.logoUrl ? (
                                                                                <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain p-2" />
                                                                            ) : (
                                                                                <span className="text-black text-2xl font-black uppercase">{company.name.charAt(0)}</span>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-white font-medium text-sm text-center line-clamp-2 group-hover:text-red-500 transition-colors">{company.name}</span>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Movies */}
                                                {(searchResults.movies.length > 0 || isSearchingMovies) && (
                                                    <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-6 border-b border-white/10 py-8 lg:border-y-0 lg:py-0 lg:border-x lg:border-white/10 lg:px-8'}`}>
                                                        <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                            <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                            Phim
                                                            {!isSearchingMovies && (
                                                                <span className="text-white/50 font-normal text-xs ml-1">({searchResults.movies.length}/{searchResults.totals.movies})</span>
                                                            )}
                                                        </h3>
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                                                            {isSearchingMovies ? (
                                                                Array.from({ length: 4 }).map((_, i) => (
                                                                    <div key={i} className="w-full flex flex-col gap-2 animate-pulse">
                                                                        <div className="aspect-[2/3] w-full rounded bg-white/5" />
                                                                        <div className="w-full h-4 bg-white/10 rounded" />
                                                                        <div className="w-[60%] h-3 bg-white/5 rounded" />
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                searchResults.movies.map((movie: any, index: number) => (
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
                                                                ))
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Actors */}
                                                {(searchResults.actors.length > 0 || isSearchingActors) && (
                                                    <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-3 pt-8 lg:pt-0 lg:pl-8'}`}>
                                                        <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                            <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                            Diễn viên
                                                            {!isSearchingActors && (
                                                                <span className="text-white/50 font-normal text-xs ml-1">({searchResults.actors.length}/{searchResults.totals.actors})</span>
                                                            )}
                                                        </h3>
                                                        <div className={`grid gap-6 lg:gap-8 ${isSingleSection ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-2'}`}>
                                                            {isSearchingActors ? (
                                                                Array.from({ length: 4 }).map((_, i) => (
                                                                    <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                                                                        <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white/5 shadow-md" />
                                                                        <div className="w-16 h-3 bg-white/10 rounded" />
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                searchResults.actors.map((actor: any) => (
                                                                    <div key={actor.id} className="flex flex-col items-center gap-2 cursor-pointer group">
                                                                        <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-md group-hover:scale-105 transition-transform">
                                                                            {actor.profileUrl ? (
                                                                                <img src={actor.profileUrl} alt={actor.name} className="w-full h-full object-cover" />
                                                                            ) : (
                                                                                <span className="text-white/50 text-2xl font-bold uppercase">{actor.name.charAt(0)}</span>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-white font-medium text-sm text-center line-clamp-2 group-hover:text-red-500 transition-colors">{actor.name}</span>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            {/* View All Button - Netflix Premium Style */}
                                            <div className="flex justify-center mt-8 pt-6 border-t border-white/[0.08]">
                                                <button
                                                    onClick={() => {
                                                        showLoading('skeleton');
                                                        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                                                        closeSearch();
                                                    }}
                                                    className="group relative w-full max-w-4xl px-8 py-4 flex items-center justify-center gap-3 rounded-lg transition-all duration-300 bg-transparent hover:bg-white border-2 border-white/20 hover:border-white cursor-pointer select-none"
                                                >
                                                    <Search className="w-5 h-5 text-zinc-400 group-hover:text-black transition-colors" />
                                                    <span className="text-white/80 group-hover:text-black text-base font-bold tracking-wider uppercase transition-colors">
                                                        Xem toàn bộ kết quả
                                                    </span>
                                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white/5 group-hover:bg-black/10 transition-all duration-300 group-hover:translate-x-1">
                                                        <ChevronDown className="w-4 h-4 text-zinc-400 group-hover:text-black rotate-[-90deg] transition-colors" />
                                                    </div>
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
