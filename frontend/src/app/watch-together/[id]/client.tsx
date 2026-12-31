'use client';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronDown, ChevronRight, Lock, Users as UsersIcon, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useWatchTogether } from '@/features/watch-together/context/watch-together-context';
import { WatchPartyControls } from '@/features/watch-together/components/watch-party-controls';
import { VideoGrid } from '@/features/watch-together/components/video-grid';
import { MediaControls } from '@/features/watch-together/components/media-controls';
import { SyncVideoPlayer } from '@/features/watch-together/components/sync-video-player';
import { PasswordModal } from '@/features/watch-together/components/password-modal';
import { EpisodeListPanel } from '@/features/watch-together/components/episode-list-panel';
import { computeExpectedTime } from '@/features/watch-together/hooks/use-timeline-sync';
import { buildRoomServers, findRoomServer } from '@/features/watch-together/lib/room-servers';
import type { SubtitleOption } from '@/features/watch/lib/subtitle-choice';
import { exclusiveService } from '@/features/watch/api/exclusive.service';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api/client';
import { useAudioDucking } from '@/features/watch-together/hooks/use-audio-ducking';
import { usePlaybackSync } from './hooks/use-playback-sync';
import { useUnreadMessages } from './hooks/use-unread-messages';
import { ExitRoomDialog } from './components/exit-room-dialog';
import { FloatingChatHandle } from './components/floating-chat-handle';

interface WatchTogetherClientProps {
    roomId: string;
    publicCode?: string;
    initialRoom?: any;
    movie?: any;
}

