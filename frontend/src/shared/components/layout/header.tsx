'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Search, ChevronDown, User, Heart, Play, LogOut, Menu, X, Bell, History, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { NavigationLink } from '@/shared/components/ui';
import { useLoading } from '@/shared/contexts';
import { NewBadge } from '@/shared/components/ui/new-badge';
import { GENRES, COUNTRIES } from '@/shared/constants/filter-options';
import { motion, AnimatePresence } from 'framer-motion';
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
import { HeaderSearchModal } from './header-search-modal';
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

    const [isScrolled, setIsScrolled] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isGenresOpen, setIsGenresOpen] = useState(false);
    const [isSeriesOpen, setIsSeriesOpen] = useState(false);
    const [isCountriesOpen, setIsCountriesOpen] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);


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
        { href: '/movies', label: 'Duyệt tìm' },
        { href: '/exclusive', label: 'Đặc quyền' },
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
                                src="/logo-phephim-remake.webp"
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
                                                { name: 'Hoạt Hình', slug: 'hoat-hinh' },
                                                { name: 'Chiếu Rạp', slug: 'phim-chieu-rap' }
                                            ].map((type) => (
                                                <NavigationLink
                                                    key={type.slug}
                                                    href={`/series/${type.slug}/page/1`}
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

                            {/* Release schedule */}
                            <NavigationLink
                                href="/lich-chieu"
                                className={`p-2 transition-colors ${pathname === '/lich-chieu' ? 'text-white' : 'text-gray-300 hover:text-white'}`}
                                aria-label="Lịch chiếu"
                                title="Lịch chiếu"
                            >
                                <CalendarDays className="w-5 h-5" />
                            </NavigationLink>

                            {/* PheReviews Experience Entry */}
                            <Link
                                href="/reviews"
                                className="hidden xl:flex items-center gap-1 px-6 py-2 border-x border-white/10 hover:bg-white/[0.03] transition-all group"
                            >
                                <div className="w-12 h-12 overflow-hidden flex items-center justify-center group-hover:scale-110 transition-all">
                                    <img src="/phereviewslogo.webp" alt="PheReviews Logo" className="w-full h-full object-cover" />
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
                                    { name: 'Hoạt Hình', slug: 'hoat-hinh' },
                                    { name: 'Chiếu Rạp', slug: 'phim-chieu-rap' }
                                ].map((type) => (
                                    <NavigationLink
                                        key={type.slug}
                                        href={`/series/${type.slug}/page/1`}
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
            <HeaderSearchModal
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
            />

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
