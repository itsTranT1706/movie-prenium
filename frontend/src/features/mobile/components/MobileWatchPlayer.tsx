'use client';

import { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ChevronLeft, MoreVertical, Maximize2, Minimize2 } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui/navigation-link';

interface MobileWatchPlayerProps {
    videoUrl: string;
    title: string;
    posterUrl?: string;
    movieId: string;
}

export function MobileWatchPlayer({ videoUrl, title, posterUrl, movieId }: MobileWatchPlayerProps) {
    const { scrollY } = useScroll();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFakeFullscreen, setIsFakeFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const activeFullscreen = isFullscreen || isFakeFullscreen;

    // Header overlay opacity (show when scrolled down)
    const headerOpacity = useTransform(scrollY, [100, 200], [0, 1]);

    // Handle screen orientation auto-lock to landscape on fullscreen
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNativeFullscreen = !!(
                document.fullscreenElement ||
                (document as any).webkitFullscreenElement ||
                (document as any).mozFullScreenElement ||
                (document as any).msFullscreenElement
            );
            setIsFullscreen(isNativeFullscreen);

            if (isNativeFullscreen) {
                // Request orientation lock to landscape if API is supported by device
                const screenObj = window.screen as any;
                if (screenObj && screenObj.orientation && typeof screenObj.orientation.lock === 'function') {
                    screenObj.orientation.lock('landscape').catch((err: any) => {
                        console.warn('[MobileWatchPlayer] Orientation lock failed:', err);
                    });
                }
            } else {
                // Unlock orientation upon exit
                const screenObj = window.screen as any;
                if (screenObj && screenObj.orientation && typeof screenObj.orientation.unlock === 'function') {
                    try {
                        screenObj.orientation.unlock();
                    } catch (err) {
                        console.warn('[MobileWatchPlayer] Orientation unlock failed:', err);
                    }
                }
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    // Prevent body scrolling during fake fullscreen
    useEffect(() => {
        if (isFakeFullscreen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isFakeFullscreen]);

    // Auto-hide controls after 3 seconds of inactivity
    useEffect(() => {
        if (!showControls) return;

        const timer = setTimeout(() => {
            setShowControls(false);
        }, 3000);

        return () => clearTimeout(timer);
    }, [showControls]);

    const toggleFullscreen = async () => {
        const wrapper = document.getElementById('mobile-video-wrapper');
        if (!wrapper) return;

        if (activeFullscreen) {
            // Exit fullscreen
            if (isFullscreen) {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if ((document as any).webkitExitFullscreen) {
                    await (document as any).webkitExitFullscreen();
                } else if ((document as any).mozCancelFullScreen) {
                    await (document as any).mozCancelFullScreen();
                } else if ((document as any).msExitFullscreen) {
                    await (document as any).msExitFullscreen();
                }
            } else {
                setIsFakeFullscreen(false);
            }
        } else {
            // Enter fullscreen
            if (wrapper.requestFullscreen) {
                try {
                    await wrapper.requestFullscreen();
                } catch (err) {
                    console.error('[MobileWatchPlayer] Native requestFullscreen failed, falling back to fake:', err);
                    setIsFakeFullscreen(true);
                }
            } else if ((wrapper as any).webkitRequestFullscreen) {
                try {
                    await (wrapper as any).webkitRequestFullscreen();
                } catch (err) {
                    console.error('[MobileWatchPlayer] Webkit requestFullscreen failed, falling back to fake:', err);
                    setIsFakeFullscreen(true);
                }
            } else {
                // Fallback to fake fullscreen for iOS Safari
                setIsFakeFullscreen(true);
            }
        }
    };

    return (
        <div className="relative w-full z-50">
            {/* Sticky Header Overlay */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="fixed top-0 left-0 right-0 h-14 bg-black/95 z-[60] flex items-center justify-between px-4 border-b border-white/5"
            >
                <NavigationLink href={`/movies/${movieId}`} className="p-2 -ml-2 text-white flex items-center">
                    <ChevronLeft className="w-6 h-6" />
                </NavigationLink>
                <div className="flex-1 text-center truncate px-2">
                    <span className="text-white text-sm font-medium truncate">{title}</span>
                </div>
                <button className="p-2 -mr-2 text-white">
                    <MoreVertical className="w-5 h-5" />
                </button>
            </motion.div>

            {/* Video Container */}
            <div 
                id="mobile-video-wrapper" 
                className={`sticky top-0 w-full bg-black z-40 transition-all ${
                    isFakeFullscreen ? 'fake-fullscreen' : ''
                } ${!showControls && activeFullscreen ? 'cursor-none' : ''}`}
                onMouseMove={() => setShowControls(true)}
                onTouchStart={() => setShowControls(true)}
            >
                <div className="video-content-holder relative w-full aspect-video overflow-hidden shadow-2xl origin-top">
                    {videoUrl ? (
                        <iframe
                            src={videoUrl}
                            className="w-full h-full object-cover"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            title={title}
                        />
                    ) : (
                        <div className="w-full h-full bg-black" />
                    )}

                    {/* Interaction Overlay for capturing clicks when controls are hidden */}
                    <div 
                        className={`absolute inset-0 z-30 transition-all ${
                            showControls ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
                        }`}
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowControls(true);
                        }}
                    />

                    {/* Gradient Overlay for controls visibility */}
                    <div className={`absolute top-0 w-full h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                        showControls ? 'opacity-100' : 'opacity-0'
                    }`} />
                    
                    <div className={`absolute bottom-0 w-full h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                        showControls ? 'opacity-100' : 'opacity-0'
                    }`} />

                    {/* Controls */}
                    <div className={`absolute top-2 left-2 z-50 transition-opacity duration-300 ${
                        showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                    }`}>
                        <NavigationLink
                            href={`/movies/${movieId}`}
                            className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/20 rounded-full backdrop-blur-sm flex items-center justify-center"
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </NavigationLink>
                    </div>

                    {/* Fullscreen Toggle Button */}
                    <div className={`absolute bottom-2 right-2 z-50 transition-opacity duration-300 ${
                        showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                    }`}>
                        <button
                            onClick={toggleFullscreen}
                            type="button"
                            className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/40 hover:bg-black/60 active:scale-95 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                            aria-label="Toggle Fullscreen"
                        >
                            {activeFullscreen ? (
                                <Minimize2 className="w-5 h-5" />
                            ) : (
                                <Maximize2 className="w-5 h-5" />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