export const WatchTogetherClient = ({ roomId, publicCode, initialRoom, movie: initialMovie }: WatchTogetherClientProps) => {
    const {
        joinRoom, isConnected, room: contextRoom, agoraClient, socket,
        sendPlaybackControl, leaveRoom, timelineState, clockOffset,
        getDrift, isSyncing, isReconnecting, videoElement, setVideoElement,
        messages, typingUsers,
    } = useWatchTogether();
    const { user, isLoading: authLoading } = useAuth();
    const isMobile = useMediaQuery('(max-width: 767px)');
    const router = useRouter();

    const [hasJoined, setHasJoined] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [isJoiningRoom, setIsJoiningRoom] = useState(false);
    const [showChat, setShowChat] = useState(true);
    const [showGrid, setShowGrid] = useState(true);
    const [showExitDialog, setShowExitDialog] = useState(false);
    const [showReconnecting, setShowReconnecting] = useState(false);
    const [showOverlay, setShowOverlay] = useState(false);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const resetHoverTimeout = useCallback(() => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        setShowOverlay(true);
        hoverTimeoutRef.current = setTimeout(() => {
            setShowOverlay(false);
        }, 3000);
    }, []);

    const handleMouseMove = useCallback(() => {
        if (!isMobile) {
            resetHoverTimeout();
        }
    }, [isMobile, resetHoverTimeout]);

    const handleMouseEnter = useCallback(() => {
        if (!isMobile) {
            resetHoverTimeout();
        }
    }, [isMobile, resetHoverTimeout]);

    const handleMouseLeave = useCallback(() => {
        if (!isMobile) {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
            setShowOverlay(false);
        }
    }, [isMobile]);

    useEffect(() => {
        return () => {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
        };
    }, []);

    const currentEpisode: number = contextRoom?.currentEpisode ?? initialRoom?.currentEpisode ?? 1;
    const serverIdx: number = contextRoom?.serverIndex ?? initialRoom?.serverIndex ?? 0;
    const [artInstance, setArtInstance] = useState<any>(null);

    // A locked room does not say what is playing until we are in, so the movie and the episode come with joining.
    const lateMovieId = initialRoom?.movieId ? undefined : contextRoom?.movieId;
    const { data: lateMovie } = useQuery({
        queryKey: ['movie', lateMovieId],
        queryFn: () => apiClient.get<any>(`/movies/${lateMovieId}`),
        enabled: !!lateMovieId,
    });
    const movie = initialMovie ?? (lateMovie?.success ? lateMovie.data : null);

    const activeRoom = contextRoom || initialRoom;
    const currentParticipant = activeRoom?.participants?.find((p: any) => p.userId === user?.id);
    const isOwner = (activeRoom?.ownerId === user?.id) || (currentParticipant?.role === 'OWNER') || (initialRoom?.ownerId === user?.id);
    const isOwnerOrModerator = isOwner || currentParticipant?.role === 'MODERATOR';
    const isPrivateRoom = initialRoom?.visibility === 'PRIVATE';

    const slug: string | undefined = movie?.slug;
    const isExclusive = !!movie?.isExclusive;
    const { data: hostedEpisodes, isLoading: isLoadingHosted, refetch: reloadHosted } = useQuery({
        queryKey: ['exclusive-episodes', slug, user?.id],
        queryFn: () => exclusiveService.getEpisodes(slug!),
        enabled: isExclusive && !!slug && !!user,
    });
    const servers = useMemo(
        () => buildRoomServers(movie?.sources, isExclusive ? hostedEpisodes ?? { status: 'unavailable' } : null, currentEpisode),
        [movie?.sources, isExclusive, hostedEpisodes, currentEpisode],
    );
    const server = isLoadingHosted ? undefined : findRoomServer(servers, serverIdx);
    const lacksServer = !!movie && !isLoadingHosted && !server && servers.length > 0;
    const sourceEpisodes = server?.episodes ?? [];
    const targetEp = sourceEpisodes.find((ep) => ep.episodeNumber === currentEpisode) || sourceEpisodes[0];
    const exclusiveSourceId = targetEp?.exclusiveSourceId;
    const exclusive = useMemo(
        () => (slug && exclusiveSourceId ? { slug, sourceId: exclusiveSourceId } : undefined),
        [slug, exclusiveSourceId],
    );
    // Those of the film's own cut. Third-party servers put ads in the video, which would move every line.
    const subtitleEpisode = movie?.mediaType === 'movie' ? undefined : targetEp?.episodeNumber;
    const { data: subtitles } = useQuery({
        queryKey: ['subtitles', movie?.id, subtitleEpisode],
        queryFn: async () => {
            const answer = await apiClient.get<SubtitleOption[]>(`/subtitles/${movie.id}${subtitleEpisode ? `?episodeNumber=${subtitleEpisode}` : ''}`);
            // This route answers with the bare list, not inside `data` as the others do.
            const list: unknown = Array.isArray(answer) ? answer : answer.data;
            return Array.isArray(list) ? (list as SubtitleOption[]) : [];
        },
        enabled: !!movie?.id && !!exclusive,
    });
    const videoUrl = exclusive || lacksServer || isLoadingHosted ? '' : targetEp?.streamUrl || movie?.streamUrl || '';

    // The timeline of a new episode comes right after the news of the change; until then the known one is for the old episode.
    const isTimelineOldRef = useRef(false);
    useEffect(() => { isTimelineOldRef.current = false; }, [timelineState]);
    const episodeRef = useRef(currentEpisode);
    useEffect(() => { episodeRef.current = currentEpisode; }, [currentEpisode]);
    const getStartAt = () =>
        timelineState && !isTimelineOldRef.current ? Math.max(0, computeExpectedTime(timelineState, Date.now() + clockOffset)) : 0;

    const { hasUnread, lastPreview, showPreview } = useUnreadMessages(messages, showChat);

    usePlaybackSync(artInstance, isOwnerOrModerator, sendPlaybackControl, clockOffset, timelineState);
    useAudioDucking({
        agoraClient: agoraClient as any,
        videoElement,
        isEnabled: isConnected && hasJoined,
        duckingVolume: 0.15,
        restoreDelay: 1000,
        threshold: 15,
    });

    // Reconnecting indicator with 3s delay
    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (isReconnecting) {
            timer = setTimeout(() => setShowReconnecting(true), 3000);
        } else {
            setShowReconnecting(false);
        }
        return () => clearTimeout(timer);
    }, [isReconnecting]);

    // WebSocket episode listener
    useEffect(() => {
        if (!socket) return;
        const onEpisodeChanged = (data: { currentEpisode: number; serverIndex?: number }) => {
            if (data.currentEpisode !== episodeRef.current) isTimelineOldRef.current = true;
            const isSameEpisode = data.currentEpisode === episodeRef.current;
            toast.info(isSameEpisode ? 'Chủ phòng đổi nguồn phát...' : `Đang chuyển sang Tập ${data.currentEpisode}...`);
        };
        socket.on('episodeChanged', onEpisodeChanged);
        return () => { socket.off('episodeChanged', onEpisodeChanged); };
    }, [socket]);

    const handleSelectMedia = (epNum: number, srvIdx: number) => {
        if (socket && isOwnerOrModerator) {
            socket.emit('changeEpisode', { roomId, userId: user?.id, currentEpisode: epNum, serverIndex: srvIdx });
        }
    };

    // Auto join room
    useEffect(() => {
        if (!authLoading && user && agoraClient && socket && !hasJoined) {
            if (isPrivateRoom && !isOwner) {
                setShowPasswordModal(true);
            } else {
                joinRoom(roomId).then(() => setHasJoined(true));
            }
        }
    }, [joinRoom, roomId, hasJoined, authLoading, user, agoraClient, socket, isPrivateRoom, isOwner]);

    const handlePasswordSubmit = async (password: string) => {
        try {
            setIsJoiningRoom(true);
            await joinRoom(roomId, password);
            setHasJoined(true);
            setShowPasswordModal(false);
            setPasswordError(false);
        } catch {
            setPasswordError(true);
            toast.error('Mật khẩu không đúng. Vui lòng thử lại.');
        } finally {
            setIsJoiningRoom(false);
        }
    };

    const handlePasswordCancel = () => {
        setShowPasswordModal(false);
        router.push('/watch-together');
    };

    const handlePlayerReady = useCallback((art: any) => {
        setArtInstance(art);
        const assignVideoElement = () => {
            if (art.video) setVideoElement(art.video);
        };
        if (art.video?.readyState >= 1) {
            assignVideoElement();
        } else {
            art.video?.addEventListener('loadedmetadata', assignVideoElement, { once: true });
        }
    }, [setVideoElement]);

    const handleEndForAll = () => leaveRoom(true, '/watch-together');

    const handleLeaveOnly = () => {
        const watchId = movie ? (movie.slug) : null;
        leaveRoom(false, watchId ? `/movies/${watchId}` : '/watch-together');
    };

    if (authLoading || (!isConnected && !initialRoom)) {
        return (
            <div className="flex h-screen items-center justify-center bg-black text-white">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent" />
                    <p>{authLoading ? 'Đang xác thực...' : 'Đang tham gia phòng...'}</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <PasswordModal
                isOpen={showPasswordModal}
                isLoading={isJoiningRoom}
                onSubmit={handlePasswordSubmit}
                onCancel={handlePasswordCancel}
                roomTitle={initialRoom?.title}
            />
            <div className="fixed top-0 bottom-0 left-0 right-0 z-[1000] flex flex-col md:flex-row overflow-hidden bg-[#0a0a0a]">
                <div
                    id="wt-video-column"
                    className={`${isMobile ? 'w-full shrink-0' : 'flex-1'} flex flex-col min-w-0 min-h-0 overflow-hidden relative bg-[#050505]`}
                    onMouseEnter={handleMouseEnter}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                >
                    {/* Header / Top Bar */}
                    <div className={`${isMobile ? 'relative bg-[#141414]' : 'absolute top-0 left-0 right-0 pointer-events-none'} z-50 px-4 pt-4 pb-8 flex justify-between transition-opacity duration-300 ${
                        !isMobile && !showOverlay ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
                    }`}>
                        {!isMobile && <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pointer-events-none" />}
                        <div className="group pointer-events-auto relative z-10 flex items-center gap-3">
                            <button onClick={() => setShowExitDialog(true)} className="text-white/70 hover:text-white p-1 hover:bg-white/10 rounded-lg active:scale-90">
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div className="h-4 w-[1px] bg-white/15" />
                            <div className="flex flex-col min-w-0">
                                <h1 className="text-white font-semibold text-sm leading-tight truncate max-w-[90px] group-hover:max-w-[600px] transition-[max-width] duration-500">
                                    Phòng · {activeRoom?.name || activeRoom?.title || roomId}
                                </h1>
                                <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] overflow-hidden transition-[grid-template-rows] duration-500">
                                    <p className="min-h-0 overflow-hidden whitespace-nowrap text-white/45 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        {movie?.title || activeRoom?.title || 'Xem chung'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="pointer-events-auto relative z-10 flex items-center gap-2">
                            {(servers.length > 1 || sourceEpisodes.length > 1) && (
                                <>
                                    <EpisodeListPanel
                                        sources={servers}
                                        currentEpisode={currentEpisode}
                                        currentServerIndex={server?.index ?? serverIdx}
                                        isOwnerOrModerator={!!isOwnerOrModerator}
                                        onSelectEpisodeAndServer={handleSelectMedia}
                                    />
                                    <div className="h-4 w-[1px] bg-white/15" />
                                </>
                            )}
                            {process.env.NODE_ENV === 'development' && (
                                <div className="text-[10px] text-white/40 px-2 py-1 font-mono flex items-center">
                                    D: {getDrift().toFixed(3)}s | O: {clockOffset}ms
                                    {isSyncing && <span className="text-yellow-400 ml-2">⚡</span>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Video Player */}
                    <div className={`${isMobile ? 'w-full aspect-video' : 'flex-1'} min-h-0 relative`}>
                        <div className="w-full h-full overflow-hidden bg-black relative border-t border-white/5 md:border-t-0 md:border-r">
                            <div className="w-full h-full flex items-center justify-center bg-[#000000]">
                                <div className="w-full h-full relative z-0">
                                    {movie && (videoUrl || exclusive) && hasJoined ? (
                                        <SyncVideoPlayer
                                            key={exclusive?.sourceId ?? videoUrl}
                                            videoUrl={videoUrl}
                                            exclusive={exclusive}
                                            getStartAt={getStartAt}
                                            subtitles={exclusive ? subtitles ?? [] : undefined}
                                            subtitleEpisode={subtitleEpisode}
                                            title={movie.title}
                                            posterUrl={movie.backdropUrl || movie.posterUrl}
                                            onReady={handlePlayerReady}
                                            isOwnerOrModerator={isOwnerOrModerator}
                                            currentEpisode={currentEpisode}
                                            totalEpisodes={sourceEpisodes.length}
                                            onPrevEpisode={() => handleSelectMedia(currentEpisode - 1, serverIdx)}
                                            onNextEpisode={() => handleSelectMedia(currentEpisode + 1, serverIdx)}
                                        />
                                    ) : !hasJoined && showPasswordModal ? (
                                        <div className="flex flex-col items-center justify-center h-full gap-4 text-white/50 p-8 text-center">
                                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-2">
                                                <Lock className="w-8 h-8 opacity-50" />
                                            </div>
                                            <p className="text-xl font-medium">Phòng này là riêng tư</p>
                                            <p className="text-sm opacity-60">Vui lòng nhập mật khẩu để tham gia và xem phim.</p>
                                        </div>
                                    ) : lacksServer ? (
                                        <div role="alert" className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center text-white/80">
                                            <p className="max-w-md text-sm">Phòng đang phát nguồn PhePhim nhưng chưa mở được nguồn này trên tài khoản của bạn.</p>
                                            <button onClick={() => reloadHosted()} className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black active:scale-95">
                                                Thử lại
                                            </button>
                                        </div>
                                    ) : movie && !videoUrl && !exclusive && !isLoadingHosted ? (
                                        <NoStreamPlaceholder />
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-white/30 font-medium">
                                            Select a movie to start watching
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Video Grid (Desktop) */}
                    {!isMobile && (
                        <div className="relative shrink-0 z-30 pb-2">
                            <div className={`absolute -top-10 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
                                !showOverlay ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0 pointer-events-auto'
                            }`}>
                                <button
                                    onClick={() => setShowGrid(!showGrid)}
                                    className={`flex items-center gap-1.5 bg-[#141414]/90 hover:bg-[#1a1a1a] backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-2xl transition-all ${
                                        showGrid ? 'text-white' : 'text-white/60 hover:text-white'
                                    }`}
                                >
                                    <motion.div animate={{ rotate: showGrid ? 0 : 180 }}>
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    </motion.div>
                                    <UsersIcon className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <AnimatePresence>
                                {showGrid && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0, y: 20 }}
                                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                                        exit={{ height: 0, opacity: 0, y: 20 }}
                                        className="relative p-4 bg-transparent"
                                    >
                                        <VideoGrid />
                                        <div className="absolute top-4 right-4 z-30">
                                            <MediaControls />
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* Chat Sidebar */}
                <AnimatePresence mode="wait">
                    {showChat && (
                        <motion.div
                            initial={{ width: 0, opacity: 0, x: 50 }}
                            animate={{ width: !isMobile ? '384px' : '100%', opacity: 1, x: 0 }}
                            exit={{ width: 0, opacity: 0, x: 50 }}
                            className={`relative w-full md:w-80 lg:w-96 shrink-0 ${isMobile ? 'flex-1 min-h-0' : 'h-full'} border-t md:border-t-0 z-[9999] bg-[#0d0d0f] md:rounded-l-2xl md:border-l md:border-white/10 overflow-hidden`}
                        >
                            <motion.button
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                whileHover={{ scale: 1.05, x: 2 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowChat(false)}
                                className="absolute top-1/2 left-0 -translate-y-1/2 z-50 p-1 py-4 bg-[#141414]/90 hover:bg-[#1a1a1a] text-white/50 hover:text-white rounded-r-xl border-t border-b border-r border-white/10 shadow-2xl backdrop-blur-xl group"
                                title="Đóng chat"
                            >
                                <ChevronRight className="w-4 h-4 group-hover:translate-x-[2px] transition-transform" />
                            </motion.button>
                            <WatchPartyControls />
                        </motion.div>
                    )}
                </AnimatePresence>

                {!showChat && (
                    <FloatingChatHandle
                        showPreview={showPreview}
                        lastPreview={lastPreview}
                        hasUnread={hasUnread}
                        typingCount={typingUsers.length}
                        onOpen={() => setShowChat(true)}
                    />
                )}
            </div>

            <ExitRoomDialog
                open={showExitDialog}
                onOpenChange={setShowExitDialog}
                isOwner={isOwner}
                movie={movie}
                onEndForAll={handleEndForAll}
                onLeaveOnly={handleLeaveOnly}
            />

            <AnimatePresence>
                {showReconnecting && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 backdrop-blur-[2px] pointer-events-none"
                    >
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            className="bg-[#1a1a1a]/90 border border-white/10 px-6 py-4 rounded-2xl shadow-2xl flex flex-col items-center gap-3"
                        >
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            <div className="flex flex-col items-center">
                                <p className="text-white font-medium text-sm">Đang kết nối lại...</p>
                                <p className="text-white/40 text-[11px]">Vui lòng chờ trong giây lát</p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

function NoStreamPlaceholder() {
    return (
        <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
            <img
                src="https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExYW9qeDRlaWg5ZWphOTJyYW1jcDduZnoyODExaTJiMWo2Y2FleWczbiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/t5qY8FyyM85a0/giphy.gif"
                alt="No stream available"
                className="w-48 h-48 object-contain rounded-2xl opacity-80"
            />
            <div className="text-center space-y-2">
                <p className="text-white/80 text-lg font-semibold">Missing Stream Source</p>
                <p className="text-white/40 text-sm max-w-md">
                    This movie doesn&apos;t have a compatible M3U8 stream for synchronization.
                </p>
            </div>
        </div>
    );
}