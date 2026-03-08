'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Play, Heart, AlertCircle, ChevronRight, Loader2, Check } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui';
import { useAuth, useRequireAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { toast } from 'sonner';

// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/effect-fade';

interface AnimeMovie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    description: string;
    posterUrl: string;
    backdropUrl: string;
    logoUrl?: string;
    year: number;
    rating: number;
    ageRating: string;
    quality: string;
    episodeCurrent?: string;
    duration?: number;
    genres?: string[];
}

interface AnimeShowcaseSectionProps {
    movies: AnimeMovie[];
}

function FavoriteButton({ movie, favoriteIds }: { movie: AnimeMovie; favoriteIds: Set<string> }) {
    const movieId = movie.externalId || movie.id;

    // Use the shared hook
    const { isFavorite, isLoadingFavorite, toggleFavorite, setIsFavorite } = useFavorite(movieId, {
        movieData: {
            title: movie.title,
            originalTitle: movie.title,
            mediaType: 'movie',
            description: movie.description,
            posterUrl: movie.posterUrl,
            backdropUrl: movie.backdropUrl,
            releaseDate: movie.year ? new Date(`${movie.year}-01-01`).toISOString() : undefined,
            duration: movie.duration,
            rating: movie.rating,
            genres: movie.genres || []
        }
    });

    // Sync when favoriteIds changes (e.g. after initial fetch completes from parent AnimeShowcaseSection)
    useEffect(() => {
        setIsFavorite(favoriteIds.has(movieId));
    }, [favoriteIds, movieId, setIsFavorite]);

    return (
        <button
            onClick={toggleFavorite}
            disabled={isLoadingFavorite}
            className="flex items-center justify-center w-12 h-12 hover:bg-[#3d3d3d] text-[#b3b3b3] hover:text-white transition-colors border-r border-white/10"
            aria-label={isFavorite ? "Bỏ yêu thích" : "Thêm vào danh sách yêu thích"}
        >
            {isLoadingFavorite ? (
                <Loader2 className="w-5 h-5 animate-spin" />
            ) : isFavorite ? (
                <Check className="w-5 h-5 text-white" />
            ) : (
                <Heart className="w-5 h-5" />
            )}
        </button>
    );
}


