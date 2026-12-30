'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ChevronRight, Volume2, VolumeX, Heart, Loader2 } from 'lucide-react';
import { PlayIcon } from '@/shared/components/icons';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';
import { cn } from '@/shared/lib/utils';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { CarouselNavigation, ViewAllLink } from '@/shared/components/ui';
import { useFavorite } from '@/shared/hooks/use-favorite';

// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import { ageLabel, mainScore, type FilmInfo } from '@/shared/lib/film-info';
import { ScoreName } from '@/shared/components/ui/score-name';

export interface TheaterMovie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    subtitle?: string;
    backdropUrl?: string;
    trailerUrl?: string;
    posterUrl: string;
    logoUrl?: string;
    ageRating?: string;
    isExclusive?: boolean;
    info?: FilmInfo;
    year: number;
    duration?: string;
    rating?: number;
    genres?: string[];
    description?: string;
}

interface TheaterMoviesSectionProps {
    title?: string;
    movies: TheaterMovie[];
    autoPlayInterval?: number;
    viewAllHref?: string;
}


/**
 * Check if URL is a YouTube URL
 */
function isYouTubeUrl(url: string): boolean {
    return url.includes('youtube.com') || url.includes('youtu.be');
}

/**
 * Theater Movie Media Slide Component
 * Handles the actual HTML5 video element or YouTube iframe.
 * Toggles play/pause and mute/unmute state based on isActive.
 */
interface TheaterMovieMediaProps {
    movie: TheaterMovie;
    isActive: boolean;
    isNear: boolean;
    isMuted: boolean;
    onEnded: () => void;
}

