'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Play, X, Languages } from 'lucide-react';
import { HoverPreviewCard, type MoviePreviewData } from './hover-preview-card';
import { CinematicFallback } from './cinematic-fallback';
import { ExclusiveBadge } from './exclusive-badge';
import { getRandomImage, optimizeImageUrl } from '@/shared/lib/utils/image-utils';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';
import { useQuery } from '@tanstack/react-query';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';
import { useAuth } from '@/features/auth';
import type { FilmInfo } from '@/shared/lib/film-info';

export interface Movie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    originalTitle?: string;
    subtitle?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    backdrops?: string[];
    posters?: string[];
    trailerUrl?: string;
    rating?: number;
    year?: number;
    quality?: string;
    isNew?: boolean;
    genres?: string[];
    duration?: string;
    ageRating?: string;
    mediaType?: 'movie' | 'tv';
    episodeCurrent?: string;
    lang?: string;
    provider?: string;
    isBilingual?: boolean;
    /** We host a copy of it ourselves. */
    isExclusive?: boolean;
    info?: FilmInfo;
}

interface MovieCardProps {
    movie: Movie;
    /** Enable hover preview (default: true) */
    enablePreview?: boolean;
    /** Priority loading for first few cards (default: false) */
    priority?: boolean;
    /** Layout variant: 'poster' (2:3) or 'backdrop' (16:10). Title is rendered below in backdrop variant. */
    layout?: 'poster' | 'backdrop';
    /** Optional custom aspect ratio class, overrides layout default */
    aspectRatioClass?: string;
    /** Optional remove handler, renders a close button at top-right if provided */
    onRemove?: () => void;
    /** Highlight card when active */
    isActive?: boolean;
}


/**
 * Movie Card Component
 * - Compact, tight sizing
 * - Premium streaming platform style
 * - Smooth hover animations
 * - Netflix-style hover preview
 * - Skeleton loading state
 */
