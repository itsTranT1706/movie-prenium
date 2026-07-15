'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '@/features/auth';

interface FooterProps {
    className?: string;
}

/**
 * Footer Component
 * - Premium streaming platform style matching the RoPhim mockup reference.
 * - Dynamic watermark background, Vietnamese links, and animated social triggers.
 */
export default function Footer({ className }: FooterProps) {
    const { isActivated: isPremium } = useAuth();

    // If the user is not premium (free/decoy mode), do not render the premium footer
    if (!isPremium) {
        return null;
    }

    const socialLinks = [
        {
            name: 'Facebook',
            href: '#',
            svg: (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" />
                </svg>
            )
        },
        {
            name: 'Instagram',
            href: '#',
            svg: (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
            )
        },
        {
            name: 'Discord',
            href: '#',
            svg: (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M19.27 4.73A17.7 17.7 0 0014.34 3.3a.07.07 0 00-.08.04 12.3 12.3 0 00-.58 1.21 16.33 16.33 0 00-5.19 0A12.3 12.3 0 007.9 3.34a.07.07 0 00-.08-.04 17.7 17.7 0 00-4.93 1.43.07.07 0 00-.03.03C.25 9.27-.53 13.63.39 17.93a.07.07 0 00.03.05 19.4 19.4 0 005.66 2.97.08.08 0 00.09-.03c.43-.61.8-1.26 1.12-1.94a.07.07 0 00-.04-.1c-.62-.24-1.2-.53-1.75-.87a.07.07 0 01-.01-.11c.12-.1.25-.2.37-.3a.07.07 0 01.08-.01 14.86 14.86 0 0011.3 0 .07.07 0 01.08.01c.12.1.25.2.37.3a.07.07 0 01-.01.11c-.55.34-1.13.63-1.75.87a.07.07 0 00-.04.1c.32.68.69 1.33 1.12 1.94a.08.08 0 00.09-.03 19.4 19.4 0 005.66-2.97.07.07 0 00.03-.05c1.03-5.13-.23-9.45-2.82-13.11a.07.07 0 00-.03-.03zM8.02 14.86c-1.1 0-2-1.02-2-2.27s.88-2.27 2-2.27 2 1.02 2 2.27-.88 2.27-2 2.27zm7.97 0c-1.1 0-2-1.02-2-2.27s.88-2.27 2-2.27 2 1.02 2 2.27-.88 2.27-2 2.27z" />
                </svg>
            )
        }
    ];

    const links = [
        { href: '/about', label: 'Giới thiệu' },
        { href: '/privacy', label: 'Chính sách bảo mật' },
        { href: '/terms', label: 'Điều khoản sử dụng' },
        { href: '/contact', label: 'Liên hệ' },
        { href: '/dmca', label: 'DMCA' }
    ];

    return (
        <footer className={cn("relative bg-black border-t border-zinc-900/40 pt-10 pb-8 mt-12 w-full overflow-hidden", className)}>
            {/* Giant Faint Logo Watermark Graphic in Background */}
            <div className="absolute right-[-10px] sm:right-[8%] md:right-[15%] bottom-[-40px] sm:bottom-[-60px] md:bottom-[-80px] w-[320px] sm:w-[450px] md:w-[680px] pointer-events-none opacity-[0.035] sm:opacity-[0.05] select-none z-0">
                <img 
                    src="/logo-footer.webp" 
                    alt="Watermark Logo" 
                    className="w-full h-auto object-contain"
                    style={{ filter: 'brightness(0) invert(1)' }}
                />
            </div>

            <div className="relative z-10 w-full max-w-[2000px] mx-auto px-6 md:px-12 flex flex-col gap-6">

                {/* 2. Logo & Social links row */}
                <div className="flex flex-col md:flex-row items-center md:items-center justify-center md:justify-start gap-4 md:gap-6 mt-1">
                    {/* Logo (Clean size, no negative margins to prevent overlapping) */}
                    <img 
                        src="/fallback-card.webp" 
                        alt="RoPhim Logo" 
                        className="h-14 md:h-16 w-auto object-contain select-none"
                    />

                    {/* Vertical line divider (hidden on mobile, flex on desktop) */}
                    <div className="hidden md:block w-[1px] h-8 bg-zinc-800/80" />

                    {/* Social links circular buttons */}
                    <div className="flex flex-wrap justify-center gap-2.5">
                        {socialLinks.map((social) => (
                            <a
                                key={social.name}
                                href={social.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.12] border border-white/5 hover:border-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition-all duration-300 hover:scale-110 hover:shadow-[0_0_12px_rgba(255,255,255,0.25)]"
                                title={social.name}
                            >
                                {social.svg}
                            </a>
                        ))}
                    </div>
                </div>

                {/* 3. Navigation Links */}
                <nav className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2.5 text-xs md:text-sm font-medium mt-2">
                    {links.map((link) => (
                        <Link
                            key={link.label}
                            href={link.href}
                            className="text-zinc-400 hover:text-white transition-colors duration-250"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {/* 4. Description Paragraph & Copyright */}
                <div className="flex flex-col gap-3 text-xs leading-relaxed max-w-5xl mt-1 text-center md:text-left">
                    <p className="text-zinc-500 font-normal select-all">
                        PhePhim - Xem phim online chất lượng cao miễn phí Vietsub, thuyết minh, lồng tiếng Full HD. Kho phim mới khổng lồ, phim chiếu rạp, phim bộ, phim lẻ từ nhiều quốc gia như Hàn Quốc, Trung Quốc, Thái Lan, Nhật Bản, Âu Mỹ ... Khám phá nền tảng phim trực tuyến hay nhất {new Date().getFullYear()} chất lượng 4K!
                    </p>
                    <span className="text-zinc-600 font-medium select-none mt-1 block md:inline-block">
                        © {new Date().getFullYear()} PhePhim - Người yêu thích phim ảnh
                    </span>
                </div>

            </div>
        </footer>
    );
}