function TheaterMovieMedia({
    movie,
    isActive,
    isNear,
    isMuted,
    onEnded,
}: TheaterMovieMediaProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const hasTrailer = !!movie.trailerUrl;
    const isYouTube = hasTrailer && movie.trailerUrl ? isYouTubeUrl(movie.trailerUrl) : false;
    const youtubeVideoId = isYouTube && movie.trailerUrl ? getYouTubeVideoId(movie.trailerUrl) : null;

    // Handle regular video play/pause
    useEffect(() => {
        if (!videoRef.current) return;
        if (isActive) {
            videoRef.current.play().catch(() => {});
        } else {
            videoRef.current.pause();
        }
    }, [isActive]);

    // Handle regular video mute (Forced mute when inactive to prevent audio overlap)
    useEffect(() => {
        if (!videoRef.current) return;
        videoRef.current.muted = isActive ? isMuted : true;
    }, [isMuted, isActive]);

    // Handle YouTube play/pause/mute synchronization
    useEffect(() => {
        if (!iframeRef.current || !iframeRef.current.contentWindow) return;

        const controlVideo = () => {
            if (isActive) {
                iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
                    '*'
                );
                iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({
                        event: 'command',
                        func: isMuted ? 'mute' : 'unMute',
                        args: [],
                    }),
                    '*'
                );
            } else {
                iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
                    '*'
                );
                iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({
                        event: 'command',
                        func: 'mute',
                        args: [],
                    }),
                    '*'
                );
            }
        };

        controlVideo();

        // Multi-trigger synchronization to catch the player whenever it is loaded
        const t1 = setTimeout(controlVideo, 500);
        const t2 = setTimeout(controlVideo, 1500);
        const t3 = setTimeout(controlVideo, 3000);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
        };
    }, [isActive, isMuted]);

    if (!isNear) return null;

    return (
        <div className={cn(
            "absolute inset-0 w-full h-full transition-opacity duration-500 bg-[#1a1a2e]",
            isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
        )}>
            {hasTrailer ? (
                <>
                    {isYouTube && youtubeVideoId ? (
                        <div className="absolute inset-0 overflow-hidden">
                            <iframe
                                ref={iframeRef}
                                src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=${isActive ? 1 : 0}&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&loop=1&playlist=${youtubeVideoId}&playsinline=1&vq=hd1080&hd=1&enablejsapi=1`}
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[180%] pointer-events-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                style={{ border: 'none' }}
                            />
                        </div>
                    ) : (
                        <video
                            ref={videoRef}
                            src={movie.trailerUrl}
                            className="absolute inset-0 w-full h-full object-cover"
                            preload="auto"
                            muted={isActive ? isMuted : true}
                            playsInline
                            onEnded={onEnded}
                        />
                    )}
                </>
            ) : (
                movie.backdropUrl ? (
                    <img
                        src={movie.backdropUrl}
                        alt={movie.title}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                ) : (
                    <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="absolute inset-0 w-full h-full object-cover blur-xl scale-110"
                    />
                )
            )}
        </div>
    );
}

/**
 * SlideActionButtons Component (Prime Video style)
 */
function SlideActionButtons({ movie }: { movie: TheaterMovie }) {
    const watchUrl = `/watch/${getWatchUrlId(movie as any)}`;

    return (
        <div className="flex items-center gap-3 sm:gap-4 relative pointer-events-auto shrink-0 self-end mb-2">
            <Link
                href={watchUrl}
                className="group flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 drop-shadow-[0_8px_16px_rgb(0,0,0,0.6)]"
                title="Xem ngay"
            >
                <PlayIcon className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 text-white transition-transform duration-300 group-hover:scale-110" />
            </Link>
        </div>
    );
}

/**
 * Theater Movies Section Component (Client)
 * Backdrop/Trailer with poster overlay design
 * Uses Swiper for smooth horizontal slide transitions.
 * Auto-advances every 4s or when trailer ends
 */
export default function TheaterMoviesSection({
    title,
    movies,
    autoPlayInterval = 4000,
    viewAllHref,
}: TheaterMoviesSectionProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const swiperRef = useRef<SwiperType | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const activeMovie = movies.length > 0 ? movies[activeIndex] : null;
    // Prioritize trailer over backdrop if available
    const hasTrailer = activeMovie && !!activeMovie.trailerUrl;

    // Go to next movie
    const goToNext = useCallback(() => {
        if (!swiperRef.current || movies.length === 0) return;
        if (swiperRef.current.activeIndex === movies.length - 1) {
            swiperRef.current.slideTo(0);
        } else {
            swiperRef.current.slideNext();
        }
    }, [movies.length]);

    // Go to previous movie
    const goToPrev = useCallback(() => {
        if (!swiperRef.current || movies.length === 0) return;
        if (swiperRef.current.activeIndex === 0) {
            swiperRef.current.slideTo(movies.length - 1);
        } else {
            swiperRef.current.slidePrev();
        }
    }, [movies.length]);

    // Handle trailer end
    const handleTrailerEnd = useCallback(() => {
        goToNext();
    }, [goToNext]);

    // Toggle mute
    const toggleMute = useCallback(() => {
        setIsMuted((prev) => !prev);
    }, []);

    // Pause on hover
    const handleMouseEnter = useCallback(() => setIsPaused(true), []);
    const handleMouseLeave = useCallback(() => setIsPaused(false), []);

    // Auto-advance timer
    useEffect(() => {
        if (isPaused || movies.length === 0) return;

        // Clear existing timer
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }

        // If current movie has trailer, let video end event handle advancement
        // Otherwise, use timer
        if (!hasTrailer) {
            timerRef.current = setTimeout(() => {
                goToNext();
            }, autoPlayInterval);
        }

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, [activeIndex, isPaused, hasTrailer, autoPlayInterval, goToNext, movies.length]);

    // Show empty state if no movies
    if (movies.length === 0) {
        return null;
    }

    if (!activeMovie) {
        return null;
    }

    return (
        <section className="py-3 md:py-4 lg:py-6 relative">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12 relative">

                {/* Ambient Background Blur Wrapper - CLIPPED */}
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none rounded-xl">
                    {activeMovie && (
                        <div key={activeMovie.id} className="absolute inset-0 animate-in fade-in duration-700">
                            <img
                                src={activeMovie.backdropUrl || activeMovie.posterUrl}
                                alt=""
                                className="w-full h-full object-cover blur-[100px] opacity-30 scale-125"
                            />
                            <div className="absolute inset-0 bg-black/40" />

                        </div>
                    )}
                </div>

                {/* Header */}
                <div className="flex items-center justify-start gap-4 mb-3 md:mb-4 relative z-10">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg leading-tight">
                        {title}
                    </h2>
                    {viewAllHref && (
                        <ViewAllLink href={viewAllHref} />
                    )}
                </div>

                {/* Main Card with Navigation Area */}
                <div
                    className="relative z-10 group"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                >
                    <CarouselNavigation
                        onPrev={goToPrev}
                        onNext={goToNext}
                        containerClassName="z-30"
                    />

                    <div className="flex items-center gap-2 md:gap-3 lg:gap-4 relative">

                        {/* Card Content */}
                        <div className="flex-1 relative bg-[#1a1a2e] rounded-xl md:rounded-2xl overflow-hidden">
                            {/* Dots indicator - Absolute top center */}
                            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-35 flex items-center justify-center gap-1.5 md:gap-2">
                                {movies.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => swiperRef.current?.slideTo(index)}
                                        className={`h-1.5 md:h-2 rounded-full transition-all ${index === activeIndex
                                            ? 'bg-white w-8 md:w-6'
                                            : 'bg-white/30 hover:bg-white/50 w-1.5 md:w-2'
                                            }`}
                                        aria-label={`Go to movie ${index + 1}`}
                                    />
                                ))}
                            </div>

                            <Swiper
                                onSwiper={(swiper) => { swiperRef.current = swiper; }}
                                onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
                                slidesPerView={1}
                                speed={600}
                                grabCursor
                                className="w-full h-full aspect-[16/9] md:aspect-[21/9] lg:aspect-[21/8]"
                            >
                                {movies.map((movie, index) => {
                                    const isActive = index === activeIndex;
                                    const isNear = Math.abs(index - activeIndex) <= 1 ||
                                                   (activeIndex === 0 && index === movies.length - 1) ||
                                                   (activeIndex === movies.length - 1 && index === 0);
                                    
                                    return (
                                        <SwiperSlide key={movie.id}>
                                            <div className="relative w-full h-full aspect-[16/9] md:aspect-[21/9] lg:aspect-[21/8]">
                                                {/* Backdrop Image or Video Trailer */}
                                                <TheaterMovieMedia
                                                    movie={movie}
                                                    isActive={isActive}
                                                    isNear={isNear}
                                                    isMuted={isMuted}
                                                    onEnded={handleTrailerEnd}
                                                />

                                                {/* Gradient overlay inside each slide to slide with it */}
                                                <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent z-20 pointer-events-none" />
                                                <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/60 via-transparent to-transparent z-20 pointer-events-none" />

                                                {/* Content Overlay - Poster + Info inside each slide */}
                                                <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-4 lg:p-6 z-25">
                                                    <div className="flex gap-2.5 sm:gap-4 lg:gap-6 items-end">
                                                        {/* Poster - Smaller on mobile */}
                                                        <Link
                                                            href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                                            className="flex-shrink-0 w-14 sm:w-16 md:w-24 lg:w-32 aspect-[2/3] rounded-md md:rounded-lg overflow-hidden shadow-2xl transition-transform hover:scale-105"
                                                        >
                                                            <img
                                                                src={movie.posterUrl}
                                                                alt={movie.title}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        </Link>

                                                        {/* Movie Info */}
                                                        <div className="flex-1 min-w-0 pb-1">
                                                            {/* Logo — above genres row */}
                                                            {movie.logoUrl && (
                                                                <Link
                                                                    href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                                                    className="block mb-1.5 md:mb-2"
                                                                >
                                                                    <img
                                                                        src={movie.logoUrl}
                                                                        alt={movie.title}
                                                                        className="max-h-8 sm:max-h-10 md:max-h-14 lg:max-h-16 w-auto max-w-[140px] sm:max-w-[180px] md:max-w-[260px] object-contain object-left drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] hover:brightness-110 transition-all duration-200"
                                                                    />
                                                                </Link>
                                                            )}

                                                            {/* Title — only shown if logo is missing to avoid redundancy */}
                                                            {!movie.logoUrl && (
                                                                <Link href={`/movies/${getWatchUrlId(movie) || movie.slug}`}>
                                                                    <h3 className="text-xs sm:text-sm md:text-lg lg:text-xl font-bold text-white hover:text-gray-200 transition-colors line-clamp-1">
                                                                        {movie.title}
                                                                    </h3>
                                                                </Link>
                                                            )}

                                                            {/* Subtitle / Original Title - Above metadata */}
                                                            {movie.subtitle && movie.subtitle !== movie.title && (
                                                                <p className="text-[10px] sm:text-xs md:text-sm text-gray-500 font-medium tracking-wide mb-1 md:mb-2 uppercase opacity-80">
                                                                    {movie.subtitle}
                                                                </p>
                                                            )}

                                                            {/* Metadata Row: IMDb • Year • Duration */}
                                                            <div className="flex items-center gap-2.5 text-[10px] sm:text-xs md:text-sm font-medium mb-1.5 md:mb-3">
                                                                {mainScore(movie) && (
                                                                    <span className={`px-1.5 py-0.5 text-[9px] sm:text-[11px] font-black rounded-sm shadow-sm ${movie.isExclusive ? 'bg-black/60 text-white' : 'bg-[#e5b52a] text-black'}`}>
                                                                        <ScoreName {...mainScore(movie)!} isExclusive={movie.isExclusive} className="h-3" /> {mainScore(movie)!.value}
                                                                    </span>
                                                                )}

                                                                <span className="text-white/90">{movie.year}</span>

                                                                {movie.duration && (
                                                                    <>
                                                                        <span className="w-1 h-1 rounded-full bg-white/30" />
                                                                        <span className="text-white/90">{movie.duration}</span>
                                                                    </>
                                                                )}
                                                            </div>

                                                            {/* Genres Row: Minimalist style with dots */}
                                                            {movie.genres && movie.genres.length > 0 && (
                                                                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs md:text-sm font-medium text-gray-400">
                                                                    {movie.genres.map((genre, idx) => (
                                                                        <div key={idx} className="flex items-center gap-1.5">
                                                                            <span className="hover:text-white transition-colors cursor-default">{genre}</span>
                                                                            {idx < movie.genres!.length - 1 && (
                                                                                <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-gray-600 mx-0.5" />
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Action Buttons (Watch Now & Favorite) */}
                                                        <SlideActionButtons movie={movie} />
                                                    </div>
                                                </div>
                                            </div>
                                        </SwiperSlide>
                                    );
                                })}
                            </Swiper>

                            {/* Maturity Rating & Volume Overlay - Stationary Top Right */}
                            {hasTrailer && (
                                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-40">
                                    <button
                                        onClick={toggleMute}
                                        className="p-1.5 md:p-2.5 bg-black/40 hover:bg-black/60 text-white rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95 group pointer-events-auto"
                                        title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                                    >
                                        {isMuted ? (
                                            <VolumeX className="w-3.5 h-3.5 md:w-5 md:h-5 text-white/80" />
                                        ) : (
                                            <Volume2 className="w-3.5 h-3.5 md:w-5 md:h-5 text-white group-hover:scale-110 transition-transform" />
                                        )}
                                    </button>

                                    {ageLabel(activeMovie, 'T16') && <div className="py-0.5 px-1.5 md:py-1.5 md:pl-4 md:pr-10 bg-black/40 border border-white/10 md:border-none md:border-l-[3px] md:border-[#9f9f9f]/80 text-white font-bold backdrop-blur-md rounded md:rounded-none text-[10px] md:text-base min-w-[32px] md:min-w-[80px] text-center">
                                        {ageLabel(activeMovie, 'T16')}
                                    </div>}
                                </div>
                            )}

                            {/* Progress bar for auto-advance - Stationary */}
                            {!hasTrailer && !isPaused && (
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 z-30">
                                    <div
                                        className="h-full bg-white/50 animate-progress"
                                        style={{
                                            animation: `progress ${autoPlayInterval}ms linear`,
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                    </div>
                </div>



                {/* Bottom Curve & Spotlight - VISIBLE OVERFLOW, INVERTED CURVE (CONCAVE) */}
                {/* SVG Mask to hide background corners and create concave shape */}
                <div className="absolute -bottom-24 left-0 right-0 h-16 md:h-25 pointer-events-none z-20 w-full overflow-visible">
                    <svg
                        viewBox="0 0 1440 100"
                        className="w-full h-full block overflow-visible"
                        preserveAspectRatio="none"
                    >
                        {/* 1. Mask Layer: Fills the bottom area with body color to hide the section's rectangular corners. */}
                        <path
                            d="M0,100 L0,0 Q720,-40 1440,0 L1440,100 Z"
                            fill="#0a0a0a"
                            stroke="none"
                        />
                        {/* 2. Border Layer: Custom tapered shape (Thicker Middle, Thin Ends) */}
                        <path
                            d="M0,0 Q720,-44 1440,0 L1440,1 Q720,-36 0,1 Z"
                            fill="#ff2020"
                            stroke="none"
                        />
                    </svg>
                    {/* Spotlight centered on top of the curve - Shining Down */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[400px] -mt-10 pointer-events-none flex justify-center">
                        <div className="absolute top-0 w-[600px] h-full bg-gradient-to-b from-blue-300/30 to-transparent blur-3xl rounded-[50%]" />
                    </div>
                </div>
            </div>

            {/* CSS for progress animation */}
            <style jsx>{`
                @keyframes progress {
                    from { width: 0%; }
                    to { width: 100%; }
                }
            `}</style>
        </section>
    );
}
