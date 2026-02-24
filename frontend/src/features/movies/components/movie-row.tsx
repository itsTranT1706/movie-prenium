'use client';

import MovieCard, { Movie } from './movie-card';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui';
import { useId } from 'react';

// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import 'swiper/css';

interface MovieRowProps {
    title: string;
    href?: string;
    movies: Movie[];
    isLoading?: boolean;
    icon?: 'trending' | 'new' | 'series';
    fluid?: boolean;
}

const NAV_BTN =
    'absolute top-[42%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center shadow-xl border border-white/20 backdrop-blur-sm transition-all duration-150 hover:scale-105 active:scale-95';

export default function MovieRow({ title, href, movies, isLoading, fluid = false }: MovieRowProps) {
    const uid = useId().replace(/:/g, '');
    const prevClass = `nav-prev-${uid}`;
    const nextClass = `nav-next-${uid}`;

    if (isLoading) {
        return (
            <section className="py-4 lg:py-5">
                <div className={fluid ? 'w-full px-4 md:px-12 lg:px-16 2xl:px-12' : 'container'}>
                    <div className="flex justify-between items-center mb-3">
                        <div className="h-6 w-40 bg-gray-800 rounded animate-pulse" />
                        <div className="h-4 w-16 bg-gray-800 rounded animate-pulse" />
                    </div>
                    <div className="flex gap-2 lg:gap-3 overflow-hidden">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="flex-shrink-0 w-[130px] lg:w-[160px]">
                                <div className="aspect-[2/3] bg-gray-800 rounded-md animate-pulse" />
                                <div className="mt-1.5 h-3 bg-gray-800 rounded w-3/4 animate-pulse" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-4 lg:py-5">
            <div className={fluid ? 'w-full px-4 md:px-12 lg:px-16 2xl:px-12' : 'container'}>
                {/* Header */}
                <div className="flex justify-between items-center mb-3">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-3 uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg">
                        <span>{title}</span>
                    </h2>
                    {href && (
                        <NavigationLink
                            href={href}
                            className="text-xs text-gray-400 hover:text-white transition-colors flex items-center gap-1"
                        >
                            <span>Xem toàn bộ</span>
                            <ChevronRight className="w-3 h-3" />
                        </NavigationLink>
                    )}
                </div>

                {/*
                 * Outer div: position context for nav buttons.
                 * Swiper already has overflow:hidden in its own CSS so no wrapper needed.
                 * Buttons sit at the edge (-translate-x-1/2 / translate-x-1/2) straddling the boundary.
                 */}
                <div className="relative px-3">
                    {/* Prev Arrow */}
                    <button
                        className={`${prevClass} ${NAV_BTN} left-0 -translate-x-1/2`}
                        aria-label="Previous"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>

                    <Swiper
                        modules={[Navigation]}
                        navigation={{
                            prevEl: `.${prevClass}`,
                            nextEl: `.${nextClass}`,
                        }}
                        slidesPerView={2}
                        spaceBetween={10}
                        breakpoints={{
                            480: { slidesPerView: 3, spaceBetween: 10 },
                            640: { slidesPerView: 4, spaceBetween: 12 },
                            768: { slidesPerView: 5, spaceBetween: 12 },
                            1024: { slidesPerView: 6, spaceBetween: 14 },
                            1280: { slidesPerView: 7, spaceBetween: 16 },
                            1536: { slidesPerView: 8, spaceBetween: 16 },
                        }}
                        grabCursor
                        slideToClickedSlide={false}
                        className="w-full"
                    >
                        {movies.map((movie) => (
                            <SwiperSlide key={movie.id} style={{ height: 'auto' }}>
                                <MovieCard movie={movie} />
                            </SwiperSlide>
                        ))}
                    </Swiper>

                    {/* Next Arrow */}
                    <button
                        className={`${nextClass} ${NAV_BTN} right-0 translate-x-1/2`}
                        aria-label="Next"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </section>
    );
}
