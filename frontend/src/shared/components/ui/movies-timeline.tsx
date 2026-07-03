'use client';

import React, { useState } from 'react';
import { MovieCard, Carousel, CarouselContent, CarouselItem, CarouselNavigation, type CarouselApi } from '@/shared/components/ui';

// Horizontal Carousel for years with multiple movies in the timeline view
function TimelineYearCarousel({ movies }: { movies: any[] }) {
    const [api, setApi] = useState<CarouselApi>();

    return (
        <Carousel
            setApi={setApi}
            opts={{
                align: 'start',
                loop: false,
            }}
            className="w-full"
        >
            <div className="relative group">
                {movies.length > 2 && (
                    <CarouselNavigation
                        onPrev={() => api?.scrollPrev()}
                        onNext={() => api?.scrollNext()}
                        containerClassName="z-30 -mx-3"
                        prevClassName="w-8 h-20 rounded-r-xl"
                        nextClassName="w-8 h-20 rounded-l-xl"
                    />
                )}

                <CarouselContent className="-ml-3 pb-2">
                    {movies.map((movie) => (
                        <CarouselItem key={movie.id} className="pl-3 basis-1/3 sm:basis-1/4 md:basis-1/5 lg:basis-1/6 xl:basis-[14.28%] select-none">
                            <MovieCard
                                movie={{
                                    ...movie,
                                    duration: movie.duration ? `${movie.duration} phút` : undefined,
                                }}
                                enablePreview={true}
                            />
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </div>
        </Carousel>
    );
}

interface MoviesTimelineProps {
    movies: any[];
    alignWithSidebar?: boolean;
}

export function MoviesTimeline({ movies, alignWithSidebar = false }: MoviesTimelineProps) {
    // Prepare display movies with extracted year
    const displayMovies = (movies || []).map((m: any) => {
        let resolvedYear = m.year;
        if (!resolvedYear && m.releaseDate) {
            const match = m.releaseDate.match(/^(\d{4})/);
            if (match) resolvedYear = parseInt(match[1], 10);
        }
        return { ...m, year: resolvedYear || undefined };
    });

    // Group by year
    const moviesByYear = displayMovies.reduce((acc: Record<string, any[]>, movie: any) => {
        const year = movie.year || 'Khác';
        if (!acc[year]) acc[year] = [];
        acc[year].push(movie);
        return acc;
    }, {});

    // Sort years
    const sortedYears = Object.keys(moviesByYear).sort((a, b) => {
        if (a === 'Khác') return 1;
        if (b === 'Khác') return -1;
        return parseInt(b, 10) - parseInt(a, 10);
    });

    return (
        <div className={`relative border-l border-white/10 ml-4 md:ml-8 my-6 ${alignWithSidebar ? 'lg:border-l-0 lg:-ml-[48px]' : ''}`}>
            {sortedYears.map((year) => {
                const yearMovies = moviesByYear[year];
                return (
                    <div key={year} className={`relative pl-8 md:pl-12 pb-12 last:pb-0 ${alignWithSidebar ? 'lg:pl-[48px]' : ''}`}>
                        {/* Git commit icon on the timeline */}
                        <div className={`absolute -left-[8px] top-3 bg-[#0a0a0a] py-1 z-20 flex items-center justify-center ${alignWithSidebar ? 'lg:-left-[8.5px]' : ''}`}>
                            <svg aria-hidden="true" focusable="false" className="w-4 h-4 text-zinc-500" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"></path>
                            </svg>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-start gap-4">
                            {/* Year Label */}
                            <div
                                className="shrink-0 font-black text-3xl md:text-4xl text-zinc-600 leading-none select-none hidden md:block"
                                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                            >
                                {year}
                            </div>
                            <div className="md:hidden font-black text-2xl text-zinc-500 mb-2">
                                {year}
                            </div>

                            {/* Movies display */}
                            <div className="flex-1 min-w-0">
                                {yearMovies.length === 1 ? (
                                    <div className="w-1/3 sm:w-1/4 md:w-1/5 lg:w-1/6 xl:w-[14.28%]">
                                        <MovieCard
                                            movie={{
                                                ...yearMovies[0],
                                                duration: yearMovies[0].duration ? `${yearMovies[0].duration} phút` : undefined,
                                            }}
                                            enablePreview={true}
                                        />
                                    </div>
                                ) : (
                                    <TimelineYearCarousel movies={yearMovies} />
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
