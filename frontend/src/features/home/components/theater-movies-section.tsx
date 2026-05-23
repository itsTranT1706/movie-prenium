'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';
import { cn } from '@/shared/lib/utils';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { CarouselNavigation, ViewAllLink } from '@/shared/components/ui';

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
 * Theater Movies Section Component (Client)
 * Backdrop/Trailer with poster overlay design
 * Auto-advances every 5s or when trailer ends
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
    const [isTransitioning, setIsTransitioning] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const activeMovie = movies.length > 0 ? movies[activeIndex] : null;
    // Prioritize trailer over backdrop if available
    const hasTrailer = activeMovie && !!activeMovie.trailerUrl;
    const isYouTube = hasTrailer && activeMovie?.trailerUrl && isYouTubeUrl(activeMovie.trailerUrl);
    const youtubeVideoId = isYouTube && activeMovie?.trailerUrl ? getYouTubeVideoId(activeMovie.trailerUrl) : null;

    // Smooth transition helper
    const transitionTo = useCallback((newIndex: number) => {
        if (isTransitioning) return;
        setIsTransitioning(true);
        setTimeout(() => {
            setActiveIndex(newIndex);
            setTimeout(() => setIsTransitioning(false), 50);
        }, 300);
    }, [isTransitioning]);

    // Go to next movie
    const goToNext = useCallback(() => {
        if (movies.length === 0) return;
        const newIndex = activeIndex === movies.length - 1 ? 0 : activeIndex + 1;
        transitionTo(newIndex);
    }, [activeIndex, movies.length, transitionTo]);

    // Go to previous movie
    const goToPrev = useCallback(() => {
        if (movies.length === 0) return;
        const newIndex = activeIndex === 0 ? movies.length - 1 : activeIndex - 1;
        transitionTo(newIndex);
    }, [activeIndex, movies.length, transitionTo]);

    // Handle trailer end
    const handleTrailerEnd = useCallback(() => {
        goToNext();
    }, [goToNext]);

    // Toggle mute
    const toggleMute = useCallback(() => {
        setIsMuted((prev) => {
            const nextMuted = !prev;
            if (videoRef.current) {
                videoRef.current.muted = nextMuted;
            }
            // Send postMessage to YouTube iframe to toggle mute smoothly
            if (iframeRef.current && iframeRef.current.contentWindow) {
                iframeRef.current.contentWindow.postMessage(
                    JSON.stringify({
                        event: 'command',
                        func: nextMuted ? 'mute' : 'unMute',
                        args: [],
                    }),
                    '*'
                );
            }
            return nextMuted;
        });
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

    // Volume Synchronization Effect
    // Synchronize the player volume state whenever the movie changes or transition ends
    useEffect(() => {
        if (isTransitioning || !activeMovie) return;

        const syncVolume = () => {
            // For regular video elements
            if (videoRef.current) {
                videoRef.current.muted = isMuted;
                if (!isMuted) videoRef.current.play().catch(() => { });
            }

            // For YouTube iframes
            if (iframeRef.current && iframeRef.current.contentWindow) {
                iframeRef.current.contentWindow.postMessage(
                    JSON.stringify({
                        event: 'command',
                        func: isMuted ? 'mute' : 'unMute',
                        args: [],
                    }),
                    '*'
                );
                // Also ensure play state if unmuted (browser autoplay hack)
                if (!isMuted) {
                    iframeRef.current.contentWindow.postMessage(
                        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
                        '*'
                    );
                }
            }
        };

        // Multi-trigger synchronization to catch the player whenever it's ready
        const t1 = setTimeout(syncVolume, 500);
        const t2 = setTimeout(syncVolume, 1500);
        const t3 = setTimeout(syncVolume, 3000);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
        };
    }, [activeIndex, isMuted, isTransitioning, activeMovie]);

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
                        <div className={`flex-1 relative bg-[#1a1a2e] rounded-xl md:rounded-2xl overflow-hidden transition-all duration-300 ${isTransitioning ? 'opacity-0 scale-[0.98]' : 'opacity-100 scale-100'}`}>
                            {/* Backdrop Image or Video Trailer */}
                            <div className="relative aspect-[16/9] md:aspect-[21/9] lg:aspect-[21/8]">
                                {hasTrailer ? (
                                    <>
                                        {isYouTube && youtubeVideoId ? (
                                            // YouTube Embed - scaled to cover container
                                            <div className="absolute inset-0 overflow-hidden bg-[#1a1a2e]">
                                                <iframe
                                                    ref={iframeRef}
                                                    src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&loop=1&playlist=${youtubeVideoId}&playsinline=1&vq=hd1080&hd=1&enablejsapi=1`}
                                                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[180%] pointer-events-none"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    allowFullScreen
                                                    style={{ border: 'none' }}
                                                />
                                            </div>
                                        ) : (
                                            // Regular video file
                                            <video
                                                ref={videoRef}
                                                src={activeMovie.trailerUrl}
                                                className="absolute inset-0 w-full h-full object-cover"
                                                autoPlay
                                                muted={isMuted}
                                                playsInline
                                                onEnded={handleTrailerEnd}
                                            />
                                        )}
                                        {/* Maturity Rating & Volume Overlay - Matching Series style */}
                                        <div className="absolute bottom-[20%] right-0 flex items-center gap-4 z-40 pointer-events-none transition-all duration-700">
                                            <button
                                                onClick={toggleMute}
                                                className={cn(
                                                    "p-2.5 bg-black/40 hover:bg-black/60 text-white rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95 group pointer-events-auto",
                                                    !isTransitioning ? "opacity-100 scale-100" : "opacity-0 scale-50 pointer-events-none"
                                                )}
                                                title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                                            >
                                                {isMuted ? (
                                                    <VolumeX className="w-5 h-5 text-white/80" />
                                                ) : (
                                                    <Volume2 className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                                                )}
                                            </button>

                                            <div className="py-1.5 pl-4 pr-10 md:pr-16 bg-black/30 border-l-[3px] border-zinc-400/80 text-white font-bold backdrop-blur-md text-sm md:text-base min-w-[80px]">
                                                {activeMovie.ageRating || 'T16'}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    // Fallback to backdrop if no trailer
                                    activeMovie.backdropUrl ? (
                                        <img
                                            src={activeMovie.backdropUrl}
                                            alt={activeMovie.title}
                                            className="absolute inset-0 w-full h-full object-cover"
                                        />
                                    ) : (
                                        // Fallback to poster if no backdrop
                                        <img
                                            src={activeMovie.posterUrl}
                                            alt={activeMovie.title}
                                            className="absolute inset-0 w-full h-full object-cover blur-xl scale-110"
                                        />
                                    )
                                )}
                                {/* Gradient overlay */}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a2e] via-transparent to-transparent" />
                                <div className="absolute inset-0 bg-gradient-to-r from-[#1a1a2e]/60 to-transparent" />

                                {/* Progress bar for auto-advance */}
                                {!hasTrailer && !isPaused && (
                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
                                        <div
                                            className="h-full bg-white/50 animate-progress"
                                            style={{
                                                animation: `progress ${autoPlayInterval}ms linear`,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Content Overlay - Poster + Info */}
                            <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 lg:p-6">

                                <div className="flex gap-3 md:gap-4 lg:gap-6 items-end">
                                    {/* Poster - Smaller on mobile */}
                                    <Link
                                        href={`/movies/${getWatchUrlId(activeMovie) || activeMovie.slug || activeMovie.id}`}
                                        className="flex-shrink-0 w-16 md:w-24 lg:w-32 aspect-[2/3] rounded-md md:rounded-lg overflow-hidden shadow-2xl transition-transform"
                                    >
                                        <img
                                            src={activeMovie.posterUrl}
                                            alt={activeMovie.title}
                                            className="w-full h-full object-cover"
                                        />
                                    </Link>

                                    {/* Movie Info */}
                                    <div key={activeMovie.id} className="flex-1 min-w-0 pb-1 animate-slide-in-right">

                                        {/* Logo — above genres row */}
                                        {activeMovie.logoUrl && (
                                            <Link
                                                href={`/movies/${getWatchUrlId(activeMovie) || activeMovie.slug || activeMovie.id}`}
                                                className="block mb-2"
                                            >
                                                <img
                                                    src={activeMovie.logoUrl}
                                                    alt={activeMovie.title}
                                                    className="max-h-10 md:max-h-14 lg:max-h-16 w-auto max-w-[180px] md:max-w-[260px] object-contain object-left drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] hover:brightness-110 transition-all duration-200"
                                                />
                                            </Link>
                                        )}

                                        {/* Title — only shown if logo is missing to avoid redundancy */}
                                        {!activeMovie.logoUrl && (
                                            <Link href={`/movies/${getWatchUrlId(activeMovie) || activeMovie.slug || activeMovie.id}`}>
                                                <h3 className="text-sm md:text-lg lg:text-xl font-bold text-white hover:text-gray-200 transition-colors line-clamp-1">
                                                    {activeMovie.title}
                                                </h3>
                                            </Link>
                                        )}

                                        {/* Subtitle / Original Title - Above metadata */}
                                        {activeMovie.subtitle && activeMovie.subtitle !== activeMovie.title && (
                                            <p className="text-xs md:text-sm text-gray-500 font-medium tracking-wide mb-2 uppercase opacity-80">
                                                {activeMovie.subtitle}
                                            </p>
                                        )}

                                        {/* Metadata Row: IMDb • Year • Duration */}
                                        <div className="flex items-center gap-3 text-sm font-medium mb-3">
                                            {activeMovie.rating && (
                                                <span className="px-2 py-0.5 bg-[#e5b52a] text-black text-[11px] font-black rounded-sm shadow-sm">
                                                    IMDb {activeMovie.rating.toFixed(1)}
                                                </span>
                                            )}

                                            <span className="text-white/90">{activeMovie.year}</span>

                                            {activeMovie.duration && (
                                                <>
                                                    <span className="w-1 h-1 rounded-full bg-white/30" />
                                                    <span className="text-white/90">{activeMovie.duration}</span>
                                                </>
                                            )}
                                        </div>

                                        {/* Genres Row: Minimalist style with dots */}
                                        {activeMovie.genres && activeMovie.genres.length > 0 && (
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs md:text-sm font-medium text-gray-400">
                                                {activeMovie.genres.map((genre, idx) => (
                                                    <div key={idx} className="flex items-center gap-2">
                                                        <span className="hover:text-white transition-colors cursor-default">{genre}</span>
                                                        {idx < activeMovie.genres!.length - 1 && (
                                                            <span className="w-1 h-1 rounded-full bg-gray-600 mx-1" />
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Description removed per user request */}
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Dots indicator - Larger on mobile */}
                <div className="flex items-center justify-center gap-1.5 md:gap-2 mt-3 md:mt-4 relative z-10">
                    {movies.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setActiveIndex(index)}
                            className={`h-1.5 md:h-2 rounded-full transition-all ${index === activeIndex
                                ? 'bg-white w-8 md:w-6'
                                : 'bg-white/30 hover:bg-white/50 w-1.5 md:w-2'
                                }`}
                            aria-label={`Go to movie ${index + 1}`}
                        />
                    ))}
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
                @keyframes slide-in-right {
                    from { opacity: 0; transform: translateX(-20px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .animate-slide-in-right {
                    animation: slide-in-right 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
                }
            `}</style>
        </section>
    );
}
