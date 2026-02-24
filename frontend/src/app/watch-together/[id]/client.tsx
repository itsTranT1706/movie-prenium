'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useWatchTogether } from '@/features/watch-together/context/watch-together-context';
import { WatchPartyControls } from '@/features/watch-together/components/watch-party-controls';
import { VideoGrid } from '@/features/watch-together/components/video-grid';
import { MediaControls } from '@/features/watch-together/components/media-controls';
import { SyncVideoPlayer } from '@/features/watch-together/components/sync-video-player';
import { PasswordModal } from '@/features/watch-together/components/password-modal';
import { Button } from '@/features/watch-together/components/ui/button';
import { Copy, ArrowLeft, Lock, SkipBack, SkipForward } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { NavigationLink } from '@/shared/components/ui';

import { useAuth } from '@/features/auth';
import { EpisodeListPanel } from '@/features/watch-together/components/episode-list-panel';

interface WatchTogetherClientProps {
    roomId: string;
    initialRoom?: any;
    movie?: any;
}

export const WatchTogetherClient = ({ roomId, initialRoom, movie }: WatchTogetherClientProps) => {
    const {
        joinRoom,
        isConnected,
        room: contextRoom,
        agoraClient,
        socket,
        sendPlaybackControl,
        timelineState,
        clockOffset,
        getDrift,
        isSyncing,
        setVideoElement
    } = useWatchTogether();
    const { user, isLoading: authLoading } = useAuth();
    const [hasJoined, setHasJoined] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [isJoiningRoom, setIsJoiningRoom] = useState(false);

    // Episode State
    const [currentEpisode, setCurrentEpisode] = useState(initialRoom?.currentEpisode || 1);
    const [serverIdx, setServerIdx] = useState(initialRoom?.serverIndex || 0);

    // Calculate isOwnerOrModerator properly
    const activeRoom = contextRoom || initialRoom;
    const currentParticipant = activeRoom?.participants?.find((p: any) => p.userId === user?.id);
    const isOwnerOrModerator = currentParticipant?.role === 'OWNER' || currentParticipant?.role === 'MODERATOR';

    const router = useRouter();

    // Debug logging
    useEffect(() => {
        console.log('Role check:', {
            userId: user?.id,
            currentParticipant,
            role: currentParticipant?.role,
        });
    }, [user?.id, currentParticipant, isOwnerOrModerator]);

    // WebSocket Episode Changed Listener
    useEffect(() => {
        if (!socket) return;
        const handleEpisodeChanged = (data: { currentEpisode: number; serverIndex?: number }) => {
            setCurrentEpisode(data.currentEpisode);
            if (data.serverIndex !== undefined) setServerIdx(data.serverIndex);
            toast.info(`Đang chuyển sang Tập ${data.currentEpisode}...`);
        };
        socket.on('episodeChanged', handleEpisodeChanged);
        return () => { socket.off('episodeChanged', handleEpisodeChanged); };
    }, [socket]);

    const handleSelectMedia = (epNum: number, srvIdx: number) => {
        if (socket && isOwnerOrModerator) {
            socket.emit('changeEpisode', {
                roomId,
                userId: user?.id,
                currentEpisode: epNum,
                serverIndex: srvIdx
            });
        }
    };

    // Check if room is private and needs password
    const isPrivateRoom = initialRoom?.visibility === 'PRIVATE';
    const isOwner = initialRoom?.ownerId === user?.id;

    useEffect(() => {
        if (!authLoading && user && agoraClient && socket && !hasJoined) {
            // If private room and not owner, show password modal
            if (isPrivateRoom && !isOwner) {
                setShowPasswordModal(true);
            } else {
                // Public room or owner, join directly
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
        } catch (error: any) {
            console.error('Failed to join room:', error);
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

    // Timeline sync is now handled by useTimelineSync hook in the context
    // No need for manual sync logic here

    // Store Artplayer instance (not just video element)
    const [artInstance, setArtInstance] = useState<any>(null);

    // Use refs for values that change frequently but shouldn't re-trigger effects
    const sendPlaybackControlRef = useRef(sendPlaybackControl);
    useEffect(() => { sendPlaybackControlRef.current = sendPlaybackControl; }, [sendPlaybackControl]);
    const clockOffsetRef = useRef(clockOffset);
    useEffect(() => { clockOffsetRef.current = clockOffset; }, [clockOffset]);

    // Periodic Sync (Heartbeat) - Only Owner/Moderator
    useEffect(() => {
        if (!isOwnerOrModerator || !artInstance) return;

        const interval = setInterval(() => {
            if (!artInstance.video.paused && timelineState) {
                console.log('Broadcasting SYNC heartbeat');
                sendPlaybackControlRef.current({
                    action: 'SYNC',
                    state: 'playing',
                    videoTime: artInstance.currentTime,
                    serverTime: Date.now() + clockOffsetRef.current,
                    playbackRate: 1.0
                });
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [isOwnerOrModerator, artInstance, timelineState]);

    // Reactive event listener setup — runs when isOwnerOrModerator or artInstance changes
    // This fixes the race condition where handlePlayerReady ran before isOwnerOrModerator was true
    useEffect(() => {
        if (!artInstance || !isOwnerOrModerator) return;

        console.log('Setting up playback control listeners (owner/moderator)');

        const onPlay = () => {
            console.log('Player play event');
            sendPlaybackControlRef.current({
                action: 'PLAY',
                state: 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0
            });
        };

        const onPause = () => {
            console.log('Player pause event');
            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0
            });
        };

        const onSeek = () => {
            console.log('Player seek event');
            sendPlaybackControlRef.current({
                action: 'SEEK',
                state: artInstance.paused ? 'paused' : 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0
            });
        };

        artInstance.on('play', onPlay);
        artInstance.on('pause', onPause);
        artInstance.on('seek', onSeek);

        return () => {
            artInstance.off('play', onPlay);
            artInstance.off('pause', onPause);
            artInstance.off('seek', onSeek);
        };
    }, [artInstance, isOwnerOrModerator]);

    // Handle player ready — just store instance and set video element
    const handlePlayerReady = useCallback((art: any) => {
        console.log('Player ready, storing instance...');
        setArtInstance(art);

        // Wait for video to have metadata before assigning to context
        const assignVideoElement = () => {
            if (art.video) {
                console.log('Setting video element in context, readyState:', art.video.readyState);
                setVideoElement(art.video);
            }
        };

        if (art.video.readyState >= 1) {
            assignVideoElement();
        } else {
            art.video.addEventListener('loadedmetadata', assignVideoElement, { once: true });
        }

        // Disable controls for viewers
        if (!isOwnerOrModerator) {
            console.log('User is viewer, controls will be managed by sync');
        }
    }, [isOwnerOrModerator, setVideoElement]);

    const handleCopyLink = () => {
        navigator.clipboard.writeText(roomId);
        toast.success('Đã sao chép mã phòng!');
    };

    // Determine Video URL — Resolve correct episode stream
    const sourceEpisodes = movie?.sources?.[serverIdx]?.episodes || [];
    const targetEp = sourceEpisodes.find((ep: any) => ep.episodeNumber === currentEpisode)
        || sourceEpisodes[0];
    const streamUrl = targetEp?.streamUrl || movie?.streamUrl || null;
    const hasValidStream = !!streamUrl;
    const videoUrl = streamUrl || '';

    // Debug logging (dev only)
    useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            console.log('Movie data:', movie);
            console.log('Watch Together Video URL:', videoUrl);
        }
    }, [movie, videoUrl]);

    if (authLoading || (!isConnected && !initialRoom)) {
        return (
            <div className="flex h-screen items-center justify-center bg-black text-white">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-500 border-t-transparent"></div>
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
            <div className="fixed top-14 lg:top-16 bottom-0 left-0 right-0 z-40 flex flex-col md:flex-row overflow-hidden bg-[#0a0a0a]">
                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative bg-[#050505]">
                    {/* Header / Top Bar (Absolute to overlay on video) */}
                    <div className="absolute top-0 left-0 right-0 z-50 p-4 flex justify-between items-start pointer-events-none">
                        <div className="group pointer-events-auto flex items-center gap-3 bg-black/70 backdrop-blur-xl px-4 py-2.5 rounded-2xl border border-white/10 shadow-lg transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rounded-xl">
                            <NavigationLink href={`/movies/${movie?.externalId || movie?.id}`} className="text-white/70 hover:text-white transition-colors flex-shrink-0">
                                <ArrowLeft className="w-4 h-4" />
                            </NavigationLink>
                            <div className="h-4 w-[1px] bg-white/15 flex-shrink-0 transition-all duration-500 group-hover:h-7"></div>
                            <div className="flex flex-col min-w-0">
                                {/* Room name — truncated by default, expands on hover */}
                                <h1 className="text-white font-semibold text-sm leading-tight truncate transition-[max-width] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] max-w-[90px] group-hover:max-w-[600px]">
                                    Phòng · {activeRoom?.name || activeRoom?.title || roomId}
                                </h1>
                                {/* Movie title — slides in below on hover */}
                                <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] overflow-hidden transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">
                                    <p className="min-h-0 overflow-hidden whitespace-nowrap text-white/45 text-[11px] leading-tight opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-200">
                                        {movie?.title || activeRoom?.title || 'Xem chung'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="pointer-events-auto flex items-center gap-2">

                            {(movie?.sources?.length > 1 || sourceEpisodes.length > 1) && (
                                <EpisodeListPanel
                                    sources={movie?.sources || []}
                                    currentEpisode={currentEpisode}
                                    currentServerIndex={serverIdx}
                                    isOwnerOrModerator={!!isOwnerOrModerator}
                                    onSelectEpisodeAndServer={handleSelectMedia}
                                />
                            )}
                            <Button variant="outline" size="sm" onClick={handleCopyLink} className="bg-black/60 hover:bg-white/10 border-white/5 text-white backdrop-blur-md rounded-full h-9 flex items-center gap-2">
                                <Copy className="w-3.5 h-3.5 mr-2" />
                                <span className="text-xs font-medium">Copy ID</span>
                            </Button>
                            {/* Debug Info - Only in development */}
                            {process.env.NODE_ENV === 'development' && (
                                <div className="text-[10px] text-white/40 bg-black/40 px-2 py-1 rounded-full backdrop-blur-md font-mono border border-white/5">
                                    D: {getDrift().toFixed(3)}s | O: {clockOffset}ms
                                    {isSyncing && <span className="text-yellow-400 ml-2">⚡</span>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Video Player Area - Full Bleed */}
                    <div className="flex-1 min-h-0 relative">
                        <div className="w-full h-full overflow-hidden bg-black relative group border-t border-white/5 md:border-t-0 md:border-r">



                            <div className="w-full h-full flex items-center justify-center bg-[#000000]">
                                <div className="w-full h-full relative z-0">
                                    {movie && hasValidStream && hasJoined ? (
                                        <SyncVideoPlayer
                                            key={streamUrl}
                                            videoUrl={videoUrl}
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
                                    ) : movie && !hasValidStream ? (
                                        <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
                                            <img
                                                src="https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExYW9qeDRlaWg5ZWphOTJyYW1jcDduZnoyODExaTJiMWo2Y2FleWczbiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/t5qY8FyyM85a0/giphy.gif"
                                                alt="No stream available"
                                                className="w-48 h-48 object-contain rounded-2xl opacity-80"
                                            />
                                            <div className="text-center space-y-2">
                                                <p className="text-white/80 text-lg font-semibold">Missing Stream Source</p>
                                                <p className="text-white/40 text-sm max-w-md">
                                                    This movie doesn't have a compatible M3U8 stream for synchronization.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-white/30 font-medium">
                                            Select a movie to start watching
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Background Ambient Effect - subtle gradient instead of image */}
                            <div className="absolute inset-0 z-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-pink-500/5 opacity-50 pointer-events-none" />
                        </div>
                    </div>

                    {/* Video Grid (Participants) - Floating Carousel */}
                    <div className="shrink-0 h-[140px] z-20 relative p-4 bg-transparent">
                        <VideoGrid />
                        {/* Media Controls Overlay */}
                        <div className="absolute top-4 right-4 z-30">
                            <MediaControls />
                        </div>
                    </div>
                </div>

                {/* Sidebar Controls (Chat & Participants) */}
                <div className="w-full md:w-80 lg:w-96 shrink-0 h-[40vh] md:h-full border-t md:border-t-0 md:border-l border-white/10 z-30 bg-[#0a0a0a] overflow-hidden">
                    <WatchPartyControls />
                </div>
            </div>
        </>
    );
};
