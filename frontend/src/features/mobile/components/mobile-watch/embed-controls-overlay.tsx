'use client';

import React from 'react';
import { SkipBack, SkipForward, ChevronLeft, Maximize2, Minimize2 } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui/navigation-link';

interface EmbedControlsOverlayProps {
    showControls: boolean;
    activeFullscreen: boolean;
    hasPrevEpisode: boolean;
    hasNextEpisode: boolean;
    currentEpisodeIndex: number;
    currentServerId: string;
    movieId: string;
    onPrevEpisode: () => void;
    onNextEpisode: () => void;
    onToggleFullscreen: () => void;
    showEpisodeButton: boolean;
    onOpenDrawer: () => void;
}

export function EmbedControlsOverlay({
    showControls,
    activeFullscreen,
    hasPrevEpisode,
    hasNextEpisode,
    currentServerId,
    movieId,
    onPrevEpisode,
    onNextEpisode,
    onToggleFullscreen,
    showEpisodeButton,
    onOpenDrawer,
}: EmbedControlsOverlayProps) {
    return (
        <>
            {/* Gradient Overlays */}
            <div className={`absolute top-0 w-full h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                showControls ? 'opacity-100' : 'opacity-0'
            }`} />
            <div className={`absolute bottom-0 w-full h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                showControls ? 'opacity-100' : 'opacity-0'
            }`} />

            {/* Previous Episode */}
            {hasPrevEpisode && (
                <div className={`absolute left-20 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300 ${
                    showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); onPrevEpisode(); }}
                        type="button"
                        className="p-3 text-white/90 hover:text-white bg-black/40 hover:bg-black/60 active:scale-90 rounded-full backdrop-blur-sm border border-white/10 shadow-lg"
                        title="Tập trước"
                    >
                        <SkipBack className="w-4 h-4 fill-current" />
                    </button>
                </div>
            )}

            {/* Next Episode */}
            {hasNextEpisode && (
                <div className={`absolute right-20 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300 ${
                    showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); onNextEpisode(); }}
                        type="button"
                        className="p-3 text-white/90 hover:text-white bg-black/40 hover:bg-black/60 active:scale-90 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer border border-white/60 shadow-lg"
                        title="Tập sau"
                    >
                        <SkipForward className="w-4 h-4 fill-current" />
                    </button>
                </div>
            )}

            {/* Back Button */}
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

            {/* Episode List Button (Fullscreen only) */}
            {activeFullscreen && showEpisodeButton && (
                <div className={`absolute top-2 right-2 z-50 transition-opacity duration-300 ${
                    showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); onOpenDrawer(); }}
                        type="button"
                        className="px-3 py-1.5 text-[9px] text-white/90 hover:text-white font-black uppercase tracking-widest bg-black/40 hover:bg-black/60 active:scale-[0.97] rounded-full backdrop-blur-sm flex items-center gap-1 transition-all cursor-pointer border border-white/60 shadow-md"
                    >
                        <span>Danh sách tập</span>
                    </button>
                </div>
            )}

            {/* Fullscreen Toggle */}
            <div className={`absolute bottom-2 right-2 z-50 transition-opacity duration-300 ${
                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}>
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleFullscreen(); }}
                    type="button"
                    className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/40 hover:bg-black/60 active:scale-95 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                    aria-label="Toggle Fullscreen"
                >
                    {activeFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                </button>
            </div>
        </>
    );
}