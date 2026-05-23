'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { HoverPreviewCard, CarouselNavigation, ViewAllLink, CinematicFallback } from '@/shared/components/ui';

interface WideMovie {
    id: string;
    externalId?: string;
    title: string;
    subtitle?: string;
    backdropUrl: string;
    posterUrl: string;
    year: number;
    duration?: string;
    episodeCurrent?: string;
    quality?: string;
    lang?: string;
    slug?: string;
    logoUrl?: string;
}

interface WideCuratedSectionProps {
    title: string;
    movies: WideMovie[];
    viewAllHref?: string;
}

export default function WideCuratedSection({ title, movies, viewAllHref }: WideCuratedSectionProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const { scrollLeft, clientWidth } = scrollRef.current;
            const scrollTo = direction === 'left'
                ? scrollLeft - clientWidth * 0.8
                : scrollLeft + clientWidth * 0.8;
            scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
        }
    };

    if (!movies || movies.length === 0) return null;

    return (
        <section className="py-1 lg:py-2 overflow-hidden">
            <div className="w-full px-4 md:px-12 lg:px-16">
                {/* Header Area */}
                <div className="flex items-center justify-start gap-4 mb-4">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-red-600 pl-4 drop-shadow-lg leading-tight">
                        {title}
                    </h2>
                    {viewAllHref && (
                        <ViewAllLink href={viewAllHref} />
                    )}
                </div>

                {/* Navigation Buttons Area */}
                <div className="relative group">
                    <CarouselNavigation
                        onPrev={() => scroll('left')}
                        onNext={() => scroll('right')}
                        containerClassName="z-30"
                    />

                    {/* Horizontal Scroll Area */}
                    <div
                        ref={scrollRef}
                        className="flex gap-4 md:gap-6 overflow-x-auto scrollbar-hide pb-0 scroll-smooth snap-x snap-mandatory"
                    >
                        {movies.map((movie) => (
                            <WideMovieCard key={movie.id} movie={movie} />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

function WideMovieCard({ movie }: { movie: WideMovie }) {
    const [backdropError, setBackdropError] = useState(false);
    const [posterError, setPosterError] = useState(false);
    const [backdropLoaded, setBackdropLoaded] = useState(false);
    const [posterLoaded, setPosterLoaded] = useState(false);

    const watchUrl = `/movies/${getWatchUrlId(movie) ?? movie.id}`;
    const episodeNum = movie.episodeCurrent?.match(/\d+/)?.[0] || movie.episodeCurrent || 'Full';
    const lang = movie.lang?.toLowerCase() || '';
    const labels = [];
    if (lang.includes('vietsub')) labels.push('VS');
    if (lang.includes('thuyết minh')) labels.push('TM');
    if (lang.includes('lồng tiếng')) labels.push('LT');

    const langLabel = labels.length > 0 ? labels.join('-') : (movie.lang || 'HD');

    return (
        // Card width: narrowed for better proportionality
        <div className="flex-shrink-0 w-[220px] sm:w-[260px] md:w-[300px] lg:w-[320px] snap-start">
            <HoverPreviewCard
                movie={movie as any}
                delay={500}
            >
                <Link href={watchUrl} className="block group/card">
                    {/* Backdrop */}
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg bg-[#141414]">
                        {movie.backdropUrl && !backdropError ? (
                            <img
                                src={movie.backdropUrl}
                                alt={movie.title}
                                className={`w-full h-full object-cover transition-opacity duration-700 ${backdropLoaded ? 'opacity-100' : 'opacity-0'}`}
                                onLoad={() => setBackdropLoaded(true)}
                                onError={() => setBackdropError(true)}
                            />
                        ) : (
                            <CinematicFallback title={movie.title} showTitle={false} />
                        )}

                        {/* Skeleton Shimmer */}
                        {!backdropLoaded && !backdropError && (
                            <div className="absolute inset-0 bg-white/5 animate-pulse" />
                        )}

                        {/* Bottom gradient */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                        {/* Badges - Netflix Premium Style (Black & White) */}
                        <div className="absolute bottom-0 right-0 flex overflow-hidden rounded-tl-lg z-10 shadow-2xl">
                            {movie.lang && (
                                <span className="px-3 py-1 bg-white text-black text-[9px] font-black uppercase flex items-center justify-center min-w-[60px]">
                                    {langLabel} - {episodeNum}
                                </span>
                            )}
                            {movie.quality && (
                                <span className="px-2.5 py-1 bg-[#141414] text-white text-[9px] font-black uppercase flex items-center justify-center min-w-[40px] border-l border-white/5">
                                    {movie.quality}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Info row */}
                    <div className="mt-2.5 flex gap-3">
                        {/* Overlapping poster - Slightly reduced */}
                        <div className="flex-shrink-0 w-11 sm:w-13 md:w-15 -mt-6 relative z-10">
                            <div className="aspect-[2/3] rounded-lg overflow-hidden shadow-xl border-2 border-[#0a0a0a] bg-[#141414]">
                                {movie.posterUrl && !posterError ? (
                                    <img
                                        src={movie.posterUrl}
                                        alt=""
                                        className={`w-full h-full object-cover transition-opacity duration-700 ${posterLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        onLoad={() => setPosterLoaded(true)}
                                        onError={() => setPosterError(true)}
                                    />
                                ) : (
                                    <CinematicFallback logoClassName="w-full h-auto" />
                                )}
                            </div>
                        </div>

                        {/* Text */}
                        <div className="flex-1 min-w-0 pt-1">
                            <h3 className="text-sm md:text-base font-bold text-white line-clamp-1 group-hover/card:text-white transition-colors">
                                {movie.title}
                            </h3>
                            {movie.subtitle && movie.subtitle !== movie.title && (
                                <p className="text-[10px] text-zinc-500 line-clamp-1 font-semibold uppercase tracking-wide">
                                    {movie.subtitle}
                                </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-500 font-semibold uppercase">
                                <span className="text-zinc-300">{movie.year}</span>
                                <span>·</span>
                                <span>{movie.duration || 'Full'}</span>
                                <span>·</span>
                                <span>Tập {episodeNum}</span>
                            </div>
                        </div>
                    </div>
                </Link>
            </HoverPreviewCard>
        </div>
    );
}
