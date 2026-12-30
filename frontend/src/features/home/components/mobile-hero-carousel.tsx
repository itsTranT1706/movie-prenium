'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Play, Info, Plus } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { NavigationLink } from '@/shared/components/ui';
import { optimizeImageUrl } from '@/shared/lib/utils/image-utils';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { bannerScore, type FilmInfo } from '@/shared/lib/film-info';
import { ScoreName } from '@/shared/components/ui/score-name';

interface FeaturedMovie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    posterUrl: string;
    backdropUrl: string; // Used for background blur
    rating: number;
    isExclusive?: boolean;
    info?: FilmInfo;
    year: number | string;
    quality: string;
    duration?: string;
    genre: string;
    description: string;
}

interface MobileHeroCarouselProps {
    movies: FeaturedMovie[];
}

export function MobileHeroCarousel({ movies }: MobileHeroCarouselProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);

    // Filter to top 10 max for the carousel
    const displayMovies = movies.slice(0, 10);

    const handleNext = () => {
        setActiveIndex((prev) => (prev + 1) % displayMovies.length);
        setIsAutoPlaying(false);
    };

    const handlePrev = () => {
        setActiveIndex((prev) => (prev - 1 + displayMovies.length) % displayMovies.length);
        setIsAutoPlaying(false);
    };

    // Auto-advance logic
    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (isAutoPlaying) {
            interval = setInterval(() => {
                setActiveIndex((prev) => (prev + 1) % displayMovies.length);
            }, 6000);
        }

        return () => clearInterval(interval);
    }, [isAutoPlaying, displayMovies.length]);


    // Touch handling
    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);
    const minSwipeDistance = 40;

    const onTouchStart = (e: React.TouchEvent) => {
        touchEndX.current = null;
        touchStartX.current = e.targetTouches[0].clientX;
        setIsAutoPlaying(false); // Pause on interaction
    };

    const onTouchMove = (e: React.TouchEvent) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const onTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) {
            setIsAutoPlaying(true); // Resume even if no swipe was detected (just a tap)
            return;
        }

        const distance = touchStartX.current - touchEndX.current;
        if (distance > minSwipeDistance) handleNext();
        else if (distance < -minSwipeDistance) handlePrev();

        // Resume autoplay after interaction
        setTimeout(() => setIsAutoPlaying(true), 5000);
    };

    // Calculate visible items for Fan Effect
    const getVisibleItems = () => {
        const total = displayMovies.length;
        if (total === 0) return [];

        const center = activeIndex;
        // Map items with relative offset
        const itemsWithOffset = displayMovies.map((movie, index) => {
            let offset = index - center;
            if (offset > total / 2) offset -= total;
            if (offset < -total / 2) offset += total;
            return { ...movie, offset, originalIndex: index };
        });

        // Only show center + 1 on each side for the fan effect
        return itemsWithOffset
            .filter(item => Math.abs(item.offset) <= 1)
            .sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));
    };

    const activeMovie = displayMovies[activeIndex];
    const score = activeMovie && bannerScore(activeMovie);

    if (!activeMovie) return null;

    return (
        <div className="mobile-hero-carousel-container relative w-full h-[90vh] sm:h-[85vh] overflow-hidden bg-black flex flex-col">
            {/* Background Image (Blurred Poster as requested) - Optimized for mobile performance */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div
                    className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 blur-xl opacity-70 scale-110"
                    style={{ backgroundImage: `url(${optimizeImageUrl(activeMovie.posterUrl, 'w300')})` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/95 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-transparent" />
            </div>

            <div
                className="carousel-touch-area relative z-10 flex-[1.2] flex items-center justify-center pt-32 pb-4"
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
            >
                <div className="relative w-full h-full flex items-center justify-center">
                    <AnimatePresence mode="popLayout">
                        {getVisibleItems().map((item) => {
                            const isCenter = item.offset === 0;
                            const isLeft = item.offset === -1;
                            const isRight = item.offset === 1;

                            return (
                                <motion.div
                                    key={item.id}
                                    initial={false}
                                    animate={{
                                        x: isCenter ? 0 : isLeft ? '-45%' : '45%',
                                        y: isCenter ? 0 : 30,
                                        scale: isCenter ? 1 : 0.75,
                                        rotateZ: isCenter ? 0 : isLeft ? -6 : 6, // Simplified: removed 3D rotateY for better mobile performance
                                        opacity: isCenter ? 1 : 0.4,
                                    }}
                                    style={{
                                        zIndex: isCenter ? 50 : 40,
                                    }}
                                    transition={{ type: 'spring', stiffness: 350, damping: 35, mass: 0.8 }} // Stiffer, less wobbly
                                    className={cn(
                                        "carousel-poster-item absolute w-[50%] aspect-[2/3] max-h-[32vh] rounded-xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.6)] origin-center bg-black border border-white/10",
                                        isCenter ? "ring-1 ring-white/20" : "pointer-events-none"
                                    )}
                                    onClick={() => {
                                        if (item.offset < 0) handlePrev();
                                        if (item.offset > 0) handleNext();
                                    }}
                                >
                                    <img
                                        src={optimizeImageUrl(item.posterUrl, 'w500')} // Reduced poster size slightly for better memory usage
                                        alt={item.title}
                                        className="w-full h-full object-cover"
                                        draggable={false}
                                    />
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            </div>

            {/* Active Movie Info */}
            <div className="carousel-info-area relative z-20 px-6 pb-4 text-center space-y-4 flex-1 flex flex-col justify-end">
                <motion.div
                    key={activeMovie.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                >
                    <h1 className="carousel-title text-2xl font-black text-white mb-1 line-clamp-2 leading-tight tracking-tight">
                        {activeMovie.title}
                    </h1>
                    
                    <p className="text-[10px] font-bold text-gray-400 mb-4 line-clamp-1 uppercase tracking-[0.2em] opacity-70">
                        {activeMovie.genre.split(',').slice(0, 2).join(' • ')}
                    </p>

                    {/* Action Buttons (Netflix Style: White & Black) */}
                    <div className="carousel-buttons flex items-center justify-center gap-3 w-full max-w-sm mx-auto mb-5">
                        <NavigationLink
                            href={`/watch/${getWatchUrlId(activeMovie) || activeMovie.slug || activeMovie.id}`}
                            className="flex-1 h-11 flex items-center justify-center gap-2 bg-white text-black rounded-md font-black text-sm shadow-xl active:scale-95 transition-all hover:bg-gray-200"
                        >
                            <Play className="w-4 h-4 fill-black" />
                            <span>Xem Phim</span>
                        </NavigationLink>

                        <NavigationLink
                            href={`/movies/${getWatchUrlId(activeMovie) || activeMovie.externalId || activeMovie.id}`}
                            className="flex-1 h-11 flex items-center justify-center gap-2 bg-[#2f2f2f]/90 text-white rounded-md font-bold text-sm shadow-xl active:scale-95 transition-all hover:bg-[#3f3f3f]"
                        >
                            <Info className="w-4 h-4" />
                            <span>Thông tin</span>
                        </NavigationLink>
                    </div>

                    {/* Metadata Tags */}
                    <div className="carousel-metadata flex flex-wrap items-center justify-center gap-2 mb-5">
                        {score && (
                            <span className="px-2 py-0.5 border border-white/20 rounded text-white font-black text-[9px] bg-white/5 uppercase tracking-wider">
                                <ScoreName {...score} isExclusive={activeMovie.isExclusive} className="h-3" /> {score.value}
                            </span>
                        )}
                        <span className="px-2 py-0.5 border border-white/20 rounded text-white font-black text-[9px] bg-white/5 uppercase tracking-wider">
                            {activeMovie.quality}
                        </span>
                        <span className="px-2 py-0.5 border border-white/20 rounded text-white font-black text-[9px] bg-white/5 uppercase tracking-wider">
                            T18
                        </span>
                        <span className="px-2 py-0.5 border border-white/20 rounded text-white font-black text-[9px] bg-white/5 uppercase tracking-wider">
                            {activeMovie.year}
                        </span>
                    </div>

                    {/* Description */}
                    <p className="text-gray-300/80 text-[11px] line-clamp-2 px-4 leading-relaxed mb-6 font-medium">
                        {activeMovie.description}
                    </p>
                </motion.div>
            </div>

            {/* Pagination Dots */}
            <div className="relative z-30 flex justify-center gap-1.5 pb-6">
                {displayMovies.map((_, idx) => (
                    <button
                        key={idx}
                        onClick={() => {
                            setActiveIndex(idx);
                            setIsAutoPlaying(false);
                        }}
                        className={cn(
                            "h-1 rounded-full transition-all duration-500",
                            idx === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/20"
                        )}
                    />
                ))}
            </div>
        </div>
    );
}
