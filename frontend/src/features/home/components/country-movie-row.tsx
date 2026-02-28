'use client';

import { useState, useId } from 'react';
import Link from 'next/link';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { HoverPreviewCard } from '@/shared/components/ui';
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
    gradientColor?: string;
    quality?: string;
    lang?: string;
    isNew?: boolean;
    episodeCurrent?: string;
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

/** Format language string into short pill labels */
function formatLanguageBadges(lang?: string): string[] {
    if (!lang) return [];
    const badges: string[] = [];
    const l = lang.toLowerCase();
    if (l.includes('vietsub')) badges.push('VS');
    if (l.includes('thuyết minh') || l.includes('thuyet minh')) badges.push('TM');
    if (l.includes('lồng tiếng') || l.includes('long tieng')) badges.push('LT');
    if (l.includes('phụ đề') || l.includes('phu de')) badges.push('PĐ');
    return badges;
}

/** Badge background color by type */
function badgeColor(type: string): string {
    if (type === 'TM') return 'bg-[#E50914]';
    if (type === 'LT') return 'bg-[#2563eb]';
    return 'bg-[#1f1f1f]';
}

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
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 group-hover/card:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                    loading={priority ? 'eager' : 'lazy'}
                    onLoad={() => setLoaded(true)}
                    onError={() => setError(true)}
                />
            ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                        <div className="w-0 h-0 border-l-[10px] border-l-white/30 border-y-[6px] border-y-transparent ml-1" />
                    </div>
                </div>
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
            <div className="flex-1 w-full min-w-0 relative px-3">
                {/* Prev button */}
                <button
                    className={`${prevClass} hidden md:flex absolute left-0 top-[42%] -translate-y-1/2 -translate-x-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white items-center justify-center shadow-xl border border-white/20 backdrop-blur-sm transition-all duration-150 hover:scale-105 active:scale-95`}
                    aria-label="Previous"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>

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
                        const langBadges = formatLanguageBadges(movie.lang);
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
                                    }}
                                    delay={600}
                                >
                                    <Link
                                        href={`/movies/${movie.externalId || movie.id}`}
                                        className="country-movie-card group/card block w-full"
                                    >
                                        <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden">
                                            <BackdropImage
                                                src={movie.backdropUrl}
                                                alt={movie.title}
                                                priority={index < 4}
                                            />

                                            {/* Gradient overlay */}
                                            <div className={`absolute inset-0 bg-gradient-to-t ${movie.gradientColor || gradientFrom} via-transparent to-black/40 opacity-60 group-hover/card:opacity-40 transition-opacity`} />

                                            {/* Quality badge — top left */}
                                            {movie.quality && (
                                                <span className="absolute top-0 left-0 px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tracking-wider rounded-br-2xl shadow-sm uppercase border-r border-b border-white/10">
                                                    {movie.quality}
                                                </span>
                                            )}

                                            {/* Rating badge — top right */}
                                            {movie.rating && (
                                                <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/80 backdrop-blur-sm rounded text-yellow-500 text-[10px] font-bold shadow-md z-10">
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                    </svg>
                                                    <span>{movie.rating.toFixed(1)}</span>
                                                </div>
                                            )}

                                            {/* Language + episode badges — bottom center */}
                                            {langBadges.length > 0 && (
                                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-[10px] font-bold z-20 leading-none">
                                                    <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                                        {langBadges.map((badge) => (
                                                            <div
                                                                key={badge}
                                                                className={`px-2 py-1.5 ${badgeColor(badge)} text-white flex items-center gap-1 font-extrabold shadow-sm`}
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

                                            {/* Play overlay */}
                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity">
                                                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                                                    <div className="w-0 h-0 border-l-[12px] border-l-white border-y-[7px] border-y-transparent ml-1" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Title below card */}
                                        <div className="mt-1.5 w-full">
                                            <h3 className="text-xs md:text-sm lg:text-base font-medium text-white line-clamp-1 group-hover/card:text-gray-200 transition-colors">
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

                {/* Next button */}
                <button
                    className={`${nextClass} hidden md:flex absolute right-0 top-[42%] -translate-y-1/2 translate-x-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white items-center justify-center shadow-xl border border-white/20 backdrop-blur-sm transition-all duration-150 hover:scale-105 active:scale-95`}
                    aria-label="Next"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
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
                <div className="bg-white/[0.03] border border-white/10 rounded-xl md:rounded-2xl p-3 md:p-4 lg:p-5 space-y-4 md:space-y-5 overflow-hidden">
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
