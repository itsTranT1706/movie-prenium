'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { HoverPreviewCard, type MoviePreviewData } from './hover-preview-card';
import { CinematicFallback } from './cinematic-fallback';
import { getRandomImage, optimizeImageUrl } from '@/shared/lib/utils/image-utils';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';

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
}


/**
 * Movie Card Component
 * - Compact, tight sizing
 * - Premium streaming platform style
 * - Smooth hover animations
 * - Netflix-style hover preview
 * - Skeleton loading state
 */
export default function MovieCard({ movie, enablePreview = true, priority = false, layout = 'poster', aspectRatioClass }: MovieCardProps) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const isDesktop = useMediaQuery('(min-width: 1024px) and (hover: hover)');

    // Default aspects
    const defaultAspect = layout === 'backdrop' ? 'aspect-[16/10]' : 'aspect-[2/3]';
    const aspectClass = aspectRatioClass || defaultAspect;

    // Use backdrop normally for backdrop layout, else use poster. Optimize sizes.
    const rawPoster = layout === 'backdrop' ? getRandomImage(movie.backdrops, movie.backdropUrl || movie.posterUrl) : getRandomImage(movie.posters, movie.posterUrl);
    const rawBackdrop = getRandomImage(movie.backdrops, movie.backdropUrl);

    // Use w500 for posters, w780 for backdrops in this component size
    const displayPoster = useMemo(() => optimizeImageUrl(rawPoster, layout === 'backdrop' ? 'w780' : 'w500'), [rawPoster, layout]);
    const displayBackdrop = useMemo(() => optimizeImageUrl(rawBackdrop, 'w780'), [rawBackdrop]);

    // Use slug.hash format for links, fallback to externalId or internal ID
    const movieLink = getWatchUrlId(movie as any) || movie.slug || movie.id;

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
        quality: movie.quality,
        rating: movie.rating,
        mediaType: movie.mediaType,
        episodeCurrent: movie.episodeCurrent,
        slug: movie.slug,
        provider: movie.provider,
    };

    // Get language badges
    const langBadges = formatLanguageBadges(movie.lang);

    const cardContent = (
        <div className="group/card relative w-full">
            <Link
                href={`/movies/${movieLink}`}
                className="block"
            >
                {/* Poster Container - Fixed aspect ratio */}
                <div className={`relative w-full ${aspectClass} overflow-hidden rounded-lg bg-gray-800 ring-1 ring-white/10 shadow-lg`}>
                    {/* Skeleton Loading Placeholder */}
                    {!imageLoaded && !imageError && displayPoster && (
                        <div className="absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-800 to-gray-700 animate-pulse">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skeleton-shimmer" />
                        </div>
                    )}

                    {/* Poster Image */}
                    {displayPoster && !imageError ? (
                        <img
                            src={displayPoster}
                            alt={movie.title}
                            className={`w-full h-full object-cover transition-all duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'
                                }`}
                            loading={priority ? "eager" : "lazy"}
                            decoding="async"
                            onLoad={() => setImageLoaded(true)}
                            onError={() => setImageError(true)}
                            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                        />
                    ) : (
                        <CinematicFallback 
                            title={movie.title} 
                            showTitle={true} 
                            logoClassName={layout === 'backdrop' ? 'w-1/4 max-w-[80px]' : 'w-2/3 max-w-[120px] mb-3'}
                        />
                    )}

                    {/* Badges - Compact */}
                    <div className="absolute top-0 left-0 flex flex-col items-start z-10">
                        {movie.quality && (
                            <span className="px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tracking-wider rounded-br-2xl shadow-sm uppercase border-r border-b border-white/10">
                                {movie.quality}
                            </span>
                        )}
                    </div>

                    {/* Language Badges - Split Style - Bottom Center (Flush with edge) */}
                    {langBadges.length > 0 && (
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-[10px] font-bold z-20 leading-none">
                            <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                {langBadges.map((badge) => (
                                    <div
                                        key={badge}
                                        className={`px-2 py-1.5 ${getBadgeColor(badge)} text-white flex items-center gap-1 font-extrabold shadow-sm`}
                                    >
                                        <span>{badge}</span>
                                        {previewData.episodeCurrent && (
                                            <>
                                                <span className="opacity-80 text-[10px] mx-0.5 font-bold">-</span>
                                                <span>{previewData.episodeCurrent?.replace(/\D/g, '') || 'Full'}</span>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}


                    {/* Gradient Overlay for Backdrop layout */}
                    {layout === 'backdrop' && (
                        <div className={`absolute inset-0 bg-gradient-to-t from-pink-500/30 via-transparent to-black/40 opacity-60 group-hover/card:opacity-40 transition-opacity`} />
                    )}

                </div>

                {/* Title */}
                <div className={`mt-2 w-full text-center ${layout === 'backdrop' ? 'mt-1.5' : ''}`}>
                    <h3 className={`font-medium ${layout === 'backdrop' ? 'text-xs md:text-sm lg:text-base text-white group-hover/card:text-gray-200' : 'text-xs sm:text-sm text-gray-300 group-hover/card:text-white'} line-clamp-2 transition-colors leading-tight`}>
                        {movie.title}
                    </h3>
                    <p className={`text-[10px] ${layout === 'backdrop' ? 'md:text-xs lg:text-sm' : 'sm:text-xs'} text-gray-500 mt-0.5 line-clamp-1`}>
                        {layout === 'backdrop' ? (movie.originalTitle || movie.subtitle) : movie.year}
                    </p>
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
