'use client';

import { useRef, useState, useEffect } from 'react';
import { HlsVideoPlayer } from './hls-video-player';
import type { ExclusiveSource } from '../lib/play-exclusive';

interface CurvedVideoPlayerProps {
    m3u8Url?: string;
    /** A video on our own servers; played instead of m3u8Url. */
    exclusive?: ExclusiveSource;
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
    description?: string;
    serverName?: string;
    serverDisplayName?: string;
    servers?: { id: string; name: string }[];
    onServerSelect?: (serverId: string) => void;
    mediaType?: string;
    releaseYear?: string | number;
    movieDuration?: number | string;
    rating?: number;
    dbSubtitles?: any[];
    onFullscreenChange?: (isFullscreen: boolean) => void;
    children?: React.ReactNode;
}

export function CurvedVideoPlayer({
    m3u8Url,
    exclusive,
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
    description,
    serverName,
    serverDisplayName,
    servers = [],
    onServerSelect,
    mediaType,
    releaseYear,
    movieDuration,
    rating,
    dbSubtitles = [],
    onFullscreenChange,
    children
}: CurvedVideoPlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [useEmbed, setUseEmbed] = useState(!m3u8Url && !exclusive && !!embedUrl);

    // Reset fallback when stream changes
    useEffect(() => {
        setUseEmbed(false);
    }, [m3u8Url, exclusive?.sourceId]);

    return (
        <div ref={containerRef} className="relative w-full flex justify-center">
            {/* Ambient Backdrop (Youtube Style) */}
            {posterUrl && (
                <div
                    className="absolute inset-0 z-0 bg-cover bg-center opacity-60 blur-[60px] pointer-events-none transition-opacity duration-700"
                    style={{ backgroundImage: `url(${posterUrl})` }}
                />
            )}

            <div className="relative z-10 w-full flex flex-col px-4 md:px-12">
                {!useEmbed && (m3u8Url || exclusive) ? (
                    <HlsVideoPlayer
                        m3u8Url={m3u8Url || ''}
                        exclusive={exclusive}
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
                        onSwitchToEmbed={exclusive ? undefined : () => setUseEmbed(true)}
                        isMobile={false}
                        logoUrl={logoUrl}
                        genres={genres}
                        originalTitle={originalTitle}
                        description={description}
                        serverName={serverName}
                        serverDisplayName={serverDisplayName}
                        servers={servers}
                        onServerSelect={onServerSelect}
                        mediaType={mediaType}
                        releaseYear={releaseYear}
                        movieDuration={movieDuration}
                        rating={rating}
                        dbSubtitles={dbSubtitles}
                        onFullscreenChange={onFullscreenChange}
                    >
                        {children}
                    </HlsVideoPlayer>
                ) : embedUrl ? (
                    <div className="w-full flex flex-col gap-4">
                        <div className="w-full rounded-md overflow-hidden bg-black shadow-2xl">
                            <iframe
                                ref={iframeRef}
                                src={embedUrl}
                                className="w-full h-full border-0 aspect-video"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                title={title}
                            />
                        </div>
                        {children}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-zinc-500 text-xs">
                        Không có nguồn video khả dụng
                    </div>
                )}
            </div>
        </div>
    );
}
