'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    HoverPreviewCard,
    Carousel,
    CarouselContent,
    CarouselItem,
    CinematicFallback,
    TabSwitcher,
    type TabItem,
    type CarouselApi
} from '@/shared/components/ui';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { Languages, ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { apiClient } from '@/shared/lib/api/client';
import { formatLanguageBadges, getBadgeColor } from '@/shared/lib/utils/movie';

type TopTimeframe = 'daily' | 'weekly' | 'monthly';

export default function Top10LeaderboardSection() {
    const [api, setApi] = useState<CarouselApi>();
    const [timeframe, setTimeframe] = useState<TopTimeframe>('daily');
    const [movies, setMovies] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const fetchTop = async () => {
            setLoading(true);
            try {
                const res = await apiClient.request<any>(`/movies/top?timeframe=${timeframe}&limit=10`);
                if (res.success && res.data && isMounted) {
                    setMovies(res.data.items);
                }
            } catch (err) {
                console.error('Failed to fetch top movies:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetchTop();
        return () => { isMounted = false; };
    }, [timeframe]);

    if (!loading && movies.length === 0) {
        return null; // Hide section if no data
    }

    return (
        <section className="py-4 lg:py-8 overflow-hidden">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="flex flex-row items-center justify-between mb-6 gap-4">
                    <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-red-600 pl-4 leading-tight flex items-center gap-2">
                        TOP 10 {timeframe === 'daily' ? 'HÔM NAY' : timeframe === 'weekly' ? 'TUẦN NÀY' : 'THÁNG NÀY'}
                        <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-green-500 animate-pulse shrink-0" strokeWidth={3} />
                    </h2>
                    
                    {/* PhePhim Design System: TabSwitcher for Desktop, Dropdown for Mobile */}
                    <div className="flex-shrink-0">
                        <div className="hidden sm:block">
                            <TabSwitcher
                                tabs={[
                                    { value: 'daily', label: 'Hôm nay' },
                                    { value: 'weekly', label: 'Tuần này' },
                                    { value: 'monthly', label: 'Tháng này' }
                                ] satisfies TabItem<TopTimeframe>[]}
                                value={timeframe}
                                onChange={setTimeframe}
                                className="flex-shrink-0"
                            />
                        </div>
                        <div className="sm:hidden relative">
                            <select
                                value={timeframe}
                                onChange={(e) => setTimeframe(e.target.value as TopTimeframe)}
                                className="appearance-none bg-[#16161c] border border-white/10 text-white text-xs font-bold py-2 pl-3 pr-8 rounded-full outline-none focus:border-red-500/50"
                            >
                                <option value="daily">Hôm nay</option>
                                <option value="weekly">Tuần này</option>
                                <option value="monthly">Tháng này</option>
                            </select>
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                <ChevronRight className="w-3.5 h-3.5 text-white/50 rotate-90" />
                            </div>
                        </div>
                    </div>
                </div>

                <Carousel
                    setApi={setApi}
                    opts={{ align: 'start', loop: false, slidesToScroll: 1, containScroll: 'trimSnaps' }}
                    className="w-full"
                >
                    <div className="relative group">
                        {/* Custom Vertically-Stacked Pill Navigation */}
                        <div className="absolute right-[-10px] md:right-[-20px] top-1/2 -translate-y-1/2 flex flex-col gap-2 z-40 h-[165px] sm:h-[245px] md:h-[280px] lg:h-[315px] w-7 sm:w-8 md:w-10">
                            <button
                                onClick={() => api?.scrollNext()}
                                className="flex-1 bg-[#2a2a30]/90 border border-white/5 text-white/90 hover:bg-white hover:text-black rounded-lg flex items-center justify-center transition-all duration-300 pointer-events-auto active:scale-[0.98] shadow-2xl cursor-pointer"
                                aria-label="Next"
                            >
                                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                            </button>
                            <button
                                onClick={() => api?.scrollPrev()}
                                className="flex-1 bg-[#16161c]/90 border border-white/5 text-white/40 hover:bg-white hover:text-black rounded-lg flex items-center justify-center transition-all duration-300 pointer-events-auto active:scale-[0.98] shadow-2xl cursor-pointer"
                                aria-label="Previous"
                            >
                                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                            </button>
                        </div>

                        <CarouselContent className="-ml-4 pt-4 pb-6">
                            {loading ? (
                                // Loading Skeletons
                                Array.from({ length: 5 }).map((_, idx) => (
                                    <CarouselItem key={idx} className="pl-4 basis-auto">
                                        <div className="w-[150px] sm:w-[235px] md:w-[265px] lg:w-[290px] h-[165px] sm:h-[245px] md:h-[280px] lg:h-[315px] animate-pulse bg-white/5 rounded-lg" />
                                    </CarouselItem>
                                ))
                            ) : (
                                movies.map((movie, index) => (
                                    <CarouselItem key={movie.id} className="pl-4 basis-auto">
                                        <Top10LeaderboardCard movie={movie} index={index} />
                                    </CarouselItem>
                                ))
                            )}
                        </CarouselContent>
                    </div>
                </Carousel>
            </div>
        </section>
    );
}

function Top10LeaderboardCard({ movie, index }: { movie: any, index: number }) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const rank = index + 1;

    // Stroke color mapping exactly like the user's reference image
    const getStrokeColor = (rank: number) => {
        if (rank === 1) return '#3b82f6'; // Blue
        if (rank === 2) return '#ef4444'; // Red
        if (rank === 3) return '#eab308'; // Yellow
        return '#52525b'; // Zinc-600 (Grey for 4+)
    };

    return (
        <div className="flex relative group/card w-[150px] sm:w-[235px] md:w-[265px] lg:w-[290px] h-[165px] sm:h-[245px] md:h-[280px] lg:h-[315px]">
            {/* Left Column: Number and Title */}
            <div className="flex flex-col items-end justify-end w-10 sm:w-14 md:w-18 lg:w-20 flex-shrink-0 z-20 pb-0 pr-2 sm:pr-3">
                {/* Vertical Title (reads from bottom to top) */}
                <div 
                    className="text-white text-[10px] sm:text-sm md:text-base lg:text-[17px] font-black truncate opacity-90 whitespace-nowrap -mb-3 sm:-mb-6 md:-mb-8 lg:-mb-10"
                    style={{ 
                        writingMode: 'vertical-rl', 
                        transform: 'rotate(180deg)',
                        maxHeight: '52%', // Leave room for the larger number
                        overflow: 'hidden'
                    }}
                >
                    {movie.title}
                </div>
                {/* Hollow Number via SVG */}
                <div className="w-full h-14 sm:h-24 md:h-[110px] lg:h-[125px] flex items-end justify-end pointer-events-none select-none">
                    <svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 100 100"
                        className="overflow-visible"
                        preserveAspectRatio="xMaxYMax meet"
                    >
                        <text
                            x="100%"
                            y="90%"
                            dominantBaseline="auto"
                            textAnchor="end"
                            fontSize="140"
                            fill="none"
                            stroke="#555"
                            strokeWidth="4"
                            className="font-black tracking-tighter opacity-100 group-hover/card:stroke-white transition-colors duration-300"
                            style={{ fontFamily: 'Inter, sans-serif' }}
                        >
                            {rank}
                        </text>
                    </svg>
                </div>
            </div>

            <div className="relative flex-1 cursor-pointer h-full">
                <HoverPreviewCard
                    movie={movie as any}
                    delay={600}
                >
                    <Link
                        href={`/movies/${getWatchUrlId(movie as any) || movie.slug}`}
                        className="block w-full h-full"
                    >
                        <div className="relative w-full h-full rounded-md overflow-hidden bg-[#0a0a0a] transition-all duration-300 group-hover/card:shadow-[0_0_15px_rgba(255,255,255,0.15)] group-hover/card:border-white/20 border border-transparent">
                            {/* Poster Image */}
                            {movie.posterUrl && !imageError ? (
                                <img
                                    src={movie.posterUrl}
                                    alt={movie.title}
                                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                    loading="lazy"
                                    onLoad={() => setImageLoaded(true)}
                                    onError={() => setImageError(true)}
                                />
                            ) : (
                                <CinematicFallback
                                    title={movie.title}
                                    variant="poster"
                                />
                            )}

                            {!imageLoaded && !imageError && (
                                <div className="absolute inset-0 bg-white/5 animate-pulse z-10" />
                            )}

                            {/* Badges - Compact */}
                            <div className="absolute top-0 left-0 flex flex-col items-start z-10">
                                {(movie.quality || movie.isBilingual) && (
                                    movie.isBilingual ? (
                                        <div className="flex items-center overflow-hidden rounded-br-xl text-[9px] font-black uppercase tracking-wider bg-black/85 border-r border-b border-white/10">
                                            <span className="bg-gradient-to-r from-purple-500/30 via-purple-600/15 to-transparent text-purple-300 pl-2.5 pr-4 py-1 [clip-path:polygon(0_0,100%_0,85%_100%,0_100%)] flex items-center justify-center">
                                                <Languages className="w-[16px] h-[16px] text-purple-300/90 stroke-[2.5]" />
                                            </span>
                                            <span className="text-white px-1.5 py-1 -ml-1.5 pl-2">
                                                {movie.quality || 'HD'}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="px-2 py-1 bg-black/80 text-white text-[10px] font-bold tracking-wider rounded-br-2xl uppercase border-r border-b border-white/10">
                                            {movie.quality}
                                        </span>
                                    )
                                )}
                            </div>

                            {/* Language Badges - Split Style - Bottom Center (Flush with edge) */}
                            {(() => {
                                const langBadges = formatLanguageBadges(movie.lang, movie.isBilingual);
                                return (langBadges.length > 0 || movie.episodeCurrent) && (
                                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex shadow-lg text-[10px] z-20 leading-none font-medium">
                                        <div className="flex rounded-t-lg overflow-hidden ring-1 ring-black/20">
                                            {langBadges.length > 0 ? langBadges.map((badge) => (
                                                <div
                                                    key={badge}
                                                    className={`px-2 py-1 ${getBadgeColor(badge)} text-white flex items-center shadow-sm whitespace-nowrap`}
                                                >
                                                    <span>{badge}</span>
                                                    {movie.episodeCurrent && (
                                                        <>
                                                            <span className="opacity-80 text-[10px] mx-0.5">.</span>
                                                            <span>{movie.episodeCurrent?.match(/\d+(?:\/\d+)?/)?.[0] || 'Full'}</span>
                                                        </>
                                                    )}
                                                </div>
                                            )) : movie.episodeCurrent && (
                                                <div className="px-2 py-1 bg-blue-600/90 backdrop-blur-md text-white flex items-center gap-1 shadow-sm font-medium whitespace-nowrap">
                                                    <span>Tập {movie.episodeCurrent?.match(/\d+(?:\/\d+)?/)?.[0] || 'Full'}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </Link>
                </HoverPreviewCard>
            </div>
        </div>
    );
}
