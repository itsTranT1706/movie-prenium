'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronLeft, ChevronRight, Server, Film, Tv, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';

interface CategoryBanner {
    slug: string;
    name: string;
    description: string;
    iconName: 'Tv' | 'Film' | 'Play' | 'Sparkles';
    featuredMovie?: {
        backdropUrl?: string;
        title: string;
        trailerUrl?: string;
    };
}

const ICON_MAP = {
    Tv,
    Film,
    Play,
    Sparkles,
};

function getYouTubeEmbedUrl(url?: string) {
    if (!url) return null;
    let videoId = '';
    if (url.includes('v=')) {
        videoId = url.split('v=')[1].split('&')[0];
    } else if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1].split('?')[0];
    } else if (url.includes('embed/')) {
        videoId = url.split('embed/')[1].split('?')[0];
    }
    
    if (!videoId) return null;
    
    return {
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoId}&rel=0&showinfo=0&iv_load_policy=3&modestbranding=1&enablejsapi=1`,
        videoId
    };
}

interface SeriesHeroCarouselProps {
    categories: CategoryBanner[];
}

export function SeriesHeroCarousel({ categories }: SeriesHeroCarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);

    const [showVideo, setShowVideo] = useState(false);
    const [isShrunk, setIsShrunk] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    
    const videoRef = useRef<HTMLIFrameElement>(null);

    const activeCategory = categories[currentIndex];
    const Icon = ICON_MAP[activeCategory.iconName];

    useEffect(() => {
        // Reset state on index change
        setShowVideo(false);
        setIsShrunk(false);
        
        // Timer for the actual presentation of the video (cross-fade)
        // Wait 3s for background preloading to finish
        const videoTransitionTimer = setTimeout(() => {
            setShowVideo(true);
        }, 3000);

        // Timer for shrinking title elements
        const shrinkTimer = setTimeout(() => {
            setIsShrunk(true);
        }, 8000); 
        
        return () => {
            clearTimeout(videoTransitionTimer);
            clearTimeout(shrinkTimer);
        };
    }, [currentIndex]);

    const toggleMute = () => {
        if (!videoRef.current) return;
        
        const message = isMuted ? 'unMute' : 'mute';
        videoRef.current.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func: message, args: [] }), 
            '*'
        );
        setIsMuted(!isMuted);
    };

    useEffect(() => {
        if (!isAutoPlaying || showVideo) return;
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % categories.length);
        }, 8000);
        return () => clearInterval(timer);
    }, [isAutoPlaying, categories.length, showVideo]);

    // Handle volume synchronization when video loads or index changes
    useEffect(() => {
        if (!showVideo || !videoRef.current) return;

        const syncVolume = () => {
            if (videoRef.current?.contentWindow) {
                // Send both unMute/mute AND playVideo commands for extra robustness
                videoRef.current.contentWindow.postMessage(
                    JSON.stringify({ 
                        event: 'command', 
                        func: isMuted ? 'mute' : 'unMute', 
                        args: [] 
                    }), 
                    '*'
                );
                // Also ensure play state if unmuted (browser autoplay hack)
                if (!isMuted) {
                    videoRef.current.contentWindow.postMessage(
                        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), 
                        '*'
                    );
                }
            }
        };

        // Multi-trigger synchronization to catch the player whenever it's ready
        const t1 = setTimeout(syncVolume, 500);
        const t2 = setTimeout(syncVolume, 1500);
        const t3 = setTimeout(syncVolume, 3000);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
        };
    }, [showVideo, currentIndex, isMuted]);

    return (
        <div 
            className="relative w-full h-[75vh] lg:h-[100vh] min-h-[600px] overflow-hidden group select-none"
            onMouseEnter={() => setIsAutoPlaying(false)}
            onMouseLeave={() => setIsAutoPlaying(true)}
        >
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeCategory.slug}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.2, ease: "easeInOut" }}
                    className="absolute inset-0"
                >
                    {/* Background Backdrop / Video */}
                    <div className="absolute inset-0">
                        {/* Static Image Backdrop */}
                        <motion.img 
                            src={activeCategory.featuredMovie?.backdropUrl || "/images/placeholder.jpg"} 
                            alt={activeCategory.name}
                            animate={{ 
                                opacity: (showVideo && activeCategory.featuredMovie?.trailerUrl) ? 0 : 1 
                            }}
                            transition={{ duration: 1.5, ease: "easeInOut" }}
                            className="w-full h-full object-cover absolute inset-0"
                        />

                        {/* Video Trailer Overlay (Preloaded) */}
                        {activeCategory.featuredMovie?.trailerUrl && (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: showVideo ? 1 : 0 }}
                                transition={{ duration: 1.5, ease: "easeInOut" }}
                                className="absolute inset-0 z-0 overflow-hidden bg-black"
                            >
                                {(() => {
                                    const youtube = getYouTubeEmbedUrl(activeCategory.featuredMovie!.trailerUrl);
                                    if (!youtube) return null;
                                    
                                    return (
                                        <iframe
                                            ref={videoRef}
                                            src={youtube.embedUrl}
                                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.77vh] min-w-full h-full min-h-[56.25vw] pointer-events-none"
                                            allow="autoplay; encrypted-media"
                                            title={activeCategory.name}
                                        />
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* Netflix-style Cinematic Gradients */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent z-[1]" />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/20 to-transparent z-[1]" />
                        <div className="absolute inset-0 bg-black/20 z-[1]" />
                    </div>

                    {/* Content Section */}
                    <motion.div 
                        layout
                        className="absolute inset-0 flex flex-col justify-end px-4 md:px-12 lg:px-20 pb-[15vh] md:pb-[20vh] z-[3]"
                    >
                        {/* Shrunk-aware Header Group (Tag + Title) */}
                        <motion.div
                            layout
                            animate={{ 
                                scale: isShrunk ? 0.6 : 1,
                                originX: 0,
                                originY: 1
                            }}
                            transition={{ 
                                duration: 1.5, 
                                ease: [0.33, 1, 0.68, 1] 
                            }}
                        >
                            <motion.div
                                initial={{ y: 30, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.3, duration: 0.8 }}
                                className="flex items-center gap-3 mb-2 md:mb-4"
                            >
                                <NavigationLink href="/" className="block">
                                    <img 
                                        src="/logo-phephim-remake.png" 
                                        alt="PhePhim Logo" 
                                        className="h-10 md:h-16 lg:h-20 w-auto object-contain drop-shadow-[0_0_20px_rgba(255,255,255,0.4)] transition-transform hover:scale-110"
                                    />
                                </NavigationLink>
                                <div className="h-4 w-[1px] bg-white/20" />
                                <span className="text-white/90 font-bold uppercase tracking-[0.4em] text-[10px] md:text-sm">S E R I E S</span>
                                
                                <div className="h-4 w-[1px] bg-white/20 ml-2" />
                                {/* Icon integration moved here for perfect title alignment */}
                                <div className={cn(
                                    "flex items-center justify-center px-2 py-1 bg-white/10 backdrop-blur-xl rounded-md border border-white/5 transition-all duration-1000",
                                    isShrunk ? "opacity-0 scale-50" : "opacity-100"
                                )}>
                                    {Icon && <Icon className="w-4 h-4 text-white" strokeWidth={2} />}
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="mb-4 md:mb-6"
                            >
                                <h1 className="font-black text-white uppercase tracking-tighter leading-none text-5xl md:text-7xl lg:text-9xl">
                                    {activeCategory.name}
                                </h1>
                            </motion.div>
                        </motion.div>

                        {/* Description - Animated Height and Opacity for stable layout */}
                        <motion.div
                            layout
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ 
                                y: isShrunk ? 10 : 0, 
                                opacity: isShrunk ? 0 : 1,
                                height: isShrunk ? 0 : "auto",
                                marginBottom: isShrunk ? 0 : 40,
                                overflow: "hidden"
                            }}
                            transition={{ 
                                duration: 1.5, 
                                ease: [0.33, 1, 0.68, 1],
                                opacity: { duration: 0.8 }
                            }}
                            className="max-w-2xl"
                        >
                            <p className="text-white text-base md:text-xl lg:text-2xl font-light leading-relaxed text-shadow-lg drop-shadow-2xl line-clamp-3 md:line-clamp-none">
                                {activeCategory.description}
                            </p>
                        </motion.div>

                        {/* Actions container with same origin for alignment */}
                        <motion.div
                            layout
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ 
                                y: 0, 
                                opacity: 1,
                                scale: isShrunk ? 0.75 : 1,
                                originX: 0,
                                originY: 1
                            }}
                            transition={{ 
                                delay: 0.9, 
                                duration: 1.5, 
                                ease: [0.33, 1, 0.68, 1]
                            }}
                            className="flex flex-wrap items-center gap-4"
                        >
                            <NavigationLink
                                href={`/series/${activeCategory.slug}`}
                                className="flex items-center gap-3 px-8 py-3 bg-white text-black rounded-md hover:bg-white/90 transition-all font-bold group/btn active:scale-95"
                                loadingType="fade"
                            >
                                <Play className="w-5 h-5 fill-current" />
                                <span className="text-lg">Khám phá ngay</span>
                            </NavigationLink>
                        </motion.div>
                    </motion.div>
                </motion.div>
            </AnimatePresence>

            {/* Navigation Controls */}
            <div className="absolute top-1/2 left-4 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity hidden md:block z-30">
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        setCurrentIndex((prev) => (prev - 1 + categories.length) % categories.length);
                    }}
                    className="w-12 h-12 flex items-center justify-center bg-black/40 text-white rounded-full hover:bg-black/60 transition-all active:scale-95"
                >
                    <ChevronLeft className="w-8 h-8" />
                </button>
            </div>
            <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity hidden md:block z-30">
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        setCurrentIndex((prev) => (prev + 1) % categories.length);
                    }}
                    className="w-12 h-12 flex items-center justify-center bg-black/40 text-white rounded-full hover:bg-black/60 transition-all active:scale-95"
                >
                    <ChevronRight className="w-8 h-8" />
                </button>
            </div>

            {/* Pagination Indicators */}
            <div className="absolute bottom-10 right-4 md:right-12 lg:right-20 flex gap-1.5 items-center z-30">
                {categories.map((_, idx) => (
                    <button
                        key={idx}
                        onClick={(e) => {
                            e.stopPropagation();
                            setCurrentIndex(idx);
                        }}
                        className={cn(
                            "h-0.5 transition-all duration-300",
                            currentIndex === idx ? "w-8 bg-gray-200" : "w-4 bg-gray-500 hover:bg-gray-400"
                        )}
                    />
                ))}
            </div>

            {/* Maturity Rating & Volume Overlay */}
            <div className="absolute bottom-[25%] right-0 flex items-center gap-4 z-40 pointer-events-none pr-4 md:pr-12 lg:pr-20 transition-all duration-700">
                {activeCategory.featuredMovie?.trailerUrl && (
                    <button
                        onClick={toggleMute}
                        className={cn(
                            "p-3 bg-black/40 hover:bg-black/60 text-white rounded-full border border-white/20 backdrop-blur-md transition-all active:scale-95 group pointer-events-auto",
                            showVideo ? "opacity-100 scale-100" : "opacity-0 scale-50 pointer-events-none"
                        )}
                        title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                    >
                        {isMuted ? (
                            <VolumeX className="w-6 h-6" />
                        ) : (
                            <Volume2 className="w-6 h-6 text-white group-hover:scale-110 transition-transform" />
                        )}
                    </button>
                )}
                <div className="py-1.5 px-4 bg-black/20 border-l-[3px] border-gray-400 text-white font-bold backdrop-blur-sm">
                    T18
                </div>
            </div>
        </div>
    );
}
