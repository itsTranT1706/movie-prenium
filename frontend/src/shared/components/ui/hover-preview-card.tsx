'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';
import { GenreTags } from './genre-tags';
import { NavigationLink } from './navigation-link';
import { Play, Heart, Info, Volume2, VolumeX, Check, Loader2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import { useAuth } from '@/features/auth';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { useQuery } from '@tanstack/react-query';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';
import { ageLabel, mainScore, type FilmInfo } from '@/shared/lib/film-info';
import { ScoreName } from '@/shared/components/ui/score-name';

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
    isExclusive?: boolean;
    info?: FilmInfo;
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

    // Check if we already have sufficient data from props to skip the loading skeleton
    const hasSufficientData = !!(movie.genres?.length && movie.year && movie.rating);
    
    // Check if we need to fetch anything at all
    const needsMoreData = !movie.trailerUrl || !movie.logoUrl || !movie.genres?.length;
    
    // Initialize backdropLoaded to true if we have data to completely bypass the initial shimmer frame
    const [backdropLoaded, setBackdropLoaded] = useState(hasSufficientData);
    const [showTrailer, setShowTrailer] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [debouncedIsHovered, setDebouncedIsHovered] = useState(false);
    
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

    // Debounce hover state to avoid calling API on quick mouse swipes
    useEffect(() => {
        if (!isHovered) {
            setDebouncedIsHovered(false);
            return;
        }
        const timer = setTimeout(() => {
            setDebouncedIsHovered(true);
        }, 150);
        return () => clearTimeout(timer);
    }, [isHovered]);

    const slug = movie.slug || '';

    // React Query to fetch movie details when hovered
    const { data: movieDetailResponse, isLoading: isQueryLoading } = useQuery({
        queryKey: ['movies', 'preview', slug],
        queryFn: () => apiClient.getMovieDetails(slug, true),
        enabled: debouncedIsHovered && needsMoreData && !!slug,
        staleTime: 60 * 1000,
    });

    const movieDetail = movieDetailResponse?.success ? movieDetailResponse.data : null;
    const effectiveId = movie.externalId || movieDetail?.id || movie.id;

    const { isFavorite, isLoadingFavorite, toggleFavorite } = useFavorite(effectiveId, {
        movieData: {
            title: movie.title,
            mediaType: movie.mediaType || 'movie',
            posterUrl: movie.posterUrl,
            backdropUrl: movie.backdropUrl,
            year: movie.year,
            rating: movie.rating,
            genres: movie.genres,
            externalId: movie.externalId,
            slug: movie.slug
        }
    });

    const trailerUrl = movieDetail?.trailerUrl || movie.trailerUrl;
    const logoUrl = movieDetail?.logoUrl || movie.logoUrl;
    const isDataLoaded = !needsMoreData || (!isQueryLoading && (!!movieDetail || !debouncedIsHovered));

    // Fetch continue watching history globally
    const { data: continueWatchingItems = [] } = useQuery<any[]>({
        queryKey: ['watch-history', 'continue-watching'],
        queryFn: () => watchHistoryService.getContinueWatching(20),
        enabled: isAuthenticated,
    });

    const watchProgress = continueWatchingItems.find((item: any) => {
        const m = item.movie;
        if (!m) return false;
        return (
            (m.id && effectiveId && m.id === effectiveId) ||
            (m.externalId && movie.externalId && m.externalId === movie.externalId) ||
            (m.slug && movie.slug && m.slug === movie.slug) ||
            (m.id && movie.externalId && m.id === movie.externalId) ||
            (m.externalId && effectiveId && m.externalId === effectiveId)
        );
    });

    const progressPercent = (() => {
        if (!watchProgress) return 0;
        const wt = watchProgress.watchedTime ?? 0;
        const dur = watchProgress.duration ?? 0;
        if (!dur) return 0;
        return Math.min(100, Math.round((wt / dur) * 100));
    })();

    const displayMovie = {
        ...movie,
        trailerUrl,
        logoUrl,
    };
    const score = mainScore(movie);
    const age = ageLabel(movie, '13+');

    // Reveal trailer with delay to allow iframe to buffer behind the backdrop
    const youtubeVideoId = trailerUrl ? getYouTubeVideoId(trailerUrl) : null;
    useEffect(() => {
        if (isVisible && youtubeVideoId && backdropLoaded) {
            // Wait for iframe to buffer behind the backdrop before crossfading
            trailerRevealTimerRef.current = setTimeout(() => {
                setShowTrailer(true);
                
                // Force high quality via postMessage since vq parameter is often ignored
                if (iframeRef.current?.contentWindow) {
                    iframeRef.current.contentWindow.postMessage(
                        JSON.stringify({ event: 'command', func: 'setPlaybackQuality', args: ['hd1080'] }),
                        '*'
                    );
                }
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
        // Extra safeguard: prevent opening preview on mobile and touch devices
        if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
            return;
        }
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
                                src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&loop=1&playlist=${youtubeVideoId}&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&vq=hd1080&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`}
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] pointer-events-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                style={{ border: 'none', minWidth: '140%', minHeight: '140%' }}
                            />
                            {/* Intercept all clicks and taps so YouTube controls are never triggered */}
                            <div className="absolute inset-0 z-10 bg-transparent" />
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
                        <NavigationLink
                            href={watchProgress ? `/watch/${getWatchUrlId(displayMovie as any) || displayMovie.slug || ''}${watchProgress.episodeNumber ? `?ep=${watchProgress.episodeNumber}` : ''}${watchProgress.serverName ? `&sv=${watchProgress.serverName}` : ''}` : `/watch/${getWatchUrlId(displayMovie as any) || displayMovie.slug || ''}`}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-gray-200 text-black font-semibold text-sm rounded-full transition-colors relative overflow-hidden"
                        >
                            {watchProgress && (
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10">
                                    <div className="h-full bg-red-600 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                                </div>
                            )}
                            <Play className="w-4 h-4 fill-black" />
                            <span>{watchProgress ? (watchProgress.episodeNumber ? `Tiếp tục T${watchProgress.episodeNumber}` : 'Tiếp tục') : 'Xem ngay'}</span>
                        </NavigationLink>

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
                            href={`/movies/${getWatchUrlId(displayMovie as any) || displayMovie.slug || ''}`}
                            className="w-10 h-10 rounded-full border-2 border-gray-500 hover:border-white flex items-center justify-center text-white transition-colors"
                        >
                            <Info className="w-4 h-4" />
                        </NavigationLink>
                    </div>

                    {/* Metadata Row - IMDb style (Glassmorphism) & Genres */}
                    <div className="animate-in fade-in duration-300">
                        <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium mb-3">
                            {/* Score */}
                            {score && (
                                <span className="px-2 py-0.5 bg-transparent text-[#fcf6ba] text-xs font-extrabold rounded-sm border border-[#d4af37] shadow-[0_0_8px_rgba(212,175,55,0.3)]">
                                    <ScoreName {...score} isExclusive={movie.isExclusive} className="h-3" /> {score.value}
                                </span>
                            )}

                            {/* Age Rating */}
                            {age && (
                                <span className="px-1.5 py-0.5 border border-white/80 bg-transparent text-white text-[11px] font-bold rounded-sm">
                                    {age}
                                </span>
                            )}

                            {/* Year */}
                            {displayMovie.year && (
                                <span className="text-white font-bold text-sm">
                                    {displayMovie.year}
                                </span>
                            )}

                            {/* Quality badge */}
                            <span className="px-1.5 py-0.5 border border-white/80 bg-transparent text-white text-[11px] font-bold rounded-sm uppercase">
                                {displayMovie.quality || 'HD'}
                            </span>

                            {/* Episode Current */}
                            {displayMovie.episodeCurrent && (
                                <span className="px-1.5 py-0.5 border border-white/80 bg-transparent text-white text-[11px] font-bold rounded-sm">
                                    {displayMovie.episodeCurrent}
                                </span>
                            )}
                        </div>

                        {/* Genres */}
                        {displayMovie.genres && displayMovie.genres.length > 0 && (
                            <GenreTags genres={displayMovie.genres} variant="minimal" />
                        )}
                    </div>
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
