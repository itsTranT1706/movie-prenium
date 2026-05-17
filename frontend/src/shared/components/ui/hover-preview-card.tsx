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
    delay = 400, // Reduced from 800ms to 400ms for snappier feel
    disabled = false,
}: HoverPreviewCardProps) {
    const { isAuthenticated } = useAuth();
    const [isVisible, setIsVisible] = useState(false);
    const [isRendered, setIsRendered] = useState(false); // Controls mounting for exit animation
    const [isMuted, setIsMuted] = useState(true);
    const [actualPosition, setActualPosition] = useState<'left' | 'right' | 'center'>('center');
    const [isMounted, setIsMounted] = useState(false);
    const triggerRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const trailerRevealTimerRef = useRef<NodeJS.Timeout | null>(null);
    const hasFetchedDataRef = useRef(false);

    // Check if we already have sufficient data from props to skip the loading skeleton
    const hasSufficientData = !!(movie.genres?.length && movie.year && movie.rating);
    const [isDataLoaded, setIsDataLoaded] = useState(hasSufficientData);
    
    // Check if we need to fetch anything at all
    const needsMoreData = !movie.trailerUrl || !movie.logoUrl || !movie.genres?.length;
    
    const [trailerUrl, setTrailerUrl] = useState<string | undefined>(movie.trailerUrl);
    const [logoUrl, setLogoUrl] = useState<string | undefined>(movie.logoUrl);
    
    // Initialize backdropLoaded to true if we have data to completely bypass the initial shimmer frame
    const [backdropLoaded, setBackdropLoaded] = useState(hasSufficientData);
    const [showTrailer, setShowTrailer] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    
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

    // Fetch missing data when hovered (Pre-fetch during hover delay)
    const [fetchedMovie, setFetchedMovie] = useState<Partial<MoviePreviewData>>({});

    // Use effectively fetched IDs for favorite check to ensure consistency
    const effectiveId = getWatchUrlId(fetchedMovie as any) || fetchedMovie.slug || movie.slug || movie.id;

    const { isFavorite, isLoadingFavorite, toggleFavorite } = useFavorite(effectiveId, {
        movieData: {
            title: movie.title,
            mediaType: movie.mediaType || 'movie',
            posterUrl: movie.posterUrl,
            backdropUrl: movie.backdropUrl,
            description: movie.description,
            year: movie.year,
            rating: movie.rating,
            genres: movie.genres
        }
    });
    
    useEffect(() => {
        let isMounted = true;
        let fetchTimer: NodeJS.Timeout;

        if (isHovered && !hasFetchedDataRef.current) {
            // If we have everything we need, don't even trigger the fetch timer
            if (!needsMoreData) {
                hasFetchedDataRef.current = true;
                setIsDataLoaded(true);
                return;
            }

            // Wait 150ms before fetching to avoid spamming API on quick mouse swipes
            fetchTimer = setTimeout(() => {
                const fetchData = async () => {
                    try {
                        hasFetchedDataRef.current = true;
                        const tmdbId = getWatchUrlId(movie as any) || movie.slug || movie.id;
                        const response = await apiClient.getMovieDetails(tmdbId, true);
                        if (isMounted && response.success && response.data) {
                            const movieDetail = response.data;
                            setFetchedMovie({
                                id: movieDetail.id,
                                externalId: movieDetail.externalId,
                                trailerUrl: movieDetail.trailerUrl,
                                logoUrl: movieDetail.logoUrl,
                                genres: movieDetail.genres,
                                year: movieDetail.year,
                                rating: movieDetail.rating,
                                quality: movieDetail.quality,
                                ageRating: movieDetail.ageRating,
                                duration: movieDetail.duration,
                                episodeCurrent: movieDetail.episodeCurrent,
                                lang: movieDetail.lang,
                            });
                            if (movieDetail.trailerUrl) setTrailerUrl(movieDetail.trailerUrl);
                            if (movieDetail.logoUrl) setLogoUrl(movieDetail.logoUrl);
                        }
                    } catch (error) {
                        console.error(`Failed to fetch preview data for ${movie.title}:`, error);
                    } finally {
                        if (isMounted) {
                            setIsDataLoaded(true);
                        }
                    }
                };
                fetchData();
            }, 150);
        } else if (isHovered && hasFetchedDataRef.current) {
            // Already fetched or fetching
            setIsDataLoaded(true);
        }

        if (!isHovered) {
            // Reset state when hover ends
            hasFetchedDataRef.current = false;
            setIsDataLoaded(hasSufficientData);
        }

        return () => {
            isMounted = false;
            clearTimeout(fetchTimer);
        };
    }, [isHovered, movie.externalId, movie.id, movie.title]);

    // Merge original movie data with fetched data

    const displayMovie = {
        ...movie,
        ...fetchedMovie,
        // Keep original if fetched is missing
        genres: fetchedMovie.genres || movie.genres,
        trailerUrl: trailerUrl || movie.trailerUrl,
        logoUrl: logoUrl || movie.logoUrl,
    };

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

    // Preload backdrop image and prevent flickering if already in cache
    const mediaSrc = movie.backdropUrl || movie.posterUrl || '';
    const lastMediaSrcRef = useRef<string>('');

    useEffect(() => {
        if (!isVisible || !mediaSrc) return;
        
        // If the source hasn't changed, don't reset the loaded state to avoid flickering
        if (mediaSrc === lastMediaSrcRef.current && backdropLoaded) return;
        
        lastMediaSrcRef.current = mediaSrc;
        
        const img = new Image();
        img.src = mediaSrc;
        
        if (img.complete) {
            setBackdropLoaded(true);
        } else {
            setBackdropLoaded(false); // Only reset if not in cache
            img.onload = () => setBackdropLoaded(true);
        }
    }, [isVisible, mediaSrc, backdropLoaded]);

    // Handle mounting/unmounting with delay for animation
    useEffect(() => {
        if (isVisible) {
            setIsRendered(true);
        } else {
            const timer = setTimeout(() => {
                setIsRendered(false);
                setBackdropLoaded(hasSufficientData); // Reset to optimistic state
                setShowTrailer(false);
            }, 200); // Match transition duration
            return () => clearTimeout(timer);
        }
    }, [isVisible, hasSufficientData]);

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
        setIsHovered(true);
        timeoutRef.current = setTimeout(() => {
            setIsVisible(true);
        }, delay);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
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
                    transition-all duration-200 ease-out origin-center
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
                        alt={displayMovie.title}
                        className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200"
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
                    <h3 className="text-lg font-bold text-white mb-1 line-clamp-1">{displayMovie.title}</h3>
                    {(displayMovie.originalTitle || displayMovie.subtitle) && (displayMovie.originalTitle || displayMovie.subtitle) !== displayMovie.title && (
                        <p className="text-sm text-gray-400 mb-2 line-clamp-1">{displayMovie.originalTitle || displayMovie.subtitle}</p>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 mb-4">
                        {(getWatchUrlId(displayMovie as any) && (displayMovie.episodeCurrent || displayMovie.lang)) ? (
                            <NavigationLink
                                href={`/watch/${getWatchUrlId(displayMovie as any)}`}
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
                            href={`/movies/${getWatchUrlId(displayMovie as any) || displayMovie.slug || displayMovie.id}`}
                            className="w-10 h-10 rounded-full border-2 border-gray-500 hover:border-white flex items-center justify-center text-white transition-colors"
                        >
                            <Info className="w-4 h-4" />
                        </NavigationLink>
                    </div>

                    {/* Metadata Row - IMDb style (Glassmorphism) & Genres */}
                    {!isDataLoaded ? (
                        <div className="animate-pulse">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-16 h-5 bg-[#f5c518]/20 rounded-sm"></div>
                                <div className="w-8 h-5 bg-white/10 border border-white/20 rounded-sm"></div>
                                <div className="w-10 h-5 bg-white/10 rounded-sm"></div>
                                <div className="w-14 h-5 bg-blue-600/20 rounded-sm"></div>
                                <div className="w-14 h-5 bg-emerald-600/20 rounded-sm"></div>
                            </div>
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-14 h-3 bg-white/10 rounded-full"></div>
                                <div className="w-2 h-2 bg-white/10 rounded-full"></div>
                                <div className="w-16 h-3 bg-white/10 rounded-full"></div>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-in fade-in duration-300">
                            <div className="flex items-center gap-3 text-sm font-medium mb-3">
                                {/* IMDb Badge */}
                                {displayMovie.rating && displayMovie.rating > 0 && (
                                    <span className="px-2 py-0.5 bg-[#f5c518] text-black text-xs font-bold rounded-sm">
                                        IMDb {displayMovie.rating.toFixed(1)}
                                    </span>
                                )}

                                {/* Age Rating */}
                                <span className="px-2 py-0.5 border border-white/40 rounded text-white text-xs">
                                    {displayMovie.ageRating || '13+'}
                                </span>

                                {/* Year */}
                                {displayMovie.year && (
                                    <span className="text-white font-bold text-sm">
                                        {displayMovie.year}
                                    </span>
                                )}

                                {/* Quality badge */}
                                <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-bold rounded-sm uppercase">
                                    {displayMovie.quality || 'HD'}
                                </span>

                                {/* Episode Current */}
                                {displayMovie.episodeCurrent && (
                                    <span className="px-2 py-0.5 bg-emerald-600 text-white text-xs font-bold rounded-sm">
                                        {displayMovie.episodeCurrent}
                                    </span>
                                )}
                            </div>

                            {/* Genres */}
                            {displayMovie.genres && displayMovie.genres.length > 0 && (
                                <GenreTags genres={displayMovie.genres} variant="minimal" />
                            )}
                        </div>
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
