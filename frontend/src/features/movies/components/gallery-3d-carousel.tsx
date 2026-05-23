'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star, Clock, Play, VolumeX, Volume2, X, Maximize2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import Image from 'next/image';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';

export interface GalleryItem {
    id: string;
    type: 'video' | 'image';
    url: string;
    title?: string;
    rating?: number;
    duration?: string;
    category?: string;
    year?: string;
}

interface Gallery3DCarouselProps {
    items: GalleryItem[];
}

export function Gallery3DCarousel({ items }: Gallery3DCarouselProps) {
    // Ensure we have enough items for the effect by cloning if needed
    const displayItems = items.length === 0 ? [] : items.length < 5
        ? [...items, ...items, ...items, ...items, ...items].slice(0, Math.max(5, items.length * 3)) // minimal cloning to get 5+
        : items;

    // Normalize IDs for cloning
    const normalizedItems = displayItems.map((item, idx) => ({
        ...item,
        uniqueId: `${item.id}-${idx}`
    }));

    const [activeIndex, setActiveIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(null);

    const toggleMute = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMuted(!isMuted);
    };

    const handleNext = useCallback(() => {
        setActiveIndex((prev) => (prev + 1) % normalizedItems.length);
        setIsPlaying(false);
    }, [normalizedItems.length]);

    const handlePrev = useCallback(() => {
        setActiveIndex((prev) => (prev - 1 + normalizedItems.length) % normalizedItems.length);
        setIsPlaying(false);
    }, [normalizedItems.length]);

    const handleNextLightbox = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        setSelectedItemIndex((prev) => (prev !== null ? (prev + 1) % normalizedItems.length : null));
    };

    const handlePrevLightbox = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        setSelectedItemIndex((prev) => (prev !== null ? (prev - 1 + normalizedItems.length) % normalizedItems.length : null));
    };

    const handleCloseLightbox = () => setSelectedItemIndex(null);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (selectedItemIndex === null) return;
            if (e.key === 'Escape') handleCloseLightbox();
            if (e.key === 'ArrowRight') handleNextLightbox();
            if (e.key === 'ArrowLeft') handlePrevLightbox();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedItemIndex, normalizedItems.length]);

    // Touch swipe support for mobile
    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);
    const minSwipeDistance = 50;

    const onTouchStart = (e: React.TouchEvent) => {
        touchEndX.current = null;
        touchStartX.current = e.targetTouches[0].clientX;
    };

    const onTouchMove = (e: React.TouchEvent) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const onTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) return;
        const distance = touchStartX.current - touchEndX.current;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;
        if (isLeftSwipe) handleNext();
        if (isRightSwipe) handlePrev();
    };

    const getVisibleItems = () => {
        const count = normalizedItems.length;
        if (count === 0) return [];

        const centerIndex = activeIndex;
        // Calculate offsets correctly for circular wrap
        const itemsWithOffset = normalizedItems.map((item, index) => {
            let offset = index - centerIndex;
            if (offset > count / 2) offset -= count;
            if (offset < -count / 2) offset += count;
            return { ...item, offset, index };
        });

        // Filter nearest 3 items and sort by z-index (painters algorithm)
        return itemsWithOffset
            .filter(item => Math.abs(item.offset) <= 1) // Only show center + 1 on each side
            .sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset)); // Render outer ones first
    };

    return (
        <div
            className="relative w-full h-[200px] lg:h-[280px] flex items-center justify-center py-2 perspective-500 overflow-visible mt-4 lg:mt-6 touch-pan-y"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* Background blur effect for ambiance */}
            <div
                className="absolute inset-0 bg-cover bg-center opacity-30 blur-3xl transition-all duration-700 rounded-xl overflow-hidden"
                style={{ backgroundImage: `url(${normalizedItems[activeIndex]?.type === 'image' ? normalizedItems[activeIndex].url : normalizedItems[activeIndex].type === 'video' ? `https://img.youtube.com/vi/${getYouTubeVideoId(normalizedItems[activeIndex].url)}/mqdefault.jpg` : ''})` }}
            />

            {/* Navigation Buttons */}
            <button
                onClick={handlePrev}
                className="absolute -left-6 z-40 p-2 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-all hover:scale-110"
            >
                <ChevronLeft className="w-5 h-5" />
            </button>
            <button
                onClick={handleNext}
                className="absolute -right-6 z-40 p-2 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-all hover:scale-110"
            >
                <ChevronRight className="w-5 h-5" />
            </button>

            {/* Carousel Items */}
            <div className="relative w-full h-full flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
                {getVisibleItems().map((item) => {
                    const isCenter = item.offset === 0;
                    const offset = item.offset;

                    return (
                        <motion.div
                            key={item.uniqueId}
                            initial={false}
                            animate={{
                                scale: isCenter ? 1 : 0.65,
                                x: `${offset * 55}%`,
                                y: isCenter ? 0 : 8,
                                rotateY: -offset * 15,
                                zIndex: isCenter ? 50 : 30,
                                opacity: isCenter ? 1 : 0.55,
                            }}
                            transition={{ type: 'tween', duration: 0.35, ease: 'easeOut' }}
                            className={cn(
                                "group absolute w-[60%] sm:w-[55%] lg:w-[50%] aspect-video rounded-xl overflow-hidden shadow-2xl border border-white/10 bg-black cursor-pointer origin-center will-change-transform",
                                isCenter ? "cursor-pointer ring-1 ring-white/20 brightness-100" : "cursor-pointer brightness-50"
                            )}
                            onClick={(e) => {
                                if (offset < 0) handlePrev();
                                else if (offset > 0) handleNext();
                                else {
                                    // Click center item to open Lightbox
                                    setSelectedItemIndex(item.index);
                                }
                            }}
                            style={{ transformStyle: 'preserve-3d' }}
                        >
                            {/* Media Content */}
                            <div className="relative w-full h-full">
                                {item.type === 'video' ? (
                                    isCenter ? (
                                        <>
                                            <iframe
                                                src={`https://www.youtube.com/embed/${getYouTubeVideoId(item.url)}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&loop=1&playlist=${getYouTubeVideoId(item.url)}`}
                                                title={item.title}
                                                className="w-full h-full pointer-events-none"
                                                allowFullScreen
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            />
                                            {/* Mute Toggle Button */}
                                            <button
                                                onClick={toggleMute}
                                                className="absolute top-2 left-2 z-40 p-1.5 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-all hover:scale-110"
                                            >
                                                {isMuted ? (
                                                    <VolumeX className="w-4 h-4" />
                                                ) : (
                                                    <Volume2 className="w-4 h-4" />
                                                )}
                                            </button>
                                        </>
                                    ) : (
                                        <div className="relative w-full h-full group">
                                            <img
                                                src={`https://img.youtube.com/vi/${getYouTubeVideoId(item.url)}/mqdefault.jpg`}
                                                alt={item.title}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )
                                ) : (
                                    <div className="w-full h-full select-none pointer-events-none">
                                        <img
                                            src={item.url}
                                            alt={item.title}
                                            className="w-full h-full object-cover pointer-events-none"
                                            draggable={false}
                                            onContextMenu={(e) => e.preventDefault()}
                                        />
                                    </div>
                                )}

                                {/* Overlays */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent pointer-events-none" />

                                {/* Top Left - Duration/Time Tag */}
                                {item.duration && (
                                    <div className="absolute top-2 left-0 bg-[#22c55e] text-black text-[10px] font-bold px-2 py-0.5 rounded-r-full shadow-lg z-10">
                                        {item.duration}
                                    </div>
                                )}

                                {/* Top Right - Rating */}
                                {item.rating && (
                                    <div className="absolute top-2 right-2 flex items-center gap-1 text-white text-shadow-sm font-bold z-10">
                                        <Star className="w-3 h-3 fill-[#22c55e] text-[#22c55e]" />
                                        <span className="text-xs">{item.rating.toFixed(1)}/10</span>
                                    </div>
                                )}

                                {/* Netflix-Style Glass Zoom Overlay (Center only) */}
                                {isCenter && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-500 z-20 pointer-events-none overflow-hidden">
                                        <div className="relative transform scale-75 group-hover:scale-100 transition-transform duration-500 ease-out">
                                            {/* Subtle Glow */}
                                            <div className="absolute inset-0 bg-white/20 blur-2xl rounded-full scale-110" />
                                            
                                            {/* Icon Button (Glass Morphism) */}
                                            <div className="relative p-5 bg-white/10 backdrop-blur-md rounded-full border border-white/20 shadow-2xl flex items-center justify-center">
                                                <Maximize2 className="w-8 h-8 text-white stroke-[2px] transition-transform duration-700 group-hover:scale-110 group-hover:rotate-12" />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Bottom Content */}
                                <div className="absolute bottom-0 left-0 right-0 p-3 z-10">
                                    <h3 className="text-sm font-bold text-white mb-0.5 line-clamp-1 text-shadow-md">
                                        {item.title || 'Movie Title'}
                                    </h3>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* Lightbox Overlay */}
            <AnimatePresence>
                {selectedItemIndex !== null && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-2xl p-4 md:p-8 lg:p-12 pt-20 md:pt-24 lg:pt-32"
                        onClick={handleCloseLightbox}
                    >
                         {/* Ambient Background Glow */}
                        <div
                            className="absolute inset-0 opacity-40 blur-[120px] pointer-events-none"
                            style={{
                                backgroundImage: `radial-gradient(circle at 50% 50%, 
                                    ${normalizedItems[selectedItemIndex].type === 'image' ? 'rgba(74, 222, 128, 0.3)' : 'rgba(59, 130, 246, 0.3)'}, 
                                    transparent 70%)`
                            }}
                        />

                        <motion.button
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity : 0, scale: 0.8 }}
                            className="absolute top-20 right-4 md:top-24 md:right-8 lg:top-32 lg:right-12 z-[10001] p-2.5 md:p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all hover:rotate-90 shadow-2xl border border-white/20 group backdrop-blur-md"
                            onClick={handleCloseLightbox}
                        >
                            <X className="w-5 h-5 md:w-6 h-6 group-hover:scale-110 transition-transform" />
                        </motion.button>

                        {/* Navigation Buttons */}
                        <button
                            onClick={handlePrevLightbox}
                            className="absolute left-2 md:left-6 lg:left-8 z-[110] p-2 md:p-3 bg-white/5 hover:bg-white/15 rounded-full text-white transition-all hover:scale-110 active:scale-95 border border-white/5"
                        >
                            <ChevronLeft className="w-6 h-6 md:w-8 h-8" />
                        </button>
                        <button
                            onClick={handleNextLightbox}
                            className="absolute right-2 md:right-6 lg:right-8 z-[110] p-2 md:p-3 bg-white/5 hover:bg-white/15 rounded-full text-white transition-all hover:scale-110 active:scale-95 border border-white/5"
                        >
                            <ChevronRight className="w-6 h-6 md:w-8 h-8" />
                        </button>

                        {/* Media Content Container */}
                        <motion.div
                            key={selectedItemIndex}
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="relative w-full max-w-4xl lg:max-w-5xl max-h-[70vh] md:max-h-[75vh] lg:max-h-[80vh] aspect-video rounded-2xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] border border-white/15 bg-black"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Content Glow Effect */}
                            <div className="absolute inset-0 z-0 bg-gradient-to-tr from-blue-500/5 to-emerald-500/5 opacity-50" />

                            <div className="relative z-10 w-full h-full">
                                {normalizedItems[selectedItemIndex].type === 'video' ? (
                                    <iframe
                                        src={`https://www.youtube.com/embed/${getYouTubeVideoId(normalizedItems[selectedItemIndex].url)}?autoplay=1&controls=1`}
                                        title={normalizedItems[selectedItemIndex].title}
                                        className="w-full h-full border-0"
                                        allowFullScreen
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    />
                                ) : (
                                    <img
                                        src={normalizedItems[selectedItemIndex].url}
                                        alt={normalizedItems[selectedItemIndex].title}
                                        className="w-full h-full object-contain"
                                    />
                                )}
                            </div>

                            {/* Info Overlay */}
                            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none z-20">
                                <h2 className="text-xl md:text-2xl font-bold text-white mb-2 text-shadow-lg">
                                    {normalizedItems[selectedItemIndex].title}
                                </h2>
                                <div className="flex items-center gap-4 text-sm text-gray-300">
                                    {normalizedItems[selectedItemIndex].rating && (
                                        <div className="flex items-center gap-1 bg-[#22c55e]/20 px-2 py-0.5 rounded-md border border-[#22c55e]/30">
                                            <Star className="w-4 h-4 fill-[#22c55e] text-[#22c55e]" />
                                            <span className="font-bold text-white tracking-tighter">{normalizedItems[selectedItemIndex].rating.toFixed(1)}</span>
                                        </div>
                                    )}
                                    {normalizedItems[selectedItemIndex].duration && (
                                        <div className="flex items-center gap-1.5 opacity-80">
                                            <Clock className="w-3.5 h-3.5" />
                                            {normalizedItems[selectedItemIndex].duration}
                                        </div>
                                    )}
                                    {normalizedItems[selectedItemIndex].year && (
                                        <span className="opacity-80">{normalizedItems[selectedItemIndex].year}</span>
                                    )}
                                    {normalizedItems[selectedItemIndex].category && (
                                        <span className="px-2 py-0.5 bg-white/10 rounded-md text-[10px] uppercase font-bold tracking-wider">{normalizedItems[selectedItemIndex].category}</span>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

