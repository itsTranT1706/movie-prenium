'use client';

import MovieCard, { Movie } from './movie-card';
import { ChevronRight } from 'lucide-react';
import { NavigationLink } from './navigation-link';
import { CarouselNavigation } from './carousel-navigation';
import { ViewAllLink } from './view-all-link';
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
    activeMovieId?: string;
}

// Navigation button style removed as it's now handled by CarouselNavigation component

export default function MovieRow({ title, href, movies, isLoading, fluid = false, layout = 'poster', titleGradient, activeMovieId }: MovieRowProps) {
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
                                <div className={`${layout === 'backdrop' ? 'aspect-[16/9]' : 'aspect-[2/3]'} bg-gray-800 rounded-md animate-pulse`} />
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
                    <h2 className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold flex items-center gap-3 tracking-widest leading-tight ${!titleGradient ? 'border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg text-white uppercase' : `bg-gradient-to-r ${titleGradient} bg-clip-text text-transparent`} mr-4`}>
                        <span>{title}</span>
                    </h2>
                    {href && (
                        <ViewAllLink href={href} />
                    )}
                </div>

                {/*
                 * Outer div: position context for nav buttons.
                 * Swiper already has overflow:hidden in its own CSS so no wrapper needed.
                 * Buttons sit at the edge (-translate-x-1/2 / translate-x-1/2) straddling the boundary.
                 */}
                <div className="relative group">
                    <CarouselNavigation 
                        prevClassName={prevClass}
                        nextClassName={nextClass}
                    />

                    <Swiper
                        modules={[Navigation]}
                        navigation={{
                            prevEl: `.${prevClass}`,
                            nextEl: `.${nextClass}`,
                        }}
                        slidesPerView={layout === 'backdrop' ? 2 : 3}
                        spaceBetween={8}
                        breakpoints={layout === 'backdrop' ? {
                            480: { slidesPerView: 2, spaceBetween: 12 },
                            768: { slidesPerView: 3, spaceBetween: 12 },
                            1280: { slidesPerView: 3, spaceBetween: 16 },
                            1536: { slidesPerView: 4, spaceBetween: 16 },
                        } : {
                            480: { slidesPerView: 3, spaceBetween: 10 },
                            640: { slidesPerView: 4, spaceBetween: 12 },
                            768: { slidesPerView: 5, spaceBetween: 12 },
                            1024: { slidesPerView: 5, spaceBetween: 14 },
                            1280: { slidesPerView: 6, spaceBetween: 16 },
                            1536: { slidesPerView: 7, spaceBetween: 16 },
                            1800: { slidesPerView: 8, spaceBetween: 16 },
                        }}
                        grabCursor
                        slideToClickedSlide={false}
                        className="w-full"
                    >
                        {movies.map((movie) => (
                            <SwiperSlide key={movie.id} style={{ height: 'auto' }}>
                                <MovieCard 
                                    movie={movie} 
                                    layout={layout} 
                                    isActive={activeMovieId ? (movie.id === activeMovieId || movie.slug === activeMovieId || movie.externalId === activeMovieId) : false}
                                />
                            </SwiperSlide>
                        ))}
                    </Swiper>
                </div>
            </div>
        </section>
    );
}
