'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { FilmInfo } from '@/shared/lib/film-info';
import {
    HoverPreviewCard,
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNavigation,
    ViewAllLink,
    CinematicFallback,
    type CarouselApi
} from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';
import { Languages } from 'lucide-react';

interface Top10Movie {
    id: string;
    externalId?: string;
    slug?: string;
    provider?: string;
    rank: number;
    title: string;
    subtitle?: string;
    posterUrl: string;
    backdropUrl?: string;
    ageRating?: string;
    isExclusive?: boolean;
    info?: FilmInfo;
    year: number;
    duration?: string;
    quality?: string;
    lang?: string;
    isBilingual?: boolean;
    isNew?: boolean;
    episodeCurrent?: string;
    logoUrl?: string;
}

interface Top10MoviesSectionProps {
    title?: string;
    movies?: Top10Movie[];
    viewAllHref?: string;
}

function getRankGradient(rank: number): string {
    switch (rank) {
        case 1: return 'from-white via-zinc-100 to-zinc-400';
        case 2: return 'from-zinc-300 via-zinc-100 to-zinc-400';
        case 3: return 'from-amber-400 via-orange-500 to-amber-700';
        default: return 'from-zinc-500 via-zinc-400 to-zinc-600';
    }
}

export default function Top10MoviesSection({
    title = 'Top 10 Phim Lẻ',
    movies = [],
    viewAllHref,
}: Top10MoviesSectionProps) {
    const [api, setApi] = useState<CarouselApi>();

    return (
        <section className="py-4 lg:py-6 overflow-hidden">
            {/* SVG Masks for PERFECTLY Rounded Slanted Edges */}
            <svg width="0" height="0" className="absolute">
                <defs>
                    <clipPath id="mask-even" clipPathUnits="objectBoundingBox">
                        {/* Slant UP: Low on Left (0.15), High on Right (0) */}
                        <path d="M0,0.20 Q0,0.15 0.05,0.15 L0.95,0 Q1,0 1,0.05 L1,0.95 Q1,1 0.95,1 L0.05,1 Q0,1 0,0.95 Z" />
                    </clipPath>
                    <clipPath id="mask-odd" clipPathUnits="objectBoundingBox">
                        {/* Slant DOWN: High on Left (0), Low on Right (0.15) */}
                        <path d="M0,0.05 Q0,0 0.05,0 L0.95,0.15 Q1,0.15 1,0.20 L1,0.95 Q1,1 0.95,1 L0.05,1 Q0,1 0,0.95 Z" />
                    </clipPath>
                </defs>
            </svg>

            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="flex items-center justify-between mb-2">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-red-600 pl-4 shadow-black drop-shadow-lg leading-tight">
                        {title}
                    </h2>
                    {viewAllHref && (
                        <ViewAllLink href={viewAllHref} />
                    )}
                </div>

                <Carousel
                    setApi={setApi}
                    opts={{ align: 'start', loop: false, slidesToScroll: 1, containScroll: 'trimSnaps' }}
                    className="w-full"
                >
                    <div className="relative group">
                        <CarouselNavigation
                            onPrev={() => api?.scrollPrev()}
                            onNext={() => api?.scrollNext()}
                            containerClassName="z-30"
                        />

                        <CarouselContent className="-ml-4 lg:-ml-5 pt-10 pb-6">
                            {movies.map((movie, index) => (
                                <CarouselItem key={movie.id} className="pl-4 lg:pl-5 basis-auto">
                                    <Top10Card movie={movie} index={index} />
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                    </div>
                </Carousel>
            </div>
        </section>
    );
}

/**
 * Sub-component for Top 10 Movie Card to handle local image state
 */
function Top10Card({ movie, index }: { movie: Top10Movie, index: number }) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);

    const isEven = index % 2 === 0;
    const maskId = isEven ? 'mask-odd' : 'mask-even';

    return (
        <div className="flex flex-col relative w-36 sm:w-44 md:w-52 lg:w-56 xl:w-64 2xl:w-72">
            <div className="relative group/card cursor-pointer">
                <HoverPreviewCard
                    movie={movie as any}
                    delay={600}
                >
                    <Link
                        href={`/movies/${getWatchUrlId(movie as any) || movie.slug}`}
                        className="block"
                    >
                        <div className="relative">
                            {/* Premium White Glow Layer */}
                            <div
                                className="absolute -inset-4 bg-gradient-to-r from-white via-zinc-200 to-white opacity-0 group-hover/card:opacity-40 blur-2xl transition-opacity duration-700"
                                style={{ clipPath: `url(#${maskId})` }}
                            />

                            {/* Card Shape with Corrected SVG Rounded Slant Mask */}
                            <div
                                className="relative aspect-[3/5] overflow-hidden transition-all duration-500 shadow-[0_20px_50px_rgba(0,0,0,0.8)] group-hover/card:shadow-white/10"
                                style={{
                                    clipPath: `url(#${maskId})`,
                                    backgroundColor: '#0a0a0a',
                                }}
                            >
                                {/* Border Overlay */}
                                <div className="absolute inset-0 border border-white/5 z-20 pointer-events-none" style={{ clipPath: `url(#${maskId})` }} />

                                {/* Poster Image */}
                                {movie.posterUrl && !imageError ? (
                                    <img
                                        src={movie.posterUrl}
                                        alt={movie.title}
                                        className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        loading="lazy"
                                        onLoad={() => setImageLoaded(true)}
                                        onError={() => setImageError(true)}
                                    />
                                ) : (
                                    <CinematicFallback
                                        title={movie.title}
                                        variant="poster"
                                        style={{ clipPath: `url(#${maskId})` }}
                                    />
                                )}

                                {/* Skeleton Shimmer while loading */}
                                {!imageLoaded && !imageError && (
                                    <div className="absolute inset-0 bg-white/5 animate-pulse z-10" />
                                )}

                                {/* Sophisticated Netflix-style Ribbon Badge */}
                                {(movie.quality || movie.isBilingual) && (
                                    <div className={`absolute z-30 pointer-events-none w-36 h-7 flex items-center justify-center 
                                        border-y border-white/10
                                        shadow-[0_8px_20px_rgba(0,0,0,0.4)]
                                        ${maskId === 'mask-odd'
                                            ? '-left-10 top-5 -rotate-45 origin-center'
                                            : '-right-10 top-5 rotate-45 origin-center'}`}
                                        style={{
                                            background: movie.isBilingual 
                                                ? 'linear-gradient(115deg, rgba(139, 92, 246, 0.35) 0%, rgba(167, 139, 250, 0.1) 46%, #dc2626 50%)' 
                                                : '#dc2626'
                                        }}
                                    >
                                        <span className="text-white font-black italic text-[9px] uppercase tracking-[0.1em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] flex items-center gap-1">
                                            {movie.isBilingual ? (
                                                <>
                                                    <Languages className="w-[16px] h-[16px] text-purple-200 stroke-[2.5]" />
                                                    <span className="text-white text-[9px] font-black italic">/ {movie.quality || 'HD'}</span>
                                                </>
                                            ) : movie.quality}
                                        </span>
                                    </div>
                                )}

                                {/* Language/Episode Badges */}
                                {formatLanguageBadges(movie.lang, movie.isBilingual).length > 0 && (
                                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex z-30">
                                        <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/40 shadow-2xl">
                                            {formatLanguageBadges(movie.lang, movie.isBilingual).map((badge) => (
                                                <div
                                                    key={badge}
                                                    className={`px-2 py-2 ${getBadgeColor(badge)} text-white flex items-center gap-1 font-black text-[10px] shadow-inner`}
                                                >
                                                    <span>{badge}</span>
                                                    {movie.episodeCurrent && (
                                                        <>
                                                            <span className="opacity-60 mx-0.5">•</span>
                                                            <span>{movie.episodeCurrent.replace(/\D/g, '') || 'Full'}</span>
                                                        </>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Link>
                </HoverPreviewCard>

                <div className="mt-6 flex items-end gap-3 px-2">
                    <span
                        className={`text-6xl md:text-7xl lg:text-8xl font-black italic bg-gradient-to-b ${getRankGradient(movie.rank)} bg-clip-text text-transparent select-none leading-[0.8]`}
                        style={{
                            transform: 'skewX(-10deg)',
                            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))'
                        }}
                    >
                        {movie.rank}
                    </span>

                    <div className="flex-1 min-w-0 pt-2">
                        <h3 className="text-base lg:text-lg font-black text-white line-clamp-1 group-hover/card:text-white transition-colors uppercase tracking-tighter leading-tight">
                            {movie.title}
                        </h3>
                        {movie.subtitle && movie.subtitle !== movie.title && (
                            <p className="text-[11px] text-gray-500 line-clamp-1 mt-1 font-bold uppercase tracking-widest opacity-60">
                                {movie.subtitle}
                            </p>
                        )}
                        <div className="flex items-center gap-2 mt-2 text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                            {movie.episodeCurrent && (
                                <span className="text-white/80">Tập {movie.episodeCurrent.replace(/\D/g, '') || 'Full'}</span>
                            )}
                            <span className="text-gray-600">|</span>
                            <span>{movie.year}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
