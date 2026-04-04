'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { HoverPreviewCard, Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';

interface Top10Movie {
    id: string;
    externalId?: string;
    slug?: string;
    provider?: string;
    rank: number;
    title: string;
    subtitle?: string;
    posterUrl: string;
    ageRating?: string; // T13, T16, T18
    year: number;
    duration?: string;
    quality?: string; // CAM, HD, etc.
    lang?: string;
    isNew?: boolean;
    episodeCurrent?: string;
    logoUrl?: string;
}

interface Top10MoviesSectionProps {
    title?: string;
    movies?: Top10Movie[];
}

/**
 * Get rank number color based on position
 */
function getRankGradient(rank: number): string {
    switch (rank) {
        case 1:
            return 'from-amber-400 via-yellow-300 to-amber-500'; // Gold
        case 2:
            return 'from-gray-300 via-slate-200 to-gray-400'; // Silver  
        case 3:
            return 'from-amber-600 via-orange-500 to-amber-700'; // Bronze
        default:
            return 'from-gray-500 via-gray-400 to-gray-600'; // Default
    }
}


export default function Top10MoviesSection({
    title = 'Top 10 Phim Lẻ',
    movies = [],
}: Top10MoviesSectionProps) {

    return (
        <section className="py-4 lg:py-6">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg">{title}</h2>
                    {/* <Link 
                        href="/movies/top-rated" 
                        className="text-xs text-gray-400 hover:text-white transition-colors flex items-center gap-1"
                    >
                        Xem toàn bộ
                        <ChevronRight className="w-3 h-3" />
                    </Link> */}
                </div>

                {/* Carousel with Cards */}
                <Carousel
                    opts={{
                        align: 'start',
                        loop: false,
                        slidesToScroll: 1,
                        containScroll: 'trimSnaps',
                    }}
                    className="w-full"
                >
                    <div className="relative">
                        <CarouselContent className="-ml-4 lg:-ml-5 py-4">
                            {movies.map((movie) => (
                                <CarouselItem key={movie.id} className="pl-4 lg:pl-5 basis-auto">
                                    <div className="flex items-end gap-1">
                                        {/* Large Rank Number */}
                                        <span
                                            className={`text-7xl lg:text-8xl font-black leading-none bg-gradient-to-b ${getRankGradient(movie.rank)} bg-clip-text text-transparent drop-shadow-lg`}
                                            style={{
                                                WebkitTextStroke: '2px rgba(255,255,255,0.1)',
                                                marginRight: '4px',
                                                zIndex: 1,
                                            }}
                                        >
                                            {movie.rank}
                                        </span>

                                        {/* Movie Card */}
                                        <HoverPreviewCard
                                            movie={{
                                                id: movie.id,
                                                title: movie.title,
                                                subtitle: movie.subtitle,
                                                posterUrl: movie.posterUrl,
                                                year: movie.year,
                                                duration: movie.duration,
                                                ageRating: movie.ageRating,
                                                quality: movie.quality,
                                                logoUrl: movie.logoUrl,
                                            }}
                                            delay={600}
                                        >
                                            <Link
                                                href={`/movies/${getWatchUrlId(movie as any) || movie.externalId || movie.id}`}
                                                className="top10-card group/card block"
                                            >
                                                {/* Glow Effect Container */}
                                                <div className="relative">
                                                    {/* Glow Layer - Hidden by default, shows on hover */}
                                                    <div
                                                        className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-white to-cyan-400 opacity-0 group-hover/card:opacity-70 blur-md transition-opacity duration-300"
                                                        style={{ borderRadius: '36px 36px 20px 20px' }}
                                                    />

                                                    {/* Card Container - Asymmetric rounded corners (top larger than bottom) */}
                                                    <div
                                                        className="relative w-48 lg:w-56 xl:w-64 2xl:w-80 aspect-[2/3] overflow-hidden border-2 border-transparent group-hover/card:border-white/80 transition-all duration-300 shadow-lg group-hover/card:shadow-cyan-400/30 group-hover/card:shadow-xl"
                                                        style={{ borderRadius: '32px 32px 16px 16px' }}
                                                    >
                                                        {/* Poster Image */}
                                                        <img
                                                            src={movie.posterUrl}
                                                            alt={movie.title}
                                                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                                                            loading="lazy"
                                                        />

                                                        {/* Badges - Top Left */}
                                                        <div className="absolute top-0 left-0 flex flex-col items-start z-10">
                                                            {movie.quality && (
                                                                <span className="px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tracking-wider rounded-br-2xl shadow-sm uppercase border-r border-b border-white/10 w-fit">
                                                                    {movie.quality}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Rating/Language Badges - Bottom Center */}
                                                        {formatLanguageBadges(movie.lang).length > 0 && (
                                                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-[10px] font-bold z-20 leading-none">
                                                                <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                                                    {formatLanguageBadges(movie.lang).map((badge) => (
                                                                        <div
                                                                            key={badge}
                                                                            className={`px-2 py-1.5 ${getBadgeColor(badge)} text-white flex items-center gap-1 font-extrabold shadow-sm`}
                                                                        >
                                                                            <span>{badge}</span>
                                                                            {movie.episodeCurrent && (
                                                                                <>
                                                                                    <span className="opacity-80 text-[10px] mx-0.5 font-bold">-</span>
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

                                                {/* Title Section */}
                                                <div className="mt-2">
                                                    <h3 className="text-xs lg:text-sm font-semibold text-white line-clamp-1 group-hover/card:text-cyan-300 transition-colors">
                                                        {movie.title}
                                                    </h3>
                                                    {movie.subtitle && movie.subtitle !== movie.title && (
                                                        <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5">
                                                            {movie.subtitle}
                                                        </p>
                                                    )}
                                                    {/* Metadata row */}
                                                    <div className="flex items-center gap-1 mt-1 text-[10px] text-gray-500 flex-wrap">
                                                        {movie.ageRating && (
                                                            <span className="px-1 py-0.5 border border-gray-600 rounded text-gray-400 font-medium">
                                                                {movie.ageRating}
                                                            </span>
                                                        )}
                                                        <span>{movie.year}</span>
                                                        {movie.duration && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{movie.duration}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </Link>
                                        </HoverPreviewCard>
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>

                        {/* Navigation Arrows */}
                        <CarouselPrevious className="absolute -left-5 top-[47%] -translate-y-1/2 w-10 h-10 lg:w-12 lg:h-12 rounded-full border-2 border-white/20 hover:border-white/40 hover:bg-white/10 text-white/70 hover:text-white disabled:opacity-0" />
                        <CarouselNext className="absolute -right-5 top-[47%] -translate-y-1/2 w-10 h-10 lg:w-12 lg:h-12 rounded-full border-2 border-white/20 hover:border-white/40 hover:bg-white/10 text-white/70 hover:text-white disabled:opacity-0" />
                    </div>
                </Carousel>
            </div>
        </section>
    );
}
