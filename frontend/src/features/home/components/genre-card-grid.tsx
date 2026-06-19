'use client';

import Link from 'next/link';
import {
    Flame,
    Ghost,
    Heart,
    Rocket,
    Film,
    Skull,
    Theater,
    ArrowUpRight,
    Swords,
    Popcorn,
    Atom,
    Smile
} from 'lucide-react';

interface Genre {
    id: string;
    name: string;
    count: number;
    bgColor: string;
    curveColor: string;
    icon: React.ReactNode;
}

interface GenreCardGridProps {
    genres?: Genre[];
}

/**
 * Genre Card Grid Component
 * - Compact, tight layout
 * - Shows only 6 featured genres on homepage in 1 row
 */
export default function GenreCardGrid({ genres, showAll = false }: GenreCardGridProps & { showAll?: boolean }) {
    const defaultGenres: Genre[] = [
        { id: 'hanh-dong', name: 'Hành Động', count: 423, bgColor: 'bg-gradient-to-br from-[#ff9a88] to-[#ff6b54]', curveColor: 'bg-[#ff6b54]', icon: <Swords className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'hai-huoc', name: 'Hài Hước', count: 312, bgColor: 'bg-gradient-to-br from-[#fcd34d] to-[#fbbf24]', curveColor: 'bg-[#fbbf24]', icon: <Popcorn className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'kinh-di', name: 'Kinh Dị', count: 198, bgColor: 'bg-gradient-to-br from-[#a1a1aa] to-[#71717a]', curveColor: 'bg-[#71717a]', icon: <Skull className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'tinh-cam', name: 'Tình Cảm', count: 267, bgColor: 'bg-gradient-to-br from-[#f9a8d4] to-[#f472b6]', curveColor: 'bg-[#f472b6]', icon: <Heart className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'vien-tuong', name: 'Viễn Tưởng', count: 156, bgColor: 'bg-gradient-to-br from-[#6ee7b7] to-[#34d399]', curveColor: 'bg-[#34d399]', icon: <Atom className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'phieu-luu', name: 'Phiêu Lưu', count: 534, bgColor: 'bg-gradient-to-br from-[#c4b5fd] to-[#a78bfa]', curveColor: 'bg-[#a78bfa]', icon: <Rocket className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'tam-ly', name: 'Tâm Lý', count: 245, bgColor: 'bg-gradient-to-br from-[#cbd5e1] to-[#94a3b8]', curveColor: 'bg-[#94a3b8]', icon: <Ghost className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'chinh-kich', name: 'Chính Kịch', count: 389, bgColor: 'bg-gradient-to-br from-[#c7d2fe] to-[#818cf8]', curveColor: 'bg-[#818cf8]', icon: <Theater className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'co-trang', name: 'Cổ Trang', count: 178, bgColor: 'bg-gradient-to-br from-[#fde047] to-[#eab308]', curveColor: 'bg-[#eab308]', icon: <Theater className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'chien-tranh', name: 'Chiến Tranh', count: 134, bgColor: 'bg-gradient-to-br from-[#9ca3af] to-[#6b7280]', curveColor: 'bg-[#6b7280]', icon: <Flame className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'tai-lieu', name: 'Tài Liệu', count: 89, bgColor: 'bg-gradient-to-br from-[#5eead4] to-[#14b8a6]', curveColor: 'bg-[#14b8a6]', icon: <Film className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'bi-an', name: 'Bí Ẩn', count: 201, bgColor: 'bg-gradient-to-br from-[#d8b4fe] to-[#c084fc]', curveColor: 'bg-[#c084fc]', icon: <Ghost className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'the-thao', name: 'Thể Thao', count: 112, bgColor: 'bg-gradient-to-br from-[#fca5a5] to-[#f87171]', curveColor: 'bg-[#f87171]', icon: <Flame className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'am-nhac', name: 'Âm Nhạc', count: 145, bgColor: 'bg-gradient-to-br from-[#fbcfe8] to-[#ec4899]', curveColor: 'bg-[#ec4899]', icon: <Heart className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'gia-dinh', name: 'Gia Đình', count: 223, bgColor: 'bg-gradient-to-br from-[#93c5fd] to-[#3b82f6]', curveColor: 'bg-[#3b82f6]', icon: <Smile className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'hoc-duong', name: 'Học Đường', count: 167, bgColor: 'bg-gradient-to-br from-[#67e8f9] to-[#06b6d4]', curveColor: 'bg-[#06b6d4]', icon: <Film className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'hinh-su', name: 'Hình Sự', count: 189, bgColor: 'bg-gradient-to-br from-[#f87171] to-[#ef4444]', curveColor: 'bg-[#ef4444]', icon: <Skull className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'vo-thuat', name: 'Võ Thuật', count: 156, bgColor: 'bg-gradient-to-br from-[#fb923c] to-[#ea580c]', curveColor: 'bg-[#ea580c]', icon: <Swords className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'khoa-hoc', name: 'Khoa Học', count: 98, bgColor: 'bg-gradient-to-br from-[#7dd3fc] to-[#0ea5e9]', curveColor: 'bg-[#0ea5e9]', icon: <Atom className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'than-thoai', name: 'Thần Thoại', count: 134, bgColor: 'bg-gradient-to-br from-[#f0abfc] to-[#d946ef]', curveColor: 'bg-[#d946ef]', icon: <Theater className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
        { id: 'kinh-dien', name: 'Kinh Điển', count: 267, bgColor: 'bg-gradient-to-br from-[#fdba74] to-[#f97316]', curveColor: 'bg-[#f97316]', icon: <Film className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" /> },
    ];

    const allGenres = genres || defaultGenres;
    // We handle the slicing directly in the render blocks below to allow different amounts for mobile vs desktop

    return (
        <section className="relative pt-6 lg:pt-8 pb-4 lg:pb-5">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                {/* Header */}
                <div className="flex justify-start items-center mb-4 md:mb-5">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg leading-tight">
                        {showAll ? 'Tất Cả Thể Loại' : 'Chủ Đề Bạn Quan Tâm'}
                    </h2>
                </div>

                {/* Mobile: Horizontal Scroll (only on homepage) */}
                {!showAll && (
                    <div className="lg:hidden -mx-4">
                        <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2 snap-x snap-mandatory">
                            {allGenres.slice(0, 6).map((genre) => (
                                <GenreCard key={genre.id} genre={genre} mobile />
                            ))}
                        </div>
                    </div>
                )}

                {/* Desktop: Grid - Fluid layout */}
                <div className={`hidden lg:grid gap-3 xl:gap-4 ${showAll
                    ? 'grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'
                    : 'grid-cols-6'
                    }`}>
                    {(showAll ? allGenres : allGenres.slice(0, 6)).map((genre) => (
                        <GenreCard
                            key={genre.id}
                            genre={genre}
                        />
                    ))}
                </div>

                {/* Mobile/Tablet: Grid (only on all genres page) */}
                {showAll && (
                    <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {allGenres.map((genre) => (
                            <GenreCard key={genre.id} genre={genre} />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

function GenreCard({ genre, mobile = false, className = '' }: { genre: Genre; mobile?: boolean; className?: string }) {
    return (
        <Link
            href={`/genre/${genre.id}`}
            className={`block group ${mobile ? 'flex-shrink-0 w-[260px] snap-start' : 'w-auto'} ${className}`}
        >
            <div className={`relative rounded-[32px] ${genre.bgColor || 'bg-[#ffad99]'} ${mobile ? 'h-[140px]' : 'h-[150px]'} p-5 sm:p-6 overflow-hidden flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-1`}>
                
                {/* Background decorative swirls (Crisp CSS borders) */}
                <div className="absolute w-[160px] h-[70px] border-[1.5px] border-white/40 rounded-[100%] -bottom-6 right-2 -rotate-[15deg] pointer-events-none" />
                <div className="absolute w-[190px] h-[80px] border-[1.5px] border-white/40 rounded-[100%] -bottom-8 right-6 -rotate-6 pointer-events-none" />
                <div className="absolute w-[140px] h-[60px] border-[1.5px] border-white/40 rounded-[100%] -bottom-4 right-10 -rotate-[12deg] pointer-events-none" />

                {/* Top content */}
                <div className="relative z-10 flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        {/* Glassmorphic premium icon container */}
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[18px] bg-gradient-to-br from-white/60 to-white/10 backdrop-blur-xl flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.05),inset_0_1px_1px_rgba(255,255,255,0.8)] border border-white/40 text-black/90">
                            {genre.icon}
                        </div>
                        <div>
                            <h3 className="font-bold text-base sm:text-lg text-black/90 leading-tight line-clamp-1">{genre.name}</h3>
                            <p className="text-[10px] sm:text-xs font-semibold text-black/60 uppercase tracking-wider">{genre.count} phim</p>
                        </div>
                    </div>
                </div>

                {/* Bottom Right Cutout System - Assuming page bg is #0a0a0a */}
                <div className="absolute bottom-0 right-0 w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] bg-[#0a0a0a] rounded-tl-[24px] flex items-end justify-end p-1.5 sm:p-2 z-20">
                    
                    {/* Top Inner Curve */}
                    <div className="absolute -top-4 right-0 w-4 h-4 bg-[#0a0a0a]">
                        <div className={`w-full h-full ${genre.curveColor || 'bg-[#ffad99]'} rounded-br-[16px]`} />
                    </div>

                    {/* Left Inner Curve */}
                    <div className="absolute bottom-0 -left-4 w-4 h-4 bg-[#0a0a0a]">
                        <div className={`w-full h-full ${genre.curveColor || 'bg-[#ffad99]'} rounded-br-[16px]`} />
                    </div>

                    {/* Circular Action Button */}
                    <div className="w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] bg-[#111111] group-hover:bg-[#1a1a1a] transition-colors rounded-full flex items-center justify-center shadow-xl border border-white/5 relative overflow-hidden cursor-pointer">
                        <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform relative z-10" />
                    </div>
                </div>
            </div>
        </Link>
    );
}
