'use client';

import { useRef } from 'react';

interface CurvedVideoPlayerProps {
    videoUrl: string;
    title: string;
    posterUrl?: string; // For ambient glow effect
}

export function CurvedVideoPlayer({ videoUrl, title, posterUrl }: CurvedVideoPlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    return (
        <div ref={containerRef} className="relative w-full group flex justify-center">
            {/* SVG Clip Path Definition - Curved bottom (lõm từ trên xuống) */}
            <svg className="absolute w-0 h-0" aria-hidden="true">
                <defs>
                    <clipPath id="curved-video-clip" clipPathUnits="objectBoundingBox">
                        <path d="M 0.03,0 
                                 L 0.97,0 
                                 Q 1,0 1,0.03 
                                 L 1,0.92
                                 Q 1,0.95 0.97,0.95
                                 Q 0.5,0.88 0.03,0.95
                                 Q 0,0.95 0,0.92
                                 L 0,0.03 
                                 Q 0,0 0.03,0 Z"
                        />
                    </clipPath>
                </defs>
            </svg>

            {/* Main Wrapper - Cinematic Container (2.1:1 Aspect Ratio) */}
            <div
                className="relative overflow-hidden flex items-center justify-center bg-black/40"
                style={{
                    width: '100%',
                    maxWidth: 'none',
                    aspectRatio: '2.1/1',
                    height: 'auto',
                }}
            >
                {/* LAYER 1: Cinematic Ambient Backdrop (Blur) */}
                {posterUrl && (
                    <div
                        className="absolute inset-0 z-0 bg-cover bg-center opacity-60 blur-3xl scale-110 pointer-events-none transition-opacity duration-700"
                        style={{
                            backgroundImage: `url(${posterUrl})`,
                        }}
                    >
                        <div className="absolute inset-0 bg-black/20" />
                    </div>
                )}

                {/* Outer glow effect - Apple style */}
                <div className="absolute -inset-1 sm:-inset-2 bg-gradient-to-b from-blue-500/10 via-purple-500/5 to-transparent rounded-[24px] sm:rounded-[32px] blur-xl sm:blur-2xl z-0" />

                {/* LAYER 2: Video Player (16:9) */}
                <div
                    className="relative z-10 w-full rounded-[24px] sm:rounded-[32px] overflow-hidden shadow-2xl"
                    style={{
                        aspectRatio: '16/9',
                        height: '100%',
                        maxHeight: '100%',
                        width: 'auto',
                        margin: '0 auto',
                        clipPath: 'url(#curved-video-clip)',
                    }}
                >
                    {/* Video zone — top 87%. Ends ABOVE the clipPath curve (Y=0.88) */}
                    <div className="absolute inset-0 bg-black" style={{ bottom: '13%' }}>
                        {videoUrl && (
                            <iframe
                                ref={iframeRef}
                                src={videoUrl}
                                className="absolute inset-0 w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                title={title}
                            />
                        )}
                    </div>

                    {/* Gradient padding zone — bottom 13%, where the clipPath curve cuts */}
                    <div className="absolute left-0 right-0 bottom-0 pointer-events-none" style={{ height: '13%' }}>
                        <div className="w-full h-full bg-gradient-to-b from-black via-black/80 to-black/40" />
                    </div>

                    {/* Inner glass frame - subtle highlight */}
                    <div
                        className="absolute inset-[1.5px] sm:inset-[2px] pointer-events-none rounded-[22px] sm:rounded-[30px] z-20"
                        style={{
                            clipPath: 'url(#curved-video-clip)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                        }}
                    />
                </div>
            </div>
        </div>
    );
}
