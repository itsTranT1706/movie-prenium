'use client';

import { useState, useId } from 'react';
import Link from 'next/link';
import type { FilmInfo } from '@/shared/lib/film-info';
import { ChevronRight, Languages } from 'lucide-react';
import { HoverPreviewCard, CarouselNavigation, CinematicFallback } from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import 'swiper/css';

interface CountryMovie {
    id: string;
    externalId?: string;
    title: string;
    subtitle?: string;
    backdropUrl: string;
    episodeCount?: number;
    rating?: number;
    isExclusive?: boolean;
    info?: FilmInfo;
    gradientColor?: string;
    quality?: string;
    lang?: string;
    isBilingual?: boolean;
    isNew?: boolean;
    episodeCurrent?: string;
    logoUrl?: string;
    slug?: string;
    genres?: string[];
    year?: number;
}

interface CountryMovieRowProps {
    title: string;
    href?: string;
    movies: CountryMovie[];
    gradientFrom?: string;
    titleGradient?: string;
}

// Gradient presets for title text
const TITLE_GRADIENTS = [
    'from-indigo-400 via-violet-400 to-indigo-400', // 0: Indigo/Violet
    'from-pink-500 via-rose-500 to-red-500',        // 1: Pink/Red
    'from-amber-400 via-orange-500 to-red-500',     // 2: Amber/Orange
    'from-cyan-400 via-blue-500 to-indigo-500',     // 3: Cyan/Blue
    'from-emerald-400 via-teal-500 to-cyan-500',    // 4: Emerald/Teal
];


/** Backdrop image card with skeleton loading */
function BackdropImage({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    return (
        <>
            {!loaded && !error && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-800 to-gray-700 animate-pulse">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                </div>
            )}
            {!error ? (
                <img
                    src={src}
                    alt={alt}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                    loading={priority ? 'eager' : 'lazy'}
                    onLoad={() => setLoaded(true)}
                    onError={() => setError(true)}
                />
            ) : (
                <CinematicFallback title={alt} variant="backdrop" />
            )}
        </>
    );
}

