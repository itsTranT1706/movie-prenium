'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';
import { GenreTags } from '@/shared/components/ui';
import { NavigationLink } from './navigation-link';
import { Play, Heart, Info, Volume2, VolumeX, Check, Loader2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { useAuth } from '@/features/auth';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

export interface MoviePreviewData {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    subtitle?: string;
    originalTitle?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    trailerUrl?: string;
    ageRating?: string;
    year?: number;
    season?: number;
    episode?: number;
    episodeCurrent?: string;
    duration?: string;
    genres?: string[];
    quality?: string;
    rating?: number;
    mediaType?: 'movie' | 'tv';
    provider?: string;
}

interface HoverPreviewCardProps {
    movie: MoviePreviewData;
    children: ReactNode;
    /** Position of the preview relative to trigger */
    position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
    /** Delay before showing preview (ms) */
    delay?: number;
    /** Disable the preview */
    disabled?: boolean;
}



/**
 * HoverPreviewCard Component
 * Netflix-style hover preview popup for movie cards
 * Uses React Portal to render outside DOM tree for proper z-index
 */
export function HoverPreviewCard({
    movie,
    children,
    delay = 800,
    disabled = false,
}: HoverPreviewCardProps) {
    const { isAuthenticated } = useAuth();
    const { isFavorite, isLoadingFavorite, toggleFavorite } = useFavorite(movie.externalId || movie.id, {
        movieData: {
            title: movie.title,
            posterUrl: movie.posterUrl,
        },
    });
    const [isVisible, setIsVisible] = useState(false);
    const [isRendered, setIsRendered] = useState(false); // Controls mounting for exit animation
    const [isMuted, setIsMuted] = useState(true);
    const [actualPosition, setActualPosition] = useState<'left' | 'right' | 'center'>('center');
    const [isMounted, setIsMounted] = useState(false);
    const [trailerUrl, setTrailerUrl] = useState<string | undefined>(movie.trailerUrl);
    const [logoUrl, setLogoUrl] = useState<string | undefined>(movie.logoUrl);
    const [backdropLoaded, setBackdropLoaded] = useState(false);
    const [showTrailer, setShowTrailer] = useState(false);
    const triggerRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const trailerRevealTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Toggle mute/unmute via YouTube IFrame API postMessage (no iframe reload)
    const toggleMute = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const iframe = iframeRef.current;
        if (iframe?.contentWindow) {
            const command = isMuted ? 'unMute' : 'mute';
            iframe.contentWindow.postMessage(
                JSON.stringify({ event: 'command', func: command, args: [] }),
                '*'
            );
        }
        setIsMuted(!isMuted);
    };

    // Check if component is mounted (for portal)
    useEffect(() => {
        setIsMounted(true);
        return () => setIsMounted(false);
    }, []);

    const hasFetchedDataRef = useRef(false);

    // Fetch missing data (trailer, logo) when preview becomes visible
    useEffect(() => {
        if (isVisible && !hasFetchedDataRef.current && (!trailerUrl || !logoUrl)) {
            const fetchData = async () => {
                try {
                    hasFetchedDataRef.current = true; // Mark as fetched immediately to prevent re-entry
                    const tmdbId = movie.externalId || movie.id;
                    const response = await apiClient.getMovieDetails(tmdbId, true);
                    if (response.success) {
                        if (response.data?.trailerUrl) setTrailerUrl(response.data.trailerUrl);
                        if (response.data?.logoUrl) setLogoUrl(response.data.logoUrl);
                    }
                } catch (error) {
                    console.error(`Failed to fetch preview data for ${movie.title}:`, error);
                }
            };
            fetchData();
        }

        // Reset the ref when the card is hidden so it can fetch again if needed on next hover
        if (!isVisible) {
            hasFetchedDataRef.current = false;
        }

    }, [isVisible, trailerUrl, logoUrl, movie.externalId, movie.id, movie.title]);

    // Reveal trailer with delay to allow iframe to buffer behind the backdrop
    const youtubeVideoId = trailerUrl ? getYouTubeVideoId(trailerUrl) : null;
    useEffect(() => {
        if (isVisible && youtubeVideoId && backdropLoaded) {
            // Wait for iframe to buffer behind the backdrop before crossfading
            trailerRevealTimerRef.current = setTimeout(() => {
                setShowTrailer(true);
            }, 1800); // 1.8s gives YouTube time to start playing
        } else {
            setShowTrailer(false);
        }
        return () => {
            if (trailerRevealTimerRef.current) {
                clearTimeout(trailerRevealTimerRef.current);
            }
        };
    }, [isVisible, youtubeVideoId, backdropLoaded]);

    // Preload backdrop image
    const mediaSrc = movie.backdropUrl || movie.posterUrl || '';
    useEffect(() => {
        if (!isVisible || !mediaSrc) return;
        setBackdropLoaded(false);
        const img = new Image();
        img.src = mediaSrc;
        if (img.complete) {
            setBackdropLoaded(true);
        } else {
            img.onload = () => setBackdropLoaded(true);
        }
    }, [isVisible, mediaSrc]);

    // Handle mounting/unmounting with delay for animation
    useEffect(() => {
        if (isVisible) {
            setIsRendered(true);
        } else {
            const timer = setTimeout(() => {
                setIsRendered(false);
                setBackdropLoaded(false);
                setShowTrailer(false);
            }, 300); // Match transition duration
            return () => clearTimeout(timer);
        }
    }, [isVisible]);

    // Calculate position based on viewport
    useEffect(() => {
        if (isVisible && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const previewWidth = 500;

            if (rect.left < previewWidth / 2) {
                setActualPosition('left');
            } else if (rect.right > viewportWidth - previewWidth / 2) {
                setActualPosition('right');
            } else {
                setActualPosition('center');
            }
        }
    }, [isVisible]);

    const handleMouseEnter = () => {
        if (disabled) return;
        timeoutRef.current = setTimeout(() => {
            setIsVisible(true);
        }, delay);
    };

    const handleMouseLeave = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        setIsVisible(false);
    };

    // Preview content to be rendered via portal
    const previewContent = (
        <div
            ref={previewRef}
            className="fixed pointer-events-auto"
            style={{
                width: '500px',
                zIndex: 2147483647, // Max z-index value
                top: triggerRef.current ? `${triggerRef.current.getBoundingClientRect().top + triggerRef.current.getBoundingClientRect().height / 2}px` : '0',
                transform: actualPosition === 'center' ? 'translate(-50%, -50%)' : 'translateY(-50%)',
                left: actualPosition === 'center'
                    ? `${triggerRef.current ? triggerRef.current.getBoundingClientRect().left + triggerRef.current.getBoundingClientRect().width / 2 : 0}px`
                    : actualPosition === 'left'
                        ? `${triggerRef.current ? triggerRef.current.getBoundingClientRect().left : 0}px`
                        : `${triggerRef.current ? triggerRef.current.getBoundingClientRect().right - 500 : 0}px`
            }}

        >
            <div
                className={`
                    bg-[#181818] rounded-lg overflow-hidden shadow-2xl shadow-black/50 
                    transition-all duration-300 ease-in-out origin-center
                    ${isVisible
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-95 translate-y-2 pointer-events-none'
                    }
                `}
            >
                {/* Media Section - Layered Crossfade: Backdrop → Trailer */}
                <div className="relative w-full h-[280px] overflow-hidden bg-[#181818]">
                    {/* Shimmer skeleton placeholder (visible while backdrop loads) */}
                    {!backdropLoaded && (
                        <div
                            className="absolute inset-0"
                            style={{
                                background: 'linear-gradient(90deg, #1a1a1a 25%, #2a2a2a 37%, #1a1a1a 63%)',
                                backgroundSize: '400% 100%',
                                animation: 'shimmer 1.4s ease infinite',
                            }}
                        />
                    )}
                    {/* Layer 1: Backdrop Image (always rendered, base layer) */}
                    <img
                        src={mediaSrc}
                        alt={movie.title}
                        className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
                        style={{ opacity: backdropLoaded ? 1 : 0 }}
                    />

                    {/* Layer 2: YouTube Trailer (mounted on top, crossfades in) */}
                    {youtubeVideoId && (
                        <div
                            className="absolute inset-0 overflow-hidden transition-opacity duration-700"
                            style={{ opacity: showTrailer ? 1 : 0 }}
                        >
                            <iframe
                                ref={iframeRef}
                                src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&loop=1&playlist=${youtubeVideoId}&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`}
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] pointer-events-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                style={{ border: 'none', minWidth: '140%', minHeight: '140%' }}
                            />
                        </div>
                    )}

                    {/* Mute toggle - only show when trailer is visible */}
                    {showTrailer && youtubeVideoId && (
                        <button
                            onClick={toggleMute}
                            className="absolute bottom-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white/80 hover:text-white transition-all"
                        >
                            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        </button>
                    )}
                    {/* Logo overlay at bottom-left - Protected from context menu */}
                    {logoUrl && (
                        <div
                            className="absolute bottom-4 left-4 z-10 max-w-[60%]"
                            onContextMenu={(e) => e.preventDefault()}
                        >
                            <img
                                src={logoUrl}
                                alt={movie.title}
                                className="max-h-14 w-auto object-contain drop-shadow-lg pointer-events-none select-none"
                                draggable="false"
                            />
                        </div>
                    )}
                    {/* Gradient fade */}
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#181818] to-transparent" />
                </div>

                {/* Content Section */}
                <div className="p-5 pt-0">
                    {/* Title */}
                    <h3 className="text-lg font-bold text-white mb-1 line-clamp-1">{movie.title}</h3>
                    {(movie.originalTitle || movie.subtitle) && (movie.originalTitle || movie.subtitle) !== movie.title && (
                        <p className="text-sm text-gray-400 mb-2 line-clamp-1">{movie.originalTitle || movie.subtitle}</p>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 mb-4">
                        {getWatchUrlId(movie) ? (
                            <NavigationLink
                                href={`/watch/${getWatchUrlId(movie)}`}
                                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-gray-200 text-black font-semibold text-sm rounded transition-colors"
                            >
                                <Play className="w-4 h-4 fill-black" />
                                <span>Xem ngay</span>
                            </NavigationLink>
                        ) : (
                            <button
                                disabled
                                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white/20 text-white/50 font-semibold text-sm rounded cursor-not-allowed"
                            >
                                <Play className="w-4 h-4 fill-white/50" />
                                <span>Sắp chiếu</span>
                            </button>
                        )}

                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleFavorite();
                            }}
                            disabled={isLoadingFavorite}
                            className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-colors ${isFavorite
                                ? 'border-white bg-white/10 text-white hover:bg-white/20'
                                : 'border-gray-500 hover:border-white text-white'
                                }`}
                            title={isFavorite ? 'Xóa khỏi danh sách yêu thích' : 'Thêm vào danh sách yêu thích'}
                        >
                            {isLoadingFavorite
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : isFavorite
                                    ? <Check className="w-4 h-4" />
                                    : <Heart className="w-4 h-4" />
                            }
                        </button>

                        <NavigationLink
                            href={`/movies/${getWatchUrlId(movie) || movie.externalId || movie.id}`}
                            className="w-10 h-10 rounded-full border-2 border-gray-500 hover:border-white flex items-center justify-center text-white transition-colors"
                        >
                            <Info className="w-4 h-4" />
                        </NavigationLink>
                    </div>

                    {/* Metadata Row - IMDb style (Glassmorphism) */}
                    <div className="flex items-center gap-3 text-sm font-medium mb-3">
                        {/* IMDb Badge */}
                        {movie.rating && movie.rating > 0 && (
                            <span className="px-2 py-0.5 bg-[#e5b52a] text-black text-xs font-bold rounded-sm">
                                IMDb {movie.rating.toFixed(1)}
                            </span>
                        )}

                        {/* Age Rating */}
                        <span className="px-2 py-0.5 border border-white/40 rounded text-gray-200 text-xs">
                            {movie.ageRating || '13+'}
                        </span>

                        {/* Year */}
                        <span className="text-white font-bold text-sm">
                            {movie.year || '2026'}
                        </span>

                        {/* Quality badge */}
                        <span className="px-2 py-0.5 bg-[#0057e3] text-white text-xs font-bold rounded-sm">
                            {movie.quality || 'HD'}
                        </span>
                    </div>

                    {/* Genres */}
                    {movie.genres && movie.genres.length > 0 && (
                        <GenreTags genres={movie.genres} />
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div
            ref={triggerRef}
            className="relative block w-full h-full hover-preview-trigger"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            {children}

            {/* Preview Popup - Rendered via Portal to body */}
            {isMounted && isRendered && createPortal(previewContent, document.body)}
        </div>
    );
}

export default HoverPreviewCard;