export default function AnimeShowcaseSection({ movies = [] }: AnimeShowcaseSectionProps) {
    const { isAuthenticated } = useAuth();
    const [activeIndex, setActiveIndex] = useState(0);
    const mainSwiperRef = useRef<SwiperType | null>(null);
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

    // Fetch favorites ONCE for the whole section — avoids N API calls (one per FavoriteButton)
    useEffect(() => {
        if (!isAuthenticated) return;
        apiClient.getFavorites().then((response) => {
            const data = (response as any)?.data || response;
            const list = Array.isArray(data) ? data : [];
            const ids = new Set<string>(
                list.flatMap((fav: any) => [
                    fav.movieId,
                    fav.movie?.id,
                    fav.movie?.externalId,
                ].filter(Boolean))
            );
            setFavoriteIds(ids);
        }).catch(() => {/* silent */ });
    }, [isAuthenticated]);


    if (!movies || movies.length === 0) return null;

    // Helper to extract numeric episode from string like "Tập 8"
    const getEpisodeNumber = (epStr?: string) => {
        if (!epStr) return null;
        const match = epStr.match(/\d+/);
        return match ? `Tập ${match[0]}` : epStr;
    };

    return (
        <section className="py-4 lg:py-6">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase flex items-center gap-3">
                        <span className="w-1.5 h-6 md:h-8 bg-red-600 rounded-sm"></span>
                        Kho Tàng Anime Mới Nhất
                        <Link
                            href="/movies/filter?type=hoat-hinh"
                            className="group flex items-center justify-center gap-1 md:gap-1.5 px-2 md:px-2.5 py-1.5 md:py-2 rounded-[24px] border border-gray-600 text-gray-400 hover:border-white hover:text-white transition-all duration-300 ml-2 md:ml-4 max-w-fit"
                        >
                            <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest mt-0.5 whitespace-nowrap overflow-hidden max-w-0 opacity-0 group-hover:max-w-xs group-hover:opacity-100 group-hover:px-1 transition-all duration-300">XEM TẤT CẢ</span>
                            <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4 group-hover:translate-x-0.5 transition-transform" />
                        </Link>
                    </h2>
                </div>

                {/* Main Showcase Area with overlaps */}
                <div className="relative mb-12 mt-2">

                    {/* Carousel Container */}
                    <div className="relative w-full h-[600px] md:h-[500px] lg:h-[650px] rounded-2xl overflow-hidden bg-[#1c1c24] md:bg-[#141414] shadow-2xl ring-1 ring-white/5 md:ring-0">

                        <Swiper
                            modules={[Autoplay, EffectFade]}
                            effect="fade"
                            fadeEffect={{ crossFade: true }}
                            onSwiper={(swiper) => { mainSwiperRef.current = swiper; }}
                            onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
                            slidesPerView={1}
                            speed={800}
                            grabCursor
                            autoplay={{
                                delay: 6000,
                                disableOnInteraction: true,
                                pauseOnMouseEnter: true,
                            }}
                            className="w-full h-full"
                        >
                            {movies.map((movie, idx) => (
                                <SwiperSlide key={movie.id}>
                                    <div className="relative w-full h-full">
                                        {/* Background Backdrop */}
                                        <div className="absolute inset-x-0 top-0 h-[60%] md:inset-y-0 md:inset-x-0 md:h-full">
                                            <img
                                                src={movie.backdropUrl}
                                                alt={movie.title}
                                                className="w-full h-full object-cover object-top md:object-right-top"
                                                loading={idx === 0 ? "eager" : "lazy"}
                                                draggable={false}
                                            />
                                            {/* Mobile bottom fade within the image area */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-[#1c1c24] via-[#1c1c24]/50 to-transparent md:hidden z-10" />
                                        </div>

                                        {/* Halftone Dot Shading Layer (Desktop) */}
                                        <div
                                            className="hidden md:block absolute inset-y-0 right-0 w-full md:w-3/4 pointer-events-none mix-blend-overlay z-0 opacity-100"
                                            style={{
                                                backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                                                backgroundSize: '4px 4px, 4px 4px',
                                                backgroundPosition: '0 0, 2px 2px',
                                                maskImage: `radial-gradient(circle at 70% 50%, transparent 0%, black 100%)`,
                                                WebkitMaskImage: `radial-gradient(circle at 70% 50%, transparent 0%, black 100%)`,
                                            }}
                                        />

                                        {/* Desktop Blurred overlay */}
                                        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#141414] from-35% via-[#141414]/80 via-55% to-transparent to-100% w-full pointer-events-none z-10" />

                                        {/* Content Overlay */}
                                        <div className="absolute inset-0 z-20 flex flex-col justify-end md:justify-start p-4 pb-12 sm:pb-16 md:p-10 lg:p-12 md:pb-24 lg:pb-32">

                                            {/* Info Area */}
                                            <div className="w-full md:w-2/3 lg:w-1/2 flex flex-col justify-end md:justify-center items-start md:items-start text-left h-auto md:h-full pt-16 md:pt-0">
                                                {/* Title or Logo */}
                                                <Link
                                                    href={`/movies/${movie.slug || movie.externalId || movie.id}`}
                                                    className="block group w-full mb-4 md:mb-6 pb-2"
                                                >
                                                    {movie.logoUrl ? (
                                                        <div className="w-[70%] max-w-[300px] md:max-w-[350px] transition-transform duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] origin-left">
                                                            <img
                                                                src={movie.logoUrl}
                                                                alt={movie.title}
                                                                className="w-full max-h-32 md:max-h-44 lg:max-h-56 object-contain object-left drop-shadow-2xl"
                                                                draggable={false}
                                                                loading={idx === 0 ? "eager" : "lazy"}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <h3 className="text-3xl md:text-4xl lg:text-5xl font-black text-white line-clamp-2 drop-shadow-lg transition-all duration-300 group-hover:text-gray-200 group-hover:scale-[1.02] origin-left leading-tight py-1" style={{ textShadow: '2px 2px 10px rgba(0,0,0,0.8)' }}>
                                                            {movie.title}
                                                        </h3>
                                                    )}
                                                </Link>

                                                {/* Badges */}
                                                <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-bold">
                                                    {movie.rating > 0 && (
                                                        <span className="flex items-center gap-1.5 px-2 py-0.5 bg-transparent border border-white/20 rounded text-[#f5c518] shadow-sm font-semibold">
                                                            <span>IMDb</span>
                                                            <span>{movie.rating.toFixed(1)}</span>
                                                        </span>
                                                    )}
                                                    {movie.ageRating && (
                                                        <span className="px-2 py-0.5 bg-white text-black font-bold rounded shadow-sm">
                                                            {movie.ageRating}
                                                        </span>
                                                    )}
                                                    <span className="px-2 py-0.5 bg-transparent border border-white/20 rounded text-gray-200 font-semibold">
                                                        {movie.year}
                                                    </span>
                                                    {movie.episodeCurrent && (
                                                        <>
                                                            <span className="px-2 py-0.5 bg-transparent border border-white/20 rounded text-gray-200 font-semibold">
                                                                Phần 1
                                                            </span>
                                                            <span className="px-2 py-0.5 bg-transparent border border-white/20 rounded text-white font-semibold">
                                                                {getEpisodeNumber(movie.episodeCurrent) || movie.episodeCurrent}
                                                            </span>
                                                        </>
                                                    )}
                                                    {movie.duration && (
                                                        <span className="px-2 py-0.5 bg-transparent border border-white/20 rounded text-gray-200 font-semibold">
                                                            {movie.duration} phút
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Genres - Second Row */}
                                                <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-bold">
                                                    {movie.genres && movie.genres.length > 0 ? (
                                                        movie.genres.slice(0, 2).map((genre, gIdx) => (
                                                            <span key={`genre-${gIdx}`} className="px-2 py-0.5 bg-[#141d26] border border-white/10 rounded text-gray-200 font-semibold">
                                                                {genre}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="px-2 py-0.5 bg-[#141d26] border border-white/10 rounded text-gray-200 font-semibold">
                                                            Hoạt hình
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Description */}
                                                <div className="relative z-10 w-full mb-6">
                                                    <p className="hidden md:block text-sm text-gray-300 line-clamp-3 md:line-clamp-4 drop-shadow-md">
                                                        {movie.description || "Đang cập nhật nội dung..."}
                                                    </p>
                                                </div>

                                                {/* Action Buttons */}
                                                <div className="flex flex-col w-full gap-3 sm:flex-row sm:w-auto">
                                                    <NavigationLink
                                                        href={`/watch/${movie.slug || movie.externalId || movie.id}`}
                                                        className="flex items-center justify-center gap-2 px-6 py-3 bg-white hover:bg-white/80 text-black font-bold text-sm lg:text-base rounded-md transition-all active:scale-95 shadow-lg w-full sm:w-auto"
                                                    >
                                                        <Play className="w-5 h-5 fill-black" />
                                                        <span className="uppercase tracking-wider">Xem Ngay</span>
                                                    </NavigationLink>
                                                    <div className="flex items-center justify-center sm:justify-start w-full sm:w-auto mt-2 sm:mt-0">
                                                        <div className="flex rounded-md overflow-hidden border border-white/10 bg-[#2f2f2f]">
                                                            <FavoriteButton movie={movie} favoriteIds={favoriteIds} />
                                                            <NavigationLink
                                                                href={`/movies/${movie.slug || movie.externalId || movie.id}`}
                                                                className="flex items-center justify-center w-12 h-12 hover:bg-[#3d3d3d] text-[#b3b3b3] hover:text-white transition-colors"
                                                                aria-label="Thông tin chi tiết"
                                                            >
                                                                <AlertCircle className="w-5 h-5" />
                                                            </NavigationLink>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                </SwiperSlide>
                            ))}
                        </Swiper>

                        {/* Mobile Pagination Dots */}
                        <div className="md:hidden absolute bottom-4 left-0 w-full flex justify-center gap-1.5 z-30 pointer-events-none">
                            {movies.map((_, idx) => (
                                <button
                                    key={`dot-${idx}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        mainSwiperRef.current?.slideTo(idx);
                                    }}
                                    className={`w-1.5 h-1.5 rounded-full transition-all duration-300 pointer-events-auto ${idx === activeIndex ? 'bg-white w-4' : 'bg-gray-500 hover:bg-gray-400'}`}
                                    aria-label={`Go to slide ${idx + 1}`}
                                />
                            ))}
                        </div>

                    </div>

                    {/* Thumbnails Row (Desktop Only) */}
                    <div className="hidden md:block absolute -bottom-12 lg:-bottom-16 left-1/2 -translate-x-1/2 w-[95%] md:w-[85%] max-w-5xl z-30">
                        <div className="flex items-end justify-center gap-2 md:gap-3 lg:gap-4 overflow-visible py-4 px-4">
                            {movies.map((movie, idx) => (
                                <button
                                    key={`thumb-${movie.id}`}
                                    onClick={() => mainSwiperRef.current?.slideTo(idx)}
                                    className={`relative shrink-0 w-12 md:w-[60px] lg:w-[70px] aspect-[2/3] rounded transition-all duration-300 transform origin-bottom ${idx === activeIndex
                                        ? 'ring-2 ring-white scale-125 md:scale-125 z-20 shadow-[0_10px_20px_rgba(0,0,0,0.8)] -translate-y-2'
                                        : 'ring-2 ring-gray-600/80 opacity-60 hover:opacity-100 hover:-translate-y-1 hover:ring-gray-400 z-10'
                                        }`}
                                >
                                    <img
                                        src={movie.posterUrl}
                                        alt={movie.title}
                                        className="w-full h-full object-cover rounded"
                                        loading="lazy"
                                        draggable={false}
                                    />
                                    {/* Small bottom gradient to make the selected thumbnail pop */}
                                    {idx === activeIndex && (
                                        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent rounded-b" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
