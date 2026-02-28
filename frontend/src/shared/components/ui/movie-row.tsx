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
    layout?: 'poster' | 'backdrop';
    titleGradient?: string;
}

const NAV_BTN =
    'absolute top-[42%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center shadow-xl border border-white/20 backdrop-blur-sm transition-all duration-150 hover:scale-105 active:scale-95';

export default function MovieRow({ title, href, movies, isLoading, fluid = false, layout = 'poster', titleGradient }: MovieRowProps) {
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
                            <div key={i} className={`flex-shrink-0 ${layout === 'backdrop' ? 'w-[200px] lg:w-[240px]' : 'w-[130px] lg:w-[160px]'}`}>
                                <div className={`${layout === 'backdrop' ? 'aspect-[16/10]' : 'aspect-[2/3]'} bg-gray-800 rounded-md animate-pulse`} />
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
                <div className="flex justify-start items-center mb-3">
                    <h2 className={`text-2xl md:text-3xl font-extrabold flex items-center gap-3 tracking-widest ${!titleGradient ? 'border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg text-white uppercase' : `bg-gradient-to-r ${titleGradient} bg-clip-text text-transparent`} mr-4`}>
                        <span>{title}</span>
                    </h2>
                    {href && (
                        <NavigationLink
                            href={href}
                            className="group flex items-center h-6 md:h-7 lg:h-8 rounded-full border border-gray-600 hover:border-white text-gray-400 hover:text-white transition-all duration-300 overflow-hidden pr-1 pl-1 hover:pl-3"
                        >
                            <span className="w-0 opacity-0 group-hover:w-auto group-hover:opacity-100 overflow-hidden whitespace-nowrap text-[10px] md:text-xs font-semibold uppercase tracking-wider transition-all duration-300 ease-out origin-left pr-1">
                                Xem thêm
                            </span>
                            <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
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
                        breakpoints={layout === 'backdrop' ? {
                            480: { slidesPerView: 2, spaceBetween: 12 },
                            768: { slidesPerView: 3, spaceBetween: 12 },
                            1280: { slidesPerView: 3, spaceBetween: 16 },
                            1536: { slidesPerView: 4, spaceBetween: 16 },
                        } : {
                            480: { slidesPerView: 2, spaceBetween: 10 },
                            640: { slidesPerView: 3, spaceBetween: 12 },
                            768: { slidesPerView: 4, spaceBetween: 12 },
                            1024: { slidesPerView: 5, spaceBetween: 14 },
                            1280: { slidesPerView: 6, spaceBetween: 16 },
                            1536: { slidesPerView: 7, spaceBetween: 16 },
                        }}
                        grabCursor
                        slideToClickedSlide={false}
                        className="w-full"
                    >
                        {movies.map((movie) => (
                            <SwiperSlide key={movie.id} style={{ height: 'auto' }}>
                                <MovieCard movie={movie} layout={layout} />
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