export default function MovieCard({ movie, enablePreview = true, priority = false, layout = 'poster', aspectRatioClass, onRemove, isActive = false }: MovieCardProps) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const isDesktop = useMediaQuery('(min-width: 1024px) and (hover: hover)');

    // Default aspects
    const defaultAspect = layout === 'backdrop' ? 'aspect-[16/9]' : 'aspect-[2/3]';
    const aspectClass = aspectRatioClass || defaultAspect;

    const { isAuthenticated } = useAuth();
    
    // Fetch continue watching history globally
    const { data: continueWatchingItems = [] } = useQuery<any[]>({
        queryKey: ['watch-history', 'continue-watching'],
        queryFn: () => watchHistoryService.getContinueWatching(20),
        enabled: isAuthenticated,
    });

    const watchProgress = useMemo(() => {
        return continueWatchingItems.find((item: any) => {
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
    }, [continueWatchingItems, movie]);

    const progressPercent = useMemo(() => {
        if (!watchProgress) return 0;
        const wt = watchProgress.watchedTime ?? 0;
        const dur = watchProgress.duration ?? 0;
        if (!dur) return 0;
        return Math.min(100, Math.round((wt / dur) * 100));
    }, [watchProgress]);

    // For backdrop layout, strictly use backdrop images only (no poster fallback).
    const rawPoster = layout === 'backdrop'
        ? getRandomImage(movie.backdrops, movie.backdropUrl)  // NO fallback to posterUrl
        : getRandomImage(movie.posters, movie.posterUrl);
    const rawBackdrop = getRandomImage(movie.backdrops, movie.backdropUrl);

    // Use smaller sizes on mobile (w300/w500) and standard (w500/w780) on desktop
    const displayPoster = useMemo(() => {
        if (layout === 'backdrop') {
            // Use backdrop image directly, optimized for landscape
            return optimizeImageUrl(rawBackdrop, isDesktop ? 'w780' : 'w500' as any);
        }
        const size = isDesktop ? 'w500' : 'w300';
        return optimizeImageUrl(rawPoster, size as any);
    }, [rawPoster, rawBackdrop, layout, isDesktop]);
    const displayBackdrop = useMemo(() => optimizeImageUrl(rawBackdrop, isDesktop ? 'w780' : 'w500'), [rawBackdrop, isDesktop]);

    // Use slug.hash format for links, fallback to externalId or internal ID
    const movieLink = getWatchUrlId(movie as any) || movie.slug || '';

    // Convert Movie to MoviePreviewData
    const previewData: MoviePreviewData = {
        id: movie.id,
        externalId: movie.externalId,
        title: movie.title,
        originalTitle: movie.originalTitle,
        posterUrl: displayPoster,
        backdropUrl: displayBackdrop,
        logoUrl: movie.logoUrl,
        trailerUrl: movie.trailerUrl,
        year: movie.year,
        genres: movie.genres,
        duration: movie.duration,
        ageRating: movie.ageRating,
        isExclusive: movie.isExclusive,
        info: movie.info,
        quality: movie.quality,
        rating: movie.rating,
        mediaType: movie.mediaType,
        episodeCurrent: movie.episodeCurrent,
        slug: movie.slug,
        provider: movie.provider,
    };

    // Get language badges
    const langBadges = formatLanguageBadges(movie.lang, movie.isBilingual);

    const cardContent = (
        <div className="group/card relative w-full">
            <Link
                href={`/movies/${movieLink}`}
                className="block"
            >
                <div className={`relative w-full ${aspectClass} overflow-hidden rounded-lg bg-gray-800 ${isDesktop ? 'shadow-md' : 'shadow-sm'} ${isActive ? 'border-[3.5px] border-white shadow-[0_0_25px_rgba(255,255,255,0.5)] z-20' : ''}`}>
                    {/* Skeleton Loading Placeholder */}
                    {!imageLoaded && !imageError && displayPoster && (
                        <div className="absolute inset-0 bg-gray-800" />
                    )}

                    {/* Poster Image */}
                    {displayPoster && !imageError ? (
                        <img
                            src={displayPoster}
                            alt={movie.title}
                            className={`w-full h-full transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                            loading={priority ? "eager" : "lazy"}
                            decoding="async"
                            onLoad={() => setImageLoaded(true)}
                            onError={() => setImageError(true)}
                            style={{
                                objectFit: layout === 'backdrop' ? 'contain' : 'cover',
                                objectPosition: 'center',
                                width: '100%',
                                height: '100%',
                                background: layout === 'backdrop' ? '#000' : undefined,
                            }}
                        />
                    ) : (
                        <CinematicFallback 
                            title={movie.title} 
                            variant={layout}
                        />
                    )}

                    {/* Badges - Compact */}
                    <div className="absolute top-0 left-0 flex flex-col items-start z-10">
                        {(movie.quality || movie.isBilingual) && (
                            movie.isBilingual ? (
                                <div className="flex items-center overflow-hidden rounded-br-xl text-[9px] font-black uppercase tracking-wider bg-black/85 border-r border-b border-white/10">
                                    <span className="bg-gradient-to-r from-purple-500/30 via-purple-600/15 to-transparent text-purple-300 pl-2.5 pr-4 py-1 [clip-path:polygon(0_0,100%_0,85%_100%,0_100%)] flex items-center justify-center">
                                        <Languages className="w-[16px] h-[16px] text-purple-300/90 stroke-[2.5]" />
                                    </span>
                                    <span className="text-white px-1.5 py-1 -ml-1.5 pl-2">
                                        {movie.quality || 'HD'}
                                    </span>
                                </div>
                            ) : (
                                <span className="px-2 py-1 bg-black/80 text-white text-[10px] font-bold tracking-wider rounded-br-2xl uppercase border-r border-b border-white/10">
                                    {movie.quality}
                                </span>
                            )
                        )}
                        {movie.isExclusive && <ExclusiveBadge className="mt-2 ml-2" />}
                    </div>

                    {/* Active playing indicator (Bottom-left corner wave animation) */}
                    {isActive && (
                        <div className="absolute bottom-0 left-0 z-30 bg-white text-black p-1.5 pt-2 px-2.5 rounded-tr-md flex items-end gap-[1.5px] h-[28px] shadow-[0_0_15px_rgba(255,255,255,0.4)]">
                            <style dangerouslySetInnerHTML={{__html: `
                                @keyframes eq-bar-1 { 0% { transform: scaleY(0.25); } 100% { transform: scaleY(1); } }
                                @keyframes eq-bar-2 { 0% { transform: scaleY(0.45); } 100% { transform: scaleY(1); } }
                                @keyframes eq-bar-3 { 0% { transform: scaleY(0.15); } 100% { transform: scaleY(1); } }
                            `}} />
                            <span className="w-[4px] h-3.5 bg-black origin-bottom rounded-t-[1px]" style={{ animation: 'eq-bar-1 0.6s ease-in-out infinite alternate' }} />
                            <span className="w-[4px] h-3.5 bg-black origin-bottom rounded-t-[1px]" style={{ animation: 'eq-bar-2 0.45s ease-in-out infinite alternate' }} />
                            <span className="w-[4px] h-3.5 bg-black origin-bottom rounded-t-[1px]" style={{ animation: 'eq-bar-3 0.55s ease-in-out infinite alternate' }} />
                        </div>
                    )}
                    
                    {/* Language Badges - Split Style - Bottom Center (Flush with edge) */}
                    {(langBadges.length > 0 || previewData.episodeCurrent) && (
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-xs z-20 leading-none font-medium">
                            <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                {langBadges.length > 0 ? langBadges.map((badge) => (
                                    <div
                                        key={badge}
                                        className={`px-2.5 py-1.5 ${getBadgeColor(badge)} text-white flex items-center shadow-sm`}
                                    >
                                        <span>{badge}</span>
                                        {previewData.episodeCurrent && (
                                            <>
                                                <span className="opacity-80 text-xs">.</span>
                                                <span>{previewData.episodeCurrent?.match(/\d+(?:\/\d+)?/)?.[0] || 'Full'}</span>
                                            </>
                                        )}
                                    </div>
                                )) : previewData.episodeCurrent && (
                                    <div className="px-2.5 py-1.5 bg-blue-600/90 backdrop-blur-md text-white flex items-center gap-1 shadow-sm font-medium">
                                        <span>Tập {previewData.episodeCurrent?.match(/\d+(?:\/\d+)?/)?.[0] || 'Full'}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}


                    {/* Gradient Overlay for Backdrop layout */}
                    {layout === 'backdrop' && displayPoster && !imageError && (
                        <div className={`absolute inset-0 bg-gradient-to-t from-pink-500/30 via-transparent to-black/40 opacity-60 group-hover/card:opacity-40 transition-opacity`} />
                    )}
 
                    {/* Progress Bar (if watched) */}
                    {watchProgress && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-20">
                            <div className="h-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)] transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                        </div>
                    )}
 
                    {/* Remove button */}
                    {onRemove && (
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onRemove();
                            }}
                            className="absolute top-2.5 right-2.5 z-30 w-7 h-7 bg-white hover:bg-neutral-100 text-black rounded-md flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-90 cursor-pointer"
                            title="Xóa khỏi danh sách"
                        >
                            <X className="w-3.5 h-3.5" strokeWidth={3} />
                        </button>
                    )}
 
                </div>

                {/* Title */}
                <div className={`mt-2 w-full text-center ${layout === 'backdrop' ? 'mt-1.5' : ''}`}>
                    <h3 className={`font-medium ${layout === 'backdrop' ? 'text-xs md:text-sm lg:text-base text-white group-hover/card:text-gray-200' : 'text-xs sm:text-sm text-gray-300 group-hover/card:text-white'} line-clamp-2 transition-colors leading-tight`}>
                        {movie.title}
                    </h3>
                    {/* Only show secondary info on desktop or backdrop layout to keep mobile grid clean */}
                    {(isDesktop || layout === 'backdrop') && (
                        <p className={`text-[10px] ${layout === 'backdrop' ? 'md:text-xs lg:text-sm' : 'sm:text-xs'} text-gray-500 mt-0.5 line-clamp-1`}>
                            {movie.originalTitle || movie.year}
                        </p>
                    )}
                </div>
            </Link>
        </div>
    );

    // Wrap with HoverPreviewCard if enabled and on desktop
    if (enablePreview && isDesktop) {
        return (
            <HoverPreviewCard movie={previewData} delay={600}>
                {cardContent}
            </HoverPreviewCard>
        );
    }

    return cardContent;
}
