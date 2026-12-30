'use client';

import React, { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks';
import { useClockSync } from '../hooks/use-clock-sync';
import { useTimelineSync } from '../hooks/use-timeline-sync';
import { useSocketRoom } from '../hooks/use-socket-room';
import { useAgora } from '../hooks/use-agora';
import { useSoundEffects } from '../hooks/use-sound-effects';
import type { Participant, Message, PlaybackControl } from '../hooks/types';
import type { TimelineState } from '../hooks/use-timeline-sync';

interface WatchTogetherContextType {
    socket: ReturnType<typeof useSocketRoom>['socket'];
    agoraClient: ReturnType<typeof useAgora>['agoraClient'];
    participants: Participant[];
    messages: Message[];
    isConnected: boolean;
    joinRoom: (roomId: string, password?: string) => Promise<{ room?: { currentEpisode?: number; serverIndex?: number } }>;
    leaveRoom: (isIntentionalClose?: boolean, redirectTo?: string) => void;
    sendPlaybackControl: (control: PlaybackControl) => void;
    sendMessage: (content: string, type?: string) => void;
    toggleAudio: (enabled: boolean) => Promise<void>;
    toggleVideo: (enabled: boolean) => Promise<void>;
    typingUsers: Participant[];
    sendTyping: (isTyping: boolean) => void;
    networkQualities: Record<string, number>;
    localTracks: { videoTrack: any | null; audioTrack: any | null };
    isVideoEnabled: boolean;
    isAudioEnabled: boolean;
    remoteUsers: any[];
    room: any | null;
    timelineState: TimelineState | null;
    clockOffset: number;
    getDrift: () => number;
    isSyncing: boolean;
    isReconnecting: boolean;
    videoElement: HTMLVideoElement | null;
    setVideoElement: (el: HTMLVideoElement | null) => void;
}

const WatchTogetherContext = createContext<WatchTogetherContextType | null>(null);

export const WatchTogetherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const router = useRouter();
    const { playSound } = useSoundEffects();
    const [videoElement, setVideoElement] = React.useState<HTMLVideoElement | null>(null);
    const [typingUsers, setTypingUsers] = React.useState<Participant[]>([]);

    const {
        socket,
        isConnected,
        isReconnecting,
        joinRoom: socketJoinRoom,
        leaveRoom: socketLeaveRoom,
        sendPlaybackControl,
        sendMessage,
        sendTyping,
        roomIdRef,
        room,
        setRoom,
        messages,
        setMessages,
        participants,
        setParticipants,
        timelineState,
        setTimelineState,
    } = useSocketRoom({
        user,
        onParticipantJoined: useCallback((participant: Participant) => {
            const isNew = !participantsRef.current.some(p => p.userId === participant.userId);
            if (isNew) {
                playSound('join');
                setMessages(msgs => [...msgs, {
                    id: `sys-${Date.now()}-${Math.random()}`,
                    userId: 'system',
                    content: `${participant.user.name} đã tham gia phòng.`,
                    type: 'SYSTEM',
                    createdAt: new Date(),
                }]);
            }
            setParticipants(prev => {
                const filtered = prev.filter(p => p.userId !== participant.userId);
                return [...filtered, participant];
            });
        }, [playSound]),
        onParticipantLeft: useCallback((userId: string) => {
            const leavingUser = participantsRef.current.find(p => p.userId === userId);
            if (leavingUser) {
                playSound('leave');
                setMessages(msgs => [...msgs, {
                    id: `sys-${Date.now()}-${Math.random()}`,
                    userId: 'system',
                    content: `${leavingUser.user.name} đã rời phòng.`,
                    type: 'SYSTEM',
                    createdAt: new Date(),
                }]);
            }
            setParticipants(prev => prev.filter(p => p.userId !== userId));
        }, [playSound]),
        onChatMessage: useCallback((message: Message) => {
            setMessages(prev => [...prev, message]);
            if (user?.id && message.userId !== user.id && message.type !== 'SYSTEM') {
                playSound('message');
            }
        }, [user?.id, playSound]),
        onRoomClosed: useCallback(() => {
            toast.error('Phòng đã bị đóng bởi chủ phòng', {
                description: 'Bạn sẽ được chuyển về trang chủ Watch Together.',
                duration: 5000,
            });
            agoraLeaveChannel();
            socketLeaveRoom();
            router.push('/watch-together');
            setTimeout(() => {
                if (window.location.pathname.startsWith('/watch-together/')) {
                    window.location.href = '/watch-together';
                }
            }, 1500);
        }, [router]),
        onUserTyping: useCallback(({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
            setTypingUsers(prev => {
                const found = participantsRef.current.find(p => p.userId === userId);
                if (!found) return prev;
                if (isTyping) {
                    return prev.some(p => p.userId === userId) ? prev : [...prev, found];
                }
                return prev.filter(p => p.userId !== userId);
            });
        }, []),
    });

    const {
        agoraClient,
        localTracks,
        isVideoEnabled,
        isAudioEnabled,
        remoteUsers,
        networkQualities,
        joinUsers,
        leaveChannel: agoraLeaveChannel,
        toggleAudio,
        toggleVideo,
    } = useAgora();

    const { clockOffset, getCorrectedTime } = useClockSync(socket);

    const participantsRef = useRef(participants);
    useEffect(() => { participantsRef.current = participants; }, [participants]);

    const currentParticipant = participants.find(p => p.userId === user?.id);
    const isOwnerOrModerator = currentParticipant?.role === 'OWNER' || currentParticipant?.role === 'MODERATOR';

    const { getDrift, isSyncing } = useTimelineSync(
        videoElement,
        timelineState,
        getCorrectedTime,
        isOwnerOrModerator,
        clockOffset,
    );

    const joinRoom = useCallback(async (roomId: string, password?: string) => {
        const data = await socketJoinRoom(roomId, password);
        if (data?.agoraToken && data?.agoraUid && agoraClient) {
            await joinUsers(data.room.agoraChannelName, data.agoraToken, data.agoraUid);
        }
        return data;
    }, [socketJoinRoom, joinUsers, agoraClient]);

    const leaveRoom = useCallback((isIntentionalClose: boolean = false, redirectTo: string = '/watch-together') => {
        socketLeaveRoom(isIntentionalClose);
        agoraLeaveChannel();
        setVideoElement(null);
        router.push(redirectTo);
        setTimeout(() => {
            if (window.location.pathname.startsWith('/watch-together/') && window.location.pathname !== redirectTo) {
                window.location.href = redirectTo;
            }
        }, 1500);
    }, [socketLeaveRoom, agoraLeaveChannel, router]);

    return (
        <WatchTogetherContext.Provider value={{
            socket,
            agoraClient,
            participants,
            messages,
            isConnected,
            isReconnecting,
            joinRoom,
            leaveRoom,
            sendPlaybackControl,
            sendMessage,
            toggleAudio,
            toggleVideo,
            typingUsers,
            sendTyping,
            networkQualities,
            localTracks,
            isVideoEnabled,
            isAudioEnabled,
            remoteUsers,
            room,
            timelineState,
            clockOffset,
            getDrift,
            isSyncing,
            videoElement,
            setVideoElement,
        }}>
            {children}
        </WatchTogetherContext.Provider>
    );
};

export const useWatchTogether = () => {
    const context = useContext(WatchTogetherContext);
    if (!context) {
        throw new Error('useWatchTogether must be used within a WatchTogetherProvider');
    }
    return context;
};