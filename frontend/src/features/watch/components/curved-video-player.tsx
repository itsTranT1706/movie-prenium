'use client';

import { useRef, useState, useEffect } from 'react';
import { HlsVideoPlayer } from './hls-video-player';

interface CurvedVideoPlayerProps {
    m3u8Url?: string;
    embedUrl?: string;
    title: string;
    episodeName?: string;
    episodes?: { id: string; number: number; name?: string }[];
    moviePosterUrl?: string;
    onEpisodeSelect?: (episodeId: string) => void;
    posterUrl?: string; // For ambient glow effect
    movieId: string;
    episodeId: string;
    hasPrevEpisode?: boolean;
    hasNextEpisode?: boolean;
    onPrevEpisode?: () => void;
    onNextEpisode?: () => void;
    logoUrl?: string;
    genres?: string[];
    originalTitle?: string;
    serverName?: string;
    serverDisplayName?: string;
    servers?: { id: string; name: string }[];
    onServerSelect?: (serverId: string) => void;
}

export function CurvedVideoPlayer({
    m3u8Url,
    embedUrl,
    title,
    episodeName,
    episodes = [],
    moviePosterUrl,
    onEpisodeSelect,
    posterUrl,
    movieId,
    episodeId,
    hasPrevEpisode = false,
    hasNextEpisode = false,
    onPrevEpisode,
    onNextEpisode,
    logoUrl,
    genres = [],
    originalTitle,
    serverName,
    serverDisplayName,
    servers = [],
    onServerSelect
}: CurvedVideoPlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [useEmbed, setUseEmbed] = useState(false);

    // Reset fallback when stream changes
    useEffect(() => {
        setUseEmbed(false);
    }, [m3u8Url]);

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
                        {!useEmbed && m3u8Url ? (
                            <HlsVideoPlayer
                                m3u8Url={m3u8Url}
                                fallbackEmbedUrl={embedUrl}
                                title={title}
                                episodeName={episodeName}
                                episodes={episodes}
                                moviePosterUrl={moviePosterUrl || posterUrl}
                                onEpisodeSelect={onEpisodeSelect}
                                posterUrl={posterUrl}
                                movieId={movieId}
                                episodeId={episodeId}
                                hasPrevEpisode={hasPrevEpisode}
                                  hasNextEpisode={hasNextEpisode}
                                  onPrevEpisode={onPrevEpisode}
                                  onNextEpisode={onNextEpisode}
                                  onSwitchToEmbed={() => setUseEmbed(true)}
                                  isMobile={false}
                                  logoUrl={logoUrl}
                                  genres={genres}
                                  originalTitle={originalTitle}
                                  serverName={serverName}
                                  serverDisplayName={serverDisplayName}
                                  servers={servers}
                                  onServerSelect={onServerSelect}
                            />
                        ) : embedUrl ? (
                            <iframe
                                ref={iframeRef}
                                src={embedUrl}
                                className="absolute inset-0 w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                title={title}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-zinc-500 text-xs">
                                Không có nguồn video khả dụng
                            </div>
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
