'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useWatchTogether } from '@/features/watch-together/context/watch-together-context';
import { WatchPartyControls } from '@/features/watch-together/components/watch-party-controls';
import { VideoGrid } from '@/features/watch-together/components/video-grid';
import { MediaControls } from '@/features/watch-together/components/media-controls';
import { SyncVideoPlayer } from '@/features/watch-together/components/sync-video-player';
import { PasswordModal } from '@/features/watch-together/components/password-modal';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/features/watch-together/components/ui/dialog';
import { Button } from '@/features/watch-together/components/ui/button';
import { Copy, ArrowLeft, Lock, SkipBack, SkipForward, ChevronDown, ChevronRight, Users as UsersIcon, LogOut, X, Info } from 'lucide-react';
import { CommentIcon } from '@/shared/components/icons/phephim-icons';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { NavigationLink } from '@/shared/components/ui';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

import { useAuth } from '@/features/auth';
import { EpisodeListPanel } from '@/features/watch-together/components/episode-list-panel';
import { useAudioDucking } from '@/features/watch-together/hooks/use-audio-ducking';

interface WatchTogetherClientProps {
    roomId: string;
    publicCode?: string;
    initialRoom?: any;
    movie?: any;
}

export const WatchTogetherClient = ({ roomId, publicCode, initialRoom, movie }: WatchTogetherClientProps) => {
    const {
        joinRoom,
        isConnected,
        room: contextRoom,
        agoraClient,
        socket,
        sendPlaybackControl,
        leaveRoom,
        timelineState,
        clockOffset,
        getDrift,
        isSyncing,
        isReconnecting,
        videoElement,
        setVideoElement,
        messages,
        typingUsers
    } = useWatchTogether();
    const { user, isLoading: authLoading } = useAuth();
    const isMobile = useMediaQuery('(max-width: 767px)');
    const [hasJoined, setHasJoined] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [isJoiningRoom, setIsJoiningRoom] = useState(false);
    const [showChat, setShowChat] = useState(true);
    const [showGrid, setShowGrid] = useState(true);
    const [showExitDialog, setShowExitDialog] = useState(false);
    const [hasUnreadMessages, setHasUnreadMessages] = useState(false);
    const [lastMessagePreview, setLastMessagePreview] = useState<string | null>(null);
    const [showPreview, setShowPreview] = useState(false);
    const [isExiting, setIsExiting] = useState(false);
    const [showReconnecting, setShowReconnecting] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    // Episode State
    const [currentEpisode, setCurrentEpisode] = useState(initialRoom?.currentEpisode || 1);
    const [serverIdx, setServerIdx] = useState(initialRoom?.serverIndex || 0);

    // Reconnecting Indicator Logic with 3s delay
    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (isReconnecting) {
            timer = setTimeout(() => {
                setShowReconnecting(true);
            }, 3000); // 3 second delay
        } else {
            setShowReconnecting(false);
        }
        return () => clearTimeout(timer);
    }, [isReconnecting]);

    // Calculate role permissions properly
    const activeRoom = contextRoom || initialRoom;
    const currentParticipant = activeRoom?.participants?.find((p: any) => p.userId === user?.id);
    const isOwner = (activeRoom?.ownerId === user?.id) || (currentParticipant?.role === 'OWNER') || (initialRoom?.ownerId === user?.id);
    const isOwnerOrModerator = isOwner || currentParticipant?.role === 'MODERATOR';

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
            console.log('[Client] Episode changed event received:', data);
            setCurrentEpisode(data.currentEpisode);
            if (data.serverIndex !== undefined) {
                setServerIdx(data.serverIndex);
                console.log('[Client] Server index updated to:', data.serverIndex);
            }
            toast.info(`Đang chuyển sang Tập ${data.currentEpisode}...`);
        };
        socket.on('episodeChanged', handleEpisodeChanged);
        return () => { socket.off('episodeChanged', handleEpisodeChanged); };
    }, [socket]);

    const handleSelectMedia = (epNum: number, srvIdx: number) => {
        console.log('[Client] handleSelectMedia called:', { 
            epNum, 
            srvIdx, 
            isOwnerOrModerator,
            socket: !!socket,
            userId: user?.id,
            roomId 
        });
        
        if (socket && isOwnerOrModerator) {
            console.log('[Client] Emitting changeEpisode event...');
            socket.emit('changeEpisode', {
                roomId,
                userId: user?.id,
                currentEpisode: epNum,
                serverIndex: srvIdx
            });
        } else {
            if (!socket) console.error('[Client] Socket not available');
            if (!isOwnerOrModerator) console.error('[Client] User is not owner/moderator');
        }
    };

    // Check if room is private and needs password
    const isPrivateRoom = initialRoom?.visibility === 'PRIVATE';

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

    // Audio Ducking - Automatically lower movie volume when people speak
    useAudioDucking({
        agoraClient: agoraClient as any,
        videoElement,
        isEnabled: isConnected && hasJoined, // Only enable if actually in room
        duckingVolume: 0.15, // Duck to 15% volume
        restoreDelay: 1000, 
        threshold: 15 // Sensitivity threshold
    });

    // Store Artplayer instance (not just video element)
    const [artInstance, setArtInstance] = useState<any>(null);

    // Use refs for values that change frequently but shouldn't re-trigger effects
    const sendPlaybackControlRef = useRef(sendPlaybackControl);
    useEffect(() => { sendPlaybackControlRef.current = sendPlaybackControl; }, [sendPlaybackControl]);
    const clockOffsetRef = useRef(clockOffset);
    useEffect(() => { clockOffsetRef.current = clockOffset; }, [clockOffset]);

    // Unread Message Logic
    const lastMessageCount = useRef(messages.length);
    useEffect(() => {
        if (!showChat && messages.length > lastMessageCount.current) {
            setHasUnreadMessages(true);
            const lastMsg = messages[messages.length - 1];
            if (lastMsg && lastMsg.content && lastMsg.type !== 'SYSTEM') {
                setLastMessagePreview(lastMsg.content);
                setShowPreview(true);
                const timer = setTimeout(() => setShowPreview(false), 5000);
                return () => clearTimeout(timer);
            }
        }
        lastMessageCount.current = messages.length;
    }, [messages.length, showChat]);

    useEffect(() => {
        if (showChat) {
            setHasUnreadMessages(false);
            setShowPreview(false);
        }
    }, [showChat]);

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

    // Use a ref to store the seek timeout for debouncing
    const seekTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Reactive event listener setup — runs when isOwnerOrModerator or artInstance changes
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

        const onWaiting = () => {
            console.log('Player waiting event (Host buffering)');
            // Send PAUSE to all viewers to wait for Host
            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0
            });
            toast.loading('Mạng chậm, đang tạm dừng phòng để chờ tải phim...', { id: 'host-buffering', duration: 3000 });
        };

        const onPlaying = () => {
            console.log('Player playing event (Host resumed)');
            toast.dismiss('host-buffering');
            sendPlaybackControlRef.current({
                action: 'PLAY',
                state: 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0
            });
        };

        const onSeek = () => {
            // DEBOUNCE SEEK: Wait for user to stop dragging (300ms)
            if (seekTimeoutRef.current) {
                clearTimeout(seekTimeoutRef.current);
            }

            seekTimeoutRef.current = setTimeout(() => {
                console.log('Player seek event (Debounced)');
                sendPlaybackControlRef.current({
                    action: 'SEEK',
                    state: artInstance.video.paused ? 'paused' : 'playing',
                    videoTime: artInstance.currentTime,
                    serverTime: Date.now() + clockOffsetRef.current,
                    playbackRate: 1.0
                });
                seekTimeoutRef.current = null;
            }, 3000 / 10); // 300ms
        };

        artInstance.on('video:play', onPlay);
        artInstance.on('video:pause', onPause);
        artInstance.on('video:waiting', onWaiting);
        artInstance.on('video:playing', onPlaying);
        artInstance.on('seek', onSeek);

        return () => {
            artInstance.off('video:play', onPlay);
            artInstance.off('video:pause', onPause);
            artInstance.off('video:waiting', onWaiting);
            artInstance.off('video:playing', onPlaying);
            artInstance.off('seek', onSeek);
            if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);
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

    const handleBack = () => {
        setShowExitDialog(true);
    };

    const handleCopyLink = () => {
        const code = publicCode || roomId;
        navigator.clipboard.writeText(code);
        toast.success(`Đã sao chép mã phòng: ${code}`);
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
            <div className="fixed top-0 bottom-0 left-0 right-0 z-[1000] flex flex-col md:flex-row overflow-hidden bg-[#0a0a0a]">
                {/* Main Content Area */}
                <div 
                    id="wt-video-column"
                    className={`${isMobile ? 'w-full shrink-0' : 'flex-1'} flex flex-col min-w-0 min-h-0 overflow-hidden relative bg-[#050505]`}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                >
                    {/* Header / Top Bar (Absolute to overlay on video ONLY on desktop) */}
                    <div className={`${isMobile ? 'relative bg-[#141414]' : 'absolute top-0 left-0 right-0 items-center pointer-events-none'} z-50 px-4 pt-4 pb-8 flex justify-between transition-opacity duration-300 ${
                        !isMobile && !isHovered ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
                    }`}>
                        {/* Dark gradient band */}
                        {!isMobile && (
                            <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pointer-events-none" />
                        )}

                        <div className="group pointer-events-auto relative z-10 flex items-center gap-3 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">
                                <button 
                                    onClick={handleBack}
                                    className="text-white/70 hover:text-white transition-all duration-300 flex-shrink-0 p-1 hover:bg-white/10 rounded-lg active:scale-90"
                                    title="Thoát"
                                >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div className="h-4 w-[1px] bg-white/15 flex-shrink-0 mx-0.5"></div>
                            <div className="flex flex-col min-w-0 pr-1">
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
                        <div className="pointer-events-auto relative z-10 flex items-center gap-2 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">

                            {(movie?.sources?.length > 1 || sourceEpisodes.length > 1) && (
                                <>
                                    <EpisodeListPanel
                                        sources={movie?.sources || []}
                                        currentEpisode={currentEpisode}
                                        currentServerIndex={serverIdx}
                                        isOwnerOrModerator={!!isOwnerOrModerator}
                                        onSelectEpisodeAndServer={handleSelectMedia}
                                    />
                                    <div className="h-4 w-[1px] bg-white/15 flex-shrink-0 mx-0.5"></div>
                                </>
                            )}
                            {/* Unified Room Exit - No dedicated button for non-owners */}
                            
                            {/* Debug Info - Only in development */}
                            {process.env.NODE_ENV === 'development' && (
                                <>
                                    <div className="h-4 w-[1px] bg-white/15 flex-shrink-0 mx-0.5"></div>
                                    <div className="text-[10px] text-white/40 px-2 py-1 font-mono flex items-center">
                                        D: {getDrift().toFixed(3)}s | O: {clockOffset}ms
                                        {isSyncing && <span className="text-yellow-400 ml-2">⚡</span>}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Video Player Area - Full Bleed */}
                    <div className={`${isMobile ? 'w-full aspect-video' : 'flex-1'} min-h-0 relative`}>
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

                            {/* Background Ambient Effect */}
                            <div className="absolute inset-0 z-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-pink-500/5 opacity-50 pointer-events-none" />
                        </div>
                    </div>

                    {/* Bottom Section: Toggle + Video Grid (Desktop Only) */}
                    {!isMobile && (
                        <div className="relative shrink-0 z-30 pb-2">
                            <div className={`absolute -top-10 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
                                !isHovered ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0 pointer-events-auto'
                            }`}>
                                <button
                                    onClick={() => setShowGrid(!showGrid)}
                                    className={`
                                        flex items-center gap-1.5 bg-[#141414]/90 hover:bg-[#1a1a1a] backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-2xl transition-all duration-300 active:scale-95
                                        ${showGrid ? 'text-white' : 'text-white/60 hover:text-white'}
                                    `}
                                    title={showGrid ? "Ẩn danh sách Camera" : "Hiện danh sách Camera"}
                                >
                                    <motion.div
                                        animate={{ rotate: showGrid ? 0 : 180 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                    >
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    </motion.div>
                                    <UsersIcon className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            {/* Video Grid */}
                            <AnimatePresence>
                                {showGrid && (
                                    <motion.div 
                                        initial={{ height: 0, opacity: 0, y: 20 }}
                                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                                        exit={{ height: 0, opacity: 0, y: 20 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                        className="relative p-4 bg-transparent overflow-hidden"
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

                {/* Sidebar Chat */}
                <AnimatePresence mode="wait">
                    {showChat && (
                        <motion.div
                            initial={{ width: 0, opacity: 0, x: 50 }}
                            animate={{ width: !isMobile ? '384px' : '100%', opacity: 1, x: 0 }}
                            exit={{ width: 0, opacity: 0, x: 50 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className={`relative w-full md:w-80 lg:w-96 shrink-0 ${isMobile ? 'flex-1 min-h-0' : 'h-full'} border-t md:border-t-0 md:border-l border-white/10 z-[9999] bg-[#0a0a0a] overflow-hidden`}
                        >
                            {/* Pull-in Chat Handle on the left edge */}
                            <motion.button 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
                                exit={{ opacity: 0, x: -10 }}
                                whileHover={{ scale: 1.05, x: 2 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowChat(false)}
                                className="absolute top-1/2 left-0 -translate-y-1/2 z-50 p-1 py-4 bg-[#141414]/90 hover:bg-[#1a1a1a] text-white/50 hover:text-white rounded-r-xl border-t border-b border-r border-white/10 shadow-2xl backdrop-blur-xl group flex items-center justify-center transition-all duration-300"
                                title="Đóng chat"
                            >
                                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-[2px]" />
                            </motion.button>
                            <WatchPartyControls />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Floating Chat Handle */}
                <AnimatePresence>
                    {!showChat && (
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 z-[99999] flex flex-col items-end gap-2 pr-0">
                            {/* Message Preview Bubble */}
                            <AnimatePresence>
                                {showPreview && lastMessagePreview && (
                                    <motion.div
                                        initial={{ opacity: 0, x: 20, scale: 0.8 }}
                                        animate={{ opacity: 1, x: -12, scale: 1 }}
                                        exit={{ opacity: 0, x: 20, scale: 0.8 }}
                                        className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/15 px-4 py-2.5 rounded-2xl rounded-tr-none shadow-2xl max-w-[200px] pointer-events-none"
                                    >
                                        <p className="text-white/90 text-[13px] font-medium leading-snug line-clamp-2">
                                            {lastMessagePreview}
                                        </p>
                                        <div className="absolute -right-[6px] top-0 w-3 h-3 bg-[#1a1a1a] border-t border-r border-white/15 rotate-[15deg] z-[-1]" />
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Main Handle */}
                            <motion.button
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                whileHover={{ scale: 1.05, x: -2 }}
                                onClick={() => setShowChat(true)}
                                className="relative p-3.5 bg-[#141414]/90 hover:bg-[#1a1a1a] text-white rounded-l-2xl border-l border-t border-b border-white/10 shadow-2xl backdrop-blur-xl group flex items-center justify-center transition-all duration-300"
                                title="Mở chat"
                            >
                                <div className="relative">
                                    <CommentIcon size={36} strokeWidth={1} className="group-hover:text-white text-white/70 transition-colors" />
                                    
                                    {/* Unread dot */}
                                    {hasUnreadMessages && (
                                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-[#ff3b30] rounded-full border-2 border-black shadow-[0_0_10px_rgba(255,59,48,0.6)] animate-pulse" />
                                    )}

                                    {/* Typing Indicator */}
                                    <AnimatePresence>
                                        {typingUsers.length > 0 && (
                                            <motion.div
                                                initial={{ scale: 0, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                exit={{ scale: 0, opacity: 0 }}
                                                className="absolute -bottom-1 -left-1 flex gap-[2px] bg-white/10 backdrop-blur-md px-1.5 py-1 rounded-full border border-white/10"
                                            >
                                                <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:-0.3s]" />
                                                <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                                                <span className="w-1 h-1 bg-white rounded-full animate-bounce" />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </motion.button>
                        </div>
                    )}
                </AnimatePresence>

                {/* Owner Exit Dialog */}
                <Dialog open={showExitDialog} onOpenChange={setShowExitDialog}>
                    <DialogContent className="max-w-sm p-8" hideCloseButton>
                        <DialogHeader className="text-left mb-10">
                            <DialogTitle className="text-2xl">
                                {isOwner ? 'Thoát phòng' : 'Rời khỏi phòng'}
                            </DialogTitle>
                            <DialogDescription>
                                {isOwner 
                                  ? 'Bạn là chủ phòng. Bạn muốn chỉ mình mình rời đi hay kết thúc buổi xem chung cho tất cả mọi người?'
                                  : 'Bạn có chắc chắn muốn rời khỏi phòng xem chung này và quay lại trang chi tiết phim?'}
                            </DialogDescription>
                        </DialogHeader>
                        
                        <div className="flex flex-col gap-3">
                            {isOwner ? (
                                <>
                                    <Button
                                        variant="default"
                                        loading={isExiting}
                                        onClick={async () => {
                                            setIsExiting(true);
                                            leaveRoom(true, '/watch-together');
                                        }}
                                        className="w-full h-12 bg-white text-black font-bold rounded-none hover:bg-zinc-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        Kết thúc cho tất cả
                                    </Button>
                                    
                                    <Button
                                        variant="outline"
                                        loading={isExiting}
                                        onClick={async () => {
                                            setIsExiting(true);
                                            const watchId = movie ? (getWatchUrlId(movie) || movie.slug || movie.id) : null;
                                            leaveRoom(false, watchId ? `/movies/${watchId}` : '/watch-together');
                                        }}
                                        className="w-full h-12 bg-white/5 hover:bg-white/10 text-white font-bold rounded-none border border-white/10 transition-all active:scale-[0.98]"
                                    >
                                        Chỉ rời phòng
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    variant="default"
                                    loading={isExiting}
                                    onClick={async () => {
                                        setIsExiting(true);
                                        const watchId = movie ? (getWatchUrlId(movie) || movie.slug || movie.id) : null;
                                        leaveRoom(false, watchId ? `/movies/${watchId}` : '/watch-together');
                                    }}
                                    className="w-full h-12 bg-white text-black font-bold rounded-none hover:bg-zinc-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Rời phòng ngay
                                </Button>
                            )}
                            
                            {!isExiting && (
                                <button
                                    onClick={() => setShowExitDialog(false)}
                                    className="w-full py-3 text-white/40 hover:text-white text-xs font-medium transition-colors mt-1"
                                >
                                    Hủy
                                </button>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Reconnecting Overlay */}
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
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
                                <div className="flex flex-col items-center">
                                    <p className="text-white font-medium text-sm">Đang kết nối lại...</p>
                                    <p className="text-white/40 text-[11px]">Vui lòng chờ trong giây lát</p>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </>
    );
};