/** A single horizontal row: title (left) + Swiper backdrop cards (right) */
function CountryMovieRow({
    title,
    href = '/movies',
    movies,
    gradientFrom = 'from-pink-500/30',
    titleGradient = TITLE_GRADIENTS[0],
}: CountryMovieRowProps) {
    const uid = useId().replace(/:/g, '');
    const prevClass = `country-prev-${uid}`;
    const nextClass = `country-next-${uid}`;

    if (!movies.length) return null;

    return (
        <div className="flex flex-col md:flex-row gap-3 md:gap-4 lg:gap-6 items-start md:items-center">
            {/* Left: Title + Link */}
            <div className="flex-shrink-0 w-full md:w-36 lg:w-44 xl:w-48 flex flex-row md:flex-col justify-between md:justify-center items-center md:items-start">
                <h2 className={`text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold leading-tight md:mb-2 bg-gradient-to-r ${titleGradient} bg-clip-text text-transparent`}>
                    {title}
                </h2>
                <Link
                    href={href}
                    className="text-xs lg:text-sm text-gray-500 hover:text-gray-400 transition-colors flex items-center gap-0.5"
                >
                    <span className="hidden md:inline">Xem toàn bộ</span>
                    <span className="md:hidden">Xem thêm</span>
                    <ChevronRight className="w-3 h-3 lg:w-4 lg:h-4" />
                </Link>
            </div>

            {/* Right: Swiper */}
            <div className="flex-1 w-full min-w-0 relative group">
                <CarouselNavigation 
                    prevClassName={`${prevClass} !left-2 opacity-0 group-hover:opacity-100 transition-all`}
                    nextClassName={`${nextClass} !right-2 opacity-0 group-hover:opacity-100 transition-all`}
                />

                <Swiper
                    modules={[Navigation]}
                    navigation={{ prevEl: `.${prevClass}`, nextEl: `.${nextClass}` }}
                    slidesPerView={2}
                    spaceBetween={12}
                    breakpoints={{
                        768: { slidesPerView: 3, spaceBetween: 12 },
                        1280: { slidesPerView: 3, spaceBetween: 16 },
                        1536: { slidesPerView: 4, spaceBetween: 16 },
                    }}
                    grabCursor
                    slideToClickedSlide={false}
                    className="w-full"
                >
                    {movies.map((movie, index) => {
                        const langBadges = formatLanguageBadges(movie.lang, movie.isBilingual);
                        return (
                            <SwiperSlide key={movie.id}>
                                <HoverPreviewCard
                                    movie={{
                                        id: movie.id,
                                        externalId: movie.externalId,
                                        title: movie.title,
                                        subtitle: movie.subtitle,
                                        backdropUrl: movie.backdropUrl,
                                        posterUrl: movie.backdropUrl,
                                        logoUrl: movie.logoUrl,
                                        slug: movie.slug,
                                        genres: movie.genres,
                                        year: movie.year,
                                        rating: movie.rating,
                                        isExclusive: movie.isExclusive,
                                        info: movie.info,
                                        quality: movie.quality,
                                        episodeCurrent: movie.episodeCurrent,
                                    }}
                                    delay={600}
                                >
                                    <Link
                                        href={`/movies/${getWatchUrlId(movie as any) || movie.slug}`}
                                        className="country-movie-card group/card block w-full"
                                    >
                                        <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                                            <BackdropImage
                                                src={movie.backdropUrl}
                                                alt={movie.title}
                                                priority={index < 4}
                                            />

                                            {/* Gradient overlay */}
                                            <div className={`absolute inset-0 bg-gradient-to-t ${movie.gradientColor || gradientFrom} via-transparent to-black/40 opacity-60 group-hover/card:opacity-40 transition-opacity`} />

                                            {/* Quality badge — top left */}
                                            {(movie.quality || movie.isBilingual) && (
                                                movie.isBilingual ? (
                                                    <div className="absolute top-0 left-0 flex items-center overflow-hidden rounded-br-xl text-[9px] font-black uppercase tracking-wider bg-black/85 border-r border-b border-white/10">
                                                        <span className="bg-gradient-to-r from-purple-500/30 via-purple-600/15 to-transparent text-purple-300 pl-2.5 pr-4 py-1 [clip-path:polygon(0_0,100%_0,85%_100%,0_100%)] flex items-center justify-center">
                                                            <Languages className="w-[16px] h-[16px] text-purple-300/90 stroke-[2.5]" />
                                                        </span>
                                                        <span className="text-white px-1.5 py-1 -ml-1.5 pl-2">
                                                            {movie.quality || 'HD'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="absolute top-0 left-0 px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tracking-wider rounded-br-2xl shadow-sm uppercase border-r border-b border-white/10">
                                                        {movie.quality}
                                                    </span>
                                                )
                                            )}

                                            {/* Language + episode badges — bottom center */}
                                            {langBadges.length > 0 && (
                                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-[10px] font-bold z-20 leading-none">
                                                    <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                                        {langBadges.map((badge) => (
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

                                        {/* Title below card */}
                                        <div className="mt-1.5 w-full">
                                            <h3 className="text-xs md:text-sm lg:text-base font-medium text-white line-clamp-1 transition-colors">
                                                {movie.title}
                                            </h3>
                                            {movie.subtitle && (
                                                <p className="text-[10px] md:text-xs lg:text-sm text-gray-500 line-clamp-1">
                                                    {movie.subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                </HoverPreviewCard>
                            </SwiperSlide>
                        );
                    })}
                </Swiper>
            </div>
        </div>
    );
}

interface CountryMoviesSectionProps {
    koreanMovies?: CountryMovie[];
    chineseMovies?: CountryMovie[];
    usukMovies?: CountryMovie[];
}

/**
 * Combined Country Movies Section - Korean, Chinese, and US/UK in ONE container
 */
export function CountryMoviesSection({
    koreanMovies = [],
    chineseMovies = [],
    usukMovies = []
}: CountryMoviesSectionProps) {
    if (!koreanMovies.length && !chineseMovies.length && !usukMovies.length) {
        return null;
    }

    return (
        <section className="py-3 md:py-4 lg:py-5">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="bg-transparent md:bg-white/[0.03] border-none md:border md:border-white/10 rounded-xl md:rounded-2xl p-0 md:p-4 lg:p-5 space-y-4 md:space-y-5 overflow-hidden">
                    {koreanMovies.length > 0 && (
                        <CountryMovieRow
                            title="Phim Hàn Quốc mới"
                            href="/country/han-quoc"
                            movies={koreanMovies}
                            titleGradient={TITLE_GRADIENTS[0]}
                        />
                    )}

                    {koreanMovies.length > 0 && chineseMovies.length > 0 && (
                        <div className="border-t border-white/10" />
                    )}

                    {chineseMovies.length > 0 && (
                        <CountryMovieRow
                            title="Phim Trung Quốc mới"
                            href="/country/trung-quoc"
                            movies={chineseMovies}
                            titleGradient={TITLE_GRADIENTS[4]}
                        />
                    )}

                    {(koreanMovies.length > 0 || chineseMovies.length > 0) && usukMovies.length > 0 && (
                        <div className="border-t border-white/10" />
                    )}

                    {usukMovies.length > 0 && (
                        <CountryMovieRow
                            title="Phim US-UK mới"
                            href="/country/au-my"
                            movies={usukMovies}
                            titleGradient={TITLE_GRADIENTS[3]}
                        />
                    )}
                </div>
            </div>
        </section>
    );
}

export default CountryMoviesSection;
