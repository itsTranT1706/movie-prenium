'use client';

import { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ChevronLeft, MoreVertical, List, Search } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { useRouter, useParams } from 'next/navigation';
import { HlsVideoPlayer } from '@/features/watch/components/hls-video-player';
import { formatServerName } from '@/shared/lib/utils';
import { useMobileFullscreen } from './mobile-watch/use-mobile-fullscreen';
import { EmbedControlsOverlay } from './mobile-watch/embed-controls-overlay';
import { FullscreenEpisodeDrawer } from './mobile-watch/fullscreen-episode-drawer';

import type { SubtitleOption } from '@/features/watch/lib/subtitle-choice';
import type { ExclusiveSource } from '@/features/watch/lib/play-exclusive';
import { PlayerActions } from '@/features/watch/components/hls-video-player';

interface MobileWatchPlayerProps {
    videoUrl: string;
    m3u8Url?: string;
    /** A video on our own servers; played instead of m3u8Url. */
    exclusive?: ExclusiveSource;
    embedUrl?: string;
    title: string;
    posterUrl?: string;
    movieId: string;
    mediaType?: string;
    dbSubtitles?: SubtitleOption[];
    seasons?: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
    playerActions?: React.MutableRefObject<PlayerActions | null>;
}

export function MobileWatchPlayer({
    videoUrl,
    m3u8Url,
    exclusive,
    embedUrl,
    title,
    posterUrl,
    movieId,
    mediaType,
    dbSubtitles,
    seasons = [],
    currentServerId = 'server1',
    currentEpisodeId = 'e1',
    playerActions,
}: MobileWatchPlayerProps) {
    const router = useRouter();
    const params = useParams();
    const urlId = params?.id as string;
    const watchId = urlId || movieId;

    const [selectedSeasonId, setSelectedSeasonId] = useState(currentServerId);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showControls, setShowControls] = useState(true);
    const [useEmbed, setUseEmbed] = useState(false);
    const { scrollY } = useScroll();

    const {
        activeFullscreen,
        toggleFullscreen,
        setFullscreen,
    } = useMobileFullscreen();

    const headerOpacity = useTransform(scrollY, [100, 200], [0, 1]);

    const activeSeason = seasons?.find((s) => s.id === currentServerId) || seasons?.[0];
    const activeEpisodes = activeSeason?.episodes || [];
    const currentEpisodeIndex = activeEpisodes.findIndex((ep: any) => ep.id === currentEpisodeId);

    useEffect(() => { setUseEmbed(false); }, [m3u8Url, exclusive?.sourceId]);
    useEffect(() => { if (currentServerId) setSelectedSeasonId(currentServerId); }, [currentServerId]);
    useEffect(() => {
        if (isDrawerOpen && activeFullscreen) {
            const timer = setTimeout(() => {
                const el = document.getElementById('fullscreen-active-episode-item');
                if (el) el.scrollIntoView({ behavior: 'auto', block: 'center' });
            }, 250);
            return () => clearTimeout(timer);
        }
    }, [isDrawerOpen, activeFullscreen, currentEpisodeId, selectedSeasonId]);
    useEffect(() => { if (!isDrawerOpen) setSearchQuery(''); }, [isDrawerOpen]);

    // Auto-hide controls
    useEffect(() => {
        if (!showControls) return;
        const timer = setTimeout(() => setShowControls(false), 3000);
        return () => clearTimeout(timer);
    }, [showControls]);

    // Iframe tap detection
    useEffect(() => {
        const handleBlur = () => {
            setTimeout(() => {
                if (document.activeElement?.tagName === 'IFRAME') {
                    setShowControls((prev) => !prev);
                    window.focus();
                }
            }, 150);
        };
        window.addEventListener('blur', handleBlur);
        return () => window.removeEventListener('blur', handleBlur);
    }, []);

    const handleEpisodeClick = (seasonId: string, epId: string) => {
        router.push(`/watch/${watchId}?server=${seasonId}&episode=${epId}`, { scroll: false });
    };

    return (
        <div className="relative w-full z-50">
            {/* Sticky Header */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="fixed top-0 left-0 right-0 h-14 bg-black/95 z-[60] flex items-center justify-between px-4 border-b border-white/5"
            >
                <NavigationLink href={`/movies/${movieId}`} className="p-2 -ml-2 text-white">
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
                className={`sticky top-0 w-full bg-black z-40 transition-all ${!showControls && activeFullscreen ? 'cursor-none' : ''}`}
                onMouseMove={() => setShowControls(true)}
                onTouchStart={() => setShowControls(true)}
            >
                <div className="video-content-holder relative w-full aspect-[16/10] overflow-hidden shadow-2xl origin-top">
                    {!useEmbed && (m3u8Url || exclusive) ? (
                        <HlsVideoPlayer
                            key={`${currentEpisodeId}_${exclusive?.sourceId ?? m3u8Url}`}
                            m3u8Url={m3u8Url || ''}
                            exclusive={exclusive}
                            fallbackEmbedUrl={embedUrl}
                            title={title}
                            posterUrl={posterUrl}
                            movieId={movieId}
                            mediaType={mediaType}
                            dbSubtitles={dbSubtitles}
                            episodeId={currentEpisodeId}
                            playerActions={playerActions}
                            hasPrevEpisode={currentEpisodeIndex > 0}
                            hasNextEpisode={currentEpisodeIndex !== -1 && currentEpisodeIndex < activeEpisodes.length - 1}
                            onPrevEpisode={() => {
                                const prevEp = activeEpisodes[currentEpisodeIndex - 1];
                                handleEpisodeClick(currentServerId, prevEp.id);
                            }}
                            onNextEpisode={() => {
                                const nextEp = activeEpisodes[currentEpisodeIndex + 1];
                                handleEpisodeClick(currentServerId, nextEp.id);
                            }}
                            onSwitchToEmbed={exclusive ? undefined : () => setUseEmbed(true)}
                            isMobile={true}
                            episodes={activeEpisodes}
                            moviePosterUrl={posterUrl}
                            onFullscreenChange={(fs) => setFullscreen(fs)}
                            onEpisodeSelect={(epId) => handleEpisodeClick(currentServerId, epId)}
                            serverName={currentServerId}
                            serverDisplayName={formatServerName(seasons.find(s => s.id === currentServerId)?.name)}
                            servers={seasons.map((s: any) => ({ id: s.id, name: s.name }))}
                            onServerSelect={(sId) => {
                                const currentEp = seasons.find((s: any) => s.id === currentServerId)?.episodes?.find((ep: any) => ep.id === currentEpisodeId);
                                const newSeason = seasons.find((s: any) => s.id === sId);
                                const matchingEp = newSeason?.episodes?.find((ep: any) => ep.number === currentEp?.number);
                                handleEpisodeClick(sId, matchingEp?.id || newSeason?.episodes?.[0]?.id || '');
                            }}
                        />
                    ) : videoUrl ? (
                        <iframe
                            src={videoUrl}
                            className="w-full h-full object-cover"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            title={title}
                        />
                    ) : (
                        <div onClick={() => setShowControls((prev) => !prev)} className="w-full h-full bg-black cursor-pointer" />
                    )}

                    {/* Interaction overlay */}
                    <div className="absolute inset-0 z-30 pointer-events-none" />

                    {/* Embed/fallback controls */}
                    {(useEmbed || !(m3u8Url || exclusive)) && (
                        <EmbedControlsOverlay
                            showControls={showControls}
                            activeFullscreen={activeFullscreen}
                            hasPrevEpisode={currentEpisodeIndex > 0}
                            hasNextEpisode={currentEpisodeIndex !== -1 && currentEpisodeIndex < activeEpisodes.length - 1}
                            currentEpisodeIndex={currentEpisodeIndex}
                            currentServerId={currentServerId}
                            movieId={movieId}
                            onPrevEpisode={() => {
                                const prevEp = activeEpisodes[currentEpisodeIndex - 1];
                                handleEpisodeClick(currentServerId, prevEp.id);
                            }}
                            onNextEpisode={() => {
                                const nextEp = activeEpisodes[currentEpisodeIndex + 1];
                                handleEpisodeClick(currentServerId, nextEp.id);
                            }}
                            onToggleFullscreen={toggleFullscreen}
                            showEpisodeButton={seasons?.length > 0}
                            onOpenDrawer={() => setIsDrawerOpen(true)}
                        />
                    )}

                    {/* Fullscreen Episode Drawer */}
                    <FullscreenEpisodeDrawer
                        isOpen={activeFullscreen && isDrawerOpen}
                        onClose={() => setIsDrawerOpen(false)}
                        seasons={seasons}
                        currentServerId={currentServerId}
                        currentEpisodeId={currentEpisodeId}
                        onEpisodeClick={handleEpisodeClick}
                    />
                </div>
            </div>
        </div>
    );
}