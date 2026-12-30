'use client';

import { useState, useMemo, useRef } from 'react';
import { Play, Info } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui';
import { optimizeImageUrl } from '@/shared/lib/utils/image-utils';
import { useQuery } from '@tanstack/react-query';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';
import { useAuth } from '@/features/auth';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/effect-fade';
import { bannerScore, type FilmInfo } from '@/shared/lib/film-info';
import { ScoreName } from '@/shared/components/ui/score-name';

interface FeaturedMovie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    description: string;
    backdropUrl: string;
    posterUrl: string;
    backdrops?: string[];
    posters?: string[];
    logoUrl?: string;
    rating: number;
    year: number | string;
    quality: string;
    genre: string;
    duration?: string;
    episodeCurrent?: string;
    ageRating?: string;
    isExclusive?: boolean;
    info?: FilmInfo;
}

interface HeroBannerProps {
    movies: FeaturedMovie[];
    isLoading?: boolean;
}

/**
 * Hero Banner Component
 * - Full-width immersive experience using Swiper
 * - Horizontal slide transitions with Thumbs gallery
 * - Premium streaming platform feel (Rophim / Crunchyroll style)
 */
export default function HeroBanner({ movies, isLoading }: HeroBannerProps) {
    // Generate stable random images for this session/render cycle
    const featuredMovies = useMemo(() => {
        if (!movies) return [];
        return movies.map(movie => ({
            ...movie,
            displayBackdrop: optimizeImageUrl(movie.backdropUrl, 'w1280'),
            displayPoster: optimizeImageUrl(movie.posterUrl, 'w500')
        }));
    }, [movies]);

    const { isAuthenticated } = useAuth();
    
    // Fetch continue watching history globally
    const { data: continueWatchingItems = [] } = useQuery<any[]>({
        queryKey: ['watch-history', 'continue-watching'],
        queryFn: () => watchHistoryService.getContinueWatching(20),
        enabled: isAuthenticated,
    });

    const [activeIndex, setActiveIndex] = useState(0);
    const mainSwiperRef = useRef<SwiperType | null>(null);

    if (isLoading || !featuredMovies.length) {
        return (
            <section className="relative h-[85vh] md:h-[70vh] lg:h-screen bg-gray-900 animate-pulse">
                <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
                <div className="container h-full flex items-center md:items-end justify-center md:justify-start pb-8 md:pb-28">
                    <div className="max-w-xl space-y-3 text-center md:text-left">
                        <div className="h-10 bg-gray-800 rounded w-3/4 mx-auto md:mx-0" />
                        <div className="h-3 bg-gray-800 rounded w-full" />
                        <div className="h-3 bg-gray-800 rounded w-2/3 mx-auto md:mx-0" />
                        <div className="flex gap-2 pt-2 justify-center md:justify-start">
                            <div className="h-5 w-14 bg-gray-800 rounded-full" />
                            <div className="h-5 w-14 bg-gray-800 rounded-full" />
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="relative h-[85vh] md:h-[70vh] lg:h-screen overflow-hidden hero-banner-container">
            {/* =============== MAIN SWIPER =============== */}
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
                    delay: 7000,
                    disableOnInteraction: true,
                    pauseOnMouseEnter: true,
                }}
                className="w-full h-full"
            >
                {featuredMovies.map((movie, index) => {
                    const watchProgress = continueWatchingItems.find((item: any) => {
                        const m = item.movie;
                        if (!m) return false;
                        return (
                            (m.id && movie.id && m.id === movie.id) ||
                            (m.externalId && movie.externalId && m.externalId === movie.externalId) ||
                            (m.slug && movie.slug && m.slug === movie.slug) ||
                            (m.id && movie.externalId && m.id === movie.externalId) ||
                            (m.externalId && movie.id && m.externalId === movie.id)
                        );
                    });

                    const progressPercent = (() => {
                        if (!watchProgress) return 0;
                        const wt = watchProgress.watchedTime ?? 0;
                        const dur = watchProgress.duration ?? 0;
                        if (!dur) return 0;
                        return Math.min(100, Math.round((wt / dur) * 100));
                    })();

                    return (
                    <SwiperSlide key={movie.id}>
                        {/* === SLIDE CONTENT: Backdrop + Overlays + Content as ONE unit === */}
                        <div className="relative w-full h-full">

                            {/* Backdrop Image - Optimized for performance */}
                            <img
                                src={movie.displayBackdrop}
                                alt={movie.title}
                                className="absolute inset-0 w-full h-full object-cover md:scale-100 scale-110"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                draggable={false}
                            />

                            {/* Gradient Overlays - Optimized: No heavy filters on mobile */}
                            <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/10 via-30% to-transparent" />
                            <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-transparent" />

                            {/* Halftone Dot Shading Layer - Hidden on mobile to save GPU */}
                            <div
                                className="hidden md:block absolute inset-y-0 right-0 w-full md:w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                                style={{
                                    backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                                    backgroundSize: '4px 4px, 4px 4px',
                                    backgroundPosition: '0 0, 2px 2px',
                                    mixBlendMode: 'overlay',
                                    opacity: 0.4,
                                    maskImage: `radial-gradient(circle at 60% 50%, transparent 0%, black 100%)`,
                                    WebkitMaskImage: `radial-gradient(circle at 60% 50%, transparent 0%, black 100%)`,
                                }}
                            />

                            {/* ===== Content ===== */}
                            <div className="relative z-10 w-full h-full flex flex-col md:flex-row items-center md:items-end justify-center md:justify-start pt-20 md:pt-0 pb-16 md:pb-12 lg:pb-16 px-4 md:px-8 lg:px-12 2xl:px-16">

                                {/* ---- Mobile/Tablet: Centered Poster + Info ---- */}
                                <div className="md:hidden flex flex-col items-center text-center space-y-4 max-w-sm w-full">
                                    {/* Poster Card - Mobile */}
                                    <div className="relative w-52 h-80 rounded-xl overflow-hidden shadow-2xl">
                                        <img
                                            src={movie.displayPoster}
                                            alt={movie.title}
                                            className="w-full h-full object-cover"
                                            loading="eager"
                                            draggable={false}
                                        />
                                        <div className="absolute inset-0 ring-1 ring-white/10 rounded-xl" />
                                    </div>

                                    {/* Logo + Title - Mobile */}
                                    <div className="flex flex-col items-center gap-2">
                                        {movie.logoUrl ? (
                                            <>
                                                <NavigationLink
                                                    href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                                    className="block transition-all duration-300 hover:scale-105 hover:brightness-110"
                                                >
                                                    <img
                                                        src={movie.logoUrl}
                                                        alt={movie.title}
                                                        className="max-h-20 sm:max-h-24 w-auto object-contain drop-shadow-lg cursor-pointer"
                                                        loading="eager"
                                                        draggable={false}
                                                    />
                                                </NavigationLink>
                                                <h2 className="text-sm sm:text-base font-medium text-gray-400">
                                                    {movie.title}
                                                </h2>
                                            </>
                                        ) : (
                                            <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                                                {movie.title}
                                            </h1>
                                        )}
                                    </div>

                                    {/* Description - Mobile */}
                                    <p className="text-gray-300 text-sm sm:text-base line-clamp-2 px-2">
                                        {movie.description}
                                    </p>

                                    {/* Metadata Pills - Mobile */}
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="flex flex-wrap items-center justify-center gap-2">
                                            <span className="flex items-center gap-1.5 px-2 py-0.5 border border-[#f5c518] rounded text-xs font-bold bg-black/40">
                                                <span className="text-[#f5c518]"><ScoreName source="IMDb" value="" {...bannerScore(movie)} isExclusive={movie.isExclusive} className="h-3.5" /></span>
                                                <span className="text-white">{bannerScore(movie)?.value ?? '–'}</span>
                                            </span>
                                            <span className="px-2 py-0.5 border border-white rounded text-white text-xs font-bold">
                                                {movie.quality}
                                            </span>
                                            {movie.ageRating && (
                                                <span className="px-2 py-0.5 bg-white rounded text-black text-xs font-bold">
                                                    {movie.ageRating}
                                                </span>
                                            )}
                                            {movie.year && (
                                                <span className="px-2 py-0.5 border border-white rounded text-white text-xs font-bold">
                                                    {movie.year}
                                                </span>
                                            )}
                                            {movie.duration && (
                                                <span className="px-2 py-0.5 border border-white/40 rounded text-gray-200 text-xs font-medium">
                                                    {movie.duration} phút
                                                </span>
                                            )}
                                            {movie.episodeCurrent && (
                                                <span className="px-2 py-0.5 border border-white/20 rounded text-gray-200 text-xs font-medium bg-white/5 backdrop-blur-sm">
                                                    {movie.episodeCurrent}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap items-center justify-center gap-2">
                                            {movie.genre.split(',').map((g) => (
                                                <span key={g} className="px-3 py-1 bg-[#1f1f1f]/80 backdrop-blur-sm rounded-md text-gray-300 text-xs border border-white/5">
                                                    {g.trim()}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* CTA Buttons - Mobile */}
                                    <div className="flex flex-col w-full gap-3">
                                        {getWatchUrlId(movie) ? (
                                            <NavigationLink
                                                href={watchProgress ? `/watch/${getWatchUrlId(movie)}${watchProgress.episodeNumber ? `?ep=${watchProgress.episodeNumber}` : ''}${watchProgress.serverName ? `&sv=${watchProgress.serverName}` : ''}` : `/watch/${getWatchUrlId(movie)}`}
                                                className="flex items-center justify-center gap-2 w-full px-8 py-3.5 bg-white hover:bg-gray-200 text-black font-bold text-base rounded-lg transition-all active:scale-95 shadow-lg relative overflow-hidden"
                                            >
                                                {watchProgress && (
                                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10">
                                                        <div className="h-full bg-red-600 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                                                    </div>
                                                )}
                                                <Play className="w-5 h-5 fill-black" />
                                                <span>{watchProgress ? (watchProgress.episodeNumber ? `Tiếp tục T${watchProgress.episodeNumber}` : 'Tiếp tục') : 'Xem Phim'}</span>
                                            </NavigationLink>
                                        ) : (
                                            <button
                                                disabled
                                                className="flex items-center justify-center gap-2 w-full px-8 py-3.5 bg-white/20 text-white/50 font-bold text-base rounded-lg cursor-not-allowed"
                                            >
                                                <Play className="w-5 h-5 fill-white/50" />
                                                <span>Sắp chiếu</span>
                                            </button>
                                        )}
                                        <NavigationLink
                                            href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                            className="flex items-center justify-center gap-2 w-full px-6 py-3.5 border-2 border-white bg-transparent hover:bg-white/10 text-white font-semibold text-base rounded-lg transition-all active:scale-95"
                                        >
                                            <Info className="w-5 h-5" />
                                            <span>Thông Tin</span>
                                        </NavigationLink>
                                    </div>
                                </div>

                                {/* ---- Desktop: Left Info + Right Thumbs ---- */}
                                <div className="hidden md:flex w-full items-end justify-between gap-4 lg:gap-8 xl:gap-10">
                                    {/* Left side - Movie info and CTA */}
                                    <div className="max-w-xl md:max-w-lg lg:max-w-xl flex-shrink">
                                        {/* Logo + Title */}
                                        <div className="mb-3">
                                            {movie.logoUrl ? (
                                                <div className="flex flex-col items-start">
                                                    <NavigationLink
                                                        href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                                        className="block transition-all duration-300 hover:scale-105 hover:brightness-110"
                                                    >
                                                        <img
                                                            src={optimizeImageUrl(movie.logoUrl, 'w500')}
                                                            alt={movie.title}
                                                            className="max-h-20 lg:max-h-32 xl:max-h-36 w-auto object-contain object-left drop-shadow-xl cursor-pointer"
                                                            loading="eager"
                                                            draggable={false}
                                                        />
                                                    </NavigationLink>
                                                    <h2 className="text-sm lg:text-base font-medium text-gray-400 mt-2">
                                                        {movie.title}
                                                    </h2>
                                                </div>
                                            ) : (
                                                <h1 className="movie-title-logo">
                                                    {movie.title}
                                                </h1>
                                            )}
                                        </div>

                                        {/* Description */}
                                        <p className="text-gray-300 text-sm md:text-xs lg:text-sm mb-4 line-clamp-2 md:max-w-md lg:max-w-lg">
                                            {movie.description}
                                        </p>

                                        {/* Metadata Pills */}
                                        <div className="flex flex-col items-start gap-3 mb-6">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="flex items-center gap-1.5 px-2 py-0.5 border border-[#f5c518] rounded text-sm font-bold bg-black/40">
                                                    <span className="text-[#f5c518]"><ScoreName source="IMDb" value="" {...bannerScore(movie)} isExclusive={movie.isExclusive} className="h-3.5" /></span>
                                                    <span className="text-white">{bannerScore(movie)?.value ?? '–'}</span>
                                                </span>
                                                <span className="px-2 py-0.5 border border-white rounded text-white text-sm font-bold">
                                                    {movie.quality}
                                                </span>
                                                {movie.ageRating && (
                                                    <span className="px-2 py-0.5 bg-white rounded text-black text-sm font-bold">
                                                        {movie.ageRating}
                                                    </span>
                                                )}
                                                {movie.year && (
                                                    <span className="px-2 py-0.5 border border-white rounded text-white text-sm font-bold">
                                                        {movie.year}
                                                    </span>
                                                )}
                                                {movie.duration && (
                                                    <span className="px-2 py-0.5 border border-white/40 rounded text-gray-200 text-sm font-medium shadow-sm">
                                                        {movie.duration} phút
                                                    </span>
                                                )}
                                                {movie.episodeCurrent && (
                                                    <span className="px-2 py-0.5 border border-white/20 rounded text-gray-200 bg-white/5 backdrop-blur-sm text-sm font-medium shadow-sm">
                                                        {movie.episodeCurrent}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {movie.genre.split(',').map((g) => (
                                                    <span key={g} className="px-3 py-1.5 bg-[#1f1f1f]/80 backdrop-blur-sm rounded-md text-gray-300 text-xs font-medium border border-white/10 hover:bg-white/10 transition-colors cursor-default">
                                                        {g.trim()}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* CTA Buttons */}
                                        <div className="flex gap-3">
                                            {getWatchUrlId(movie) ? (
                                                <NavigationLink
                                                    href={watchProgress ? `/watch/${getWatchUrlId(movie)}${watchProgress.episodeNumber ? `?ep=${watchProgress.episodeNumber}` : ''}${watchProgress.serverName ? `&sv=${watchProgress.serverName}` : ''}` : `/watch/${getWatchUrlId(movie)}`}
                                                    className="inline-flex items-center gap-2 px-6 lg:px-8 py-2 md:py-2.5 bg-white text-black font-bold text-xs md:text-sm rounded hover:bg-gray-200 transition-all active:scale-95 relative overflow-hidden"
                                                >
                                                    {watchProgress && (
                                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10">
                                                            <div className="h-full bg-red-600 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                                                        </div>
                                                    )}
                                                    <Play className="w-5 h-5 fill-black" />
                                                    <span>{watchProgress ? (watchProgress.episodeNumber ? `Tiếp tục T${watchProgress.episodeNumber}` : 'Tiếp tục') : 'Play'}</span>
                                                </NavigationLink>
                                            ) : (
                                                <button
                                                    disabled
                                                    className="inline-flex items-center gap-2 px-6 lg:px-8 py-2 md:py-2.5 bg-white/20 text-white/50 font-bold text-xs md:text-sm rounded cursor-not-allowed"
                                                >
                                                    <Play className="w-5 h-5 fill-white/50" />
                                                    <span>Upcoming</span>
                                                </button>
                                            )}
                                        <NavigationLink
                                            href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                            className="inline-flex items-center gap-2 px-4 lg:px-5 py-2 md:py-2.5 border-2 border-white bg-transparent hover:bg-white/10 text-white font-semibold text-xs md:text-sm rounded transition-all active:scale-95"
                                        >
                                            <Info className="w-5 h-5" />
                                            <span>Chi tiết</span>
                                        </NavigationLink>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </SwiperSlide>
                )})}
            </Swiper>

            {/* =============== THUMBS STRIP (Desktop) =============== */}
            <div className="absolute bottom-4 md:bottom-8 lg:bottom-12 right-4 md:right-8 lg:right-12 2xl:right-16 z-20 hidden md:flex gap-2 lg:gap-3 xl:gap-4 items-center flex-shrink-0">
                {/* Show fewer thumbnails on smaller screens */}
                {featuredMovies.slice(0, 4).map((movie, index) => (
                    <button
                        key={`thumb-${movie.id}`}
                        onClick={() => mainSwiperRef.current?.slideTo(index)}
                        className={`md:block ${index >= 3 ? 'hidden lg:block' : ''} ${index >= 4 ? 'hidden xl:block' : ''} flex-shrink-0 w-12 h-8 md:w-14 md:h-9 lg:w-16 lg:h-10 xl:w-20 xl:h-12 rounded-md lg:rounded-lg overflow-hidden transition-all duration-300 ${index === activeIndex
                            ? 'ring-2 ring-white scale-105 lg:scale-110 shadow-lg shadow-black/50'
                            : 'opacity-50 hover:opacity-80 hover:scale-105'
                            }`}
                        aria-label={`View ${movie.title}`}
                    >
                        <img
                            src={movie.displayBackdrop.replace('/original/', '/w500/')}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                            draggable={false}
                        />
                    </button>
                ))}
                {/* Additional thumbnails for larger screens */}
                {featuredMovies.slice(4, 6).map((movie, index) => (
                    <button
                        key={`thumb-extra-${movie.id}`}
                        onClick={() => mainSwiperRef.current?.slideTo(index + 4)}
                        className={`hidden xl:block flex-shrink-0 w-20 h-12 rounded-lg overflow-hidden transition-all duration-300 ${index + 4 === activeIndex
                            ? 'ring-2 ring-white scale-110 shadow-lg shadow-black/50'
                            : 'opacity-50 hover:opacity-80 hover:scale-105'
                            }`}
                        aria-label={`View ${movie.title}`}
                    >
                        <img
                            src={movie.displayBackdrop.replace('/original/', '/w500/')}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                            draggable={false}
                        />
                    </button>
                ))}
            </div>

            {/* =============== DOTS INDICATOR (Mobile) =============== */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2 md:hidden">
                {featuredMovies.slice(0, 8).map((movie, index) => (
                    <button
                        key={`dot-${movie.id}`}
                        onClick={() => mainSwiperRef.current?.slideTo(index)}
                        className={`transition-all duration-300 rounded-full ${index === activeIndex
                            ? 'w-6 h-2 bg-white'
                            : 'w-2 h-2 bg-white/40 hover:bg-white/60'
                            }`}
                        aria-label={`View ${movie.title}`}
                    />
                ))}
            </div>
        </section>
    );
}
