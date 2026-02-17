'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { IAgoraRTCClient, ICameraVideoTrack, IMicrophoneAudioTrack } from 'agora-rtc-sdk-ng';
import { useAuth } from '@/features/auth';
import { useClockSync } from '../hooks/use-clock-sync';
import { useTimelineSync, type TimelineState } from '../hooks/use-timeline-sync';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export interface Participant {
    id: string;
    userId: string;
    roomId: string;
    role: string;
    user: {
        name: string;
        avatar: string;
    };
}

export interface Message {
    id: string;
    userId: string;
    content: string;
    type: string;
    createdAt: Date;
    user?: {
        name: string;
        avatar: string;
    };
}

export interface PlaybackControl {
    action: 'PLAY' | 'PAUSE' | 'SEEK' | 'SYNC';
    state: 'playing' | 'paused';
    videoTime: number;
    serverTime: number;
    playbackRate: number;
}

interface WatchTogetherContextType {
    socket: Socket | null;
    agoraClient: IAgoraRTCClient | null;
    participants: Participant[];
    messages: Message[];
    isConnected: boolean;
    joinRoom: (roomId: string, password?: string) => Promise<void>;
    leaveRoom: () => void;
    sendPlaybackControl: (control: PlaybackControl) => void;
    sendMessage: (content: string) => void;
    toggleAudio: (enabled: boolean) => Promise<void>;
    toggleVideo: (enabled: boolean) => Promise<void>;
    localTracks: {
        videoTrack: ICameraVideoTrack | null;
        audioTrack: IMicrophoneAudioTrack | null;
    };
    remoteUsers: any[]; // Agora users
    room: any | null;
    timelineState: TimelineState | null;
    clockOffset: number;
    getDrift: () => number;
    isSyncing: boolean;
    videoElement: HTMLVideoElement | null;
    setVideoElement: (el: HTMLVideoElement | null) => void;
}

const WatchTogetherContext = createContext<WatchTogetherContextType | null>(null);

export const WatchTogetherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const router = useRouter();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [agoraClient, setAgoraClient] = useState<IAgoraRTCClient | null>(null);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [timelineState, setTimelineState] = useState<TimelineState | null>(null);
    const [localTracks, setLocalTracks] = useState<{
        videoTrack: ICameraVideoTrack | null,
        audioTrack: IMicrophoneAudioTrack | null
    }>({ videoTrack: null, audioTrack: null });
    const [room, setRoom] = useState<any | null>(null);
    const [remoteUsers, setRemoteUsers] = useState<any[]>([]);

    const roomIdRef = useRef<string | null>(null);
    const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);

    // Use clock sync hook
    const { clockOffset, isSync, getCorrectedTime } = useClockSync(socket);

    // Determine if current user is owner/moderator (for sync behavior)
    const currentParticipant = participants.find(p => p.userId === user?.id);
    const isOwnerOrModerator = currentParticipant?.role === 'OWNER' || currentParticipant?.role === 'MODERATOR';

    // Use timeline sync hook — drift is a ref to avoid re-renders
    // Pass isOwnerOrModerator so the hook skips play/pause sync for owners
    const { getDrift, isSyncing } = useTimelineSync(
        videoElement,
        timelineState,
        getCorrectedTime,
        isOwnerOrModerator
    );

    // Initialize Socket and Agora Client
    useEffect(() => {
        // Socket initialization
        console.log('Initializing socket connection to:', process.env.NEXT_PUBLIC_API_URL);
        const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL}/watch-together`, {
            autoConnect: false,
        });

        setSocket(newSocket);

        // Agora initialization (dynamic import)
        let client: IAgoraRTCClient;
        import('agora-rtc-sdk-ng').then((AgoraRTCModule) => {
            const AgoraRTC = AgoraRTCModule.default;
            client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
            setAgoraClient(client);

            // Setup listeners here if needed, or rely on useEffect[agoraClient]
        });

        return () => {
            newSocket.disconnect();
            if (localTracks.videoTrack) localTracks.videoTrack.close();
            if (localTracks.audioTrack) localTracks.audioTrack.close();
            if (client) client.leave();
        };
    }, []);

    useEffect(() => {
        if (!socket) return;

        const onConnect = () => {
            setIsConnected(true);
            console.log('Socket connected, socket.id:', socket.id);
        };

        const onDisconnect = () => {
            setIsConnected(false);
            console.log('Socket disconnected');
        };

        const onPlaybackControl = (state: TimelineState) => {
            console.log('[Context] Received timeline sync:', state);
            setTimelineState(state);
        };

        const onParticipantJoined = (participant: Participant) => {
            console.log('[Context] Participant joined:', participant);
            setParticipants(prev => {
                const filtered = prev.filter(p => p.userId !== participant.userId);
                return [...filtered, participant];
            });
        };

        const onParticipantLeft = (userId: string) => {
            console.log('[Context] Participant left:', userId);
            setParticipants(prev => prev.filter(p => p.userId !== userId));
        };

        const onChatMessage = (message: Message) => {
            console.log('[Context] Chat message:', message);
            setMessages(prev => [...prev, message]);
        };

        const onRoomClosed = () => {
            console.log('[Context] Room closed by owner');
            toast.error('Phòng đã bị đóng bởi chủ phòng', {
                description: 'Bạn sẽ được chuyển về trang chủ Watch Together.',
                duration: 5000,
            });
            // Cleanup and redirect
            if (agoraClient) {
                agoraClient.leave();
                if (localTracks.videoTrack) localTracks.videoTrack.close();
                if (localTracks.audioTrack) localTracks.audioTrack.close();
                setLocalTracks({ videoTrack: null, audioTrack: null });
            }
            // Disconnect socket to avoid further events
            socket.disconnect();

            router.push('/watch-together');
        };

        console.log('[Context] Setting up socket listeners');
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('timeline-sync', onPlaybackControl);
        socket.on('participant-joined', onParticipantJoined);
        socket.on('participant-left', onParticipantLeft);
        socket.on('chat-message', onChatMessage);
        socket.on('room-closed', onRoomClosed);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('timeline-sync', onPlaybackControl);
            socket.off('participant-joined', onParticipantJoined);
            socket.off('participant-left', onParticipantLeft);
            socket.off('chat-message', onChatMessage);
            socket.off('room-closed', onRoomClosed);
        };
    }, [socket, agoraClient, localTracks, router]);

    // Agora Event Listeners
    useEffect(() => {
        if (!agoraClient) return;

        const handleUserPublished = async (user: any, mediaType: 'audio' | 'video') => {
            await agoraClient.subscribe(user, mediaType);
            if (mediaType === 'video') {
                setRemoteUsers(prev => [...prev.filter(u => u.uid !== user.uid), user]);
            }
            if (mediaType === 'audio') {
                user.audioTrack?.play();
            }
        };

        const handleUserUnpublished = (user: any) => {
            setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
        };

        agoraClient.on('user-published', handleUserPublished);
        agoraClient.on('user-unpublished', handleUserUnpublished);

        return () => {
            agoraClient.off('user-published', handleUserPublished);
            agoraClient.off('user-unpublished', handleUserUnpublished);
        };
    }, [agoraClient]);


    const joinRoom = useCallback(async (roomId: string, password?: string) => {
        console.log('Attempting to join room...', { hasSocket: !!socket, hasAgora: !!agoraClient, hasUser: !!user });
        if (!socket || !agoraClient || !user) {
            console.warn('Cannot join room: missing dependencies', { socket: !!socket, agora: !!agoraClient, user: !!user });
            throw new Error('Missing dependencies');
        }

        const userId = user.id;

        return new Promise<void>((resolve, reject) => {
            socket.connect();

            // Set up error handler
            const onError = (error: any) => {
                console.error('Join room error:', error);
                socket.off('joinedRoom', onJoinedRoom);
                socket.off('error', onError);
                reject(new Error(error.message || 'Failed to join room'));
            };

            const onJoinedRoom = async (data: any) => {
                if (data.participant.roomId !== roomId) return;

                // Remove error listener
                socket.off('error', onError);

                roomIdRef.current = roomId;

                // Update participants list from the fresh room data
                // Backend now guarantees this list includes the current user and all others
                setParticipants(data.room.participants || []);
                setRoom(data.room);

                // Set initial timeline state from syncState
                if (data.syncState) {
                    setTimelineState(data.syncState);
                }

                console.log('Joined room:', data);

                // Agora Join
                if (data.agoraToken && data.agoraUid && agoraClient) {
                    try {
                        console.log('Joining Agora channel...');
                        await agoraClient.join(
                            process.env.NEXT_PUBLIC_AGORA_APP_ID || '',
                            data.room.agoraChannelName,
                            data.agoraToken,
                            data.agoraUid
                        );
                        console.log('Successfully joined Agora channel');

                        // Create and publish local tracks
                        console.log('Creating local tracks...');
                        const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;

                        try {
                            // Request permissions explicitly
                            console.log('Requesting camera and microphone permissions...');
                            const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks(
                                {
                                    // Audio config
                                    encoderConfig: "music_standard",
                                },
                                {
                                    // Video config
                                    encoderConfig: {
                                        width: 640,
                                        height: 480,
                                        frameRate: 15,
                                        bitrateMin: 400,
                                        bitrateMax: 1000,
                                    },
                                }
                            );
                            console.log('Local tracks created successfully:', {
                                audioTrack: audioTrack.getTrackLabel(),
                                videoTrack: videoTrack.getTrackLabel(),
                                audioEnabled: audioTrack.enabled,
                                videoEnabled: videoTrack.enabled
                            });

                            setLocalTracks({ audioTrack, videoTrack });

                            console.log('Publishing local tracks...');
                            await agoraClient.publish([audioTrack, videoTrack]);
                            console.log('Local tracks published successfully');
                        } catch (trackError: any) {
                            console.error('Error creating tracks:', trackError);

                            // Handle specific errors
                            if (trackError.code === 'PERMISSION_DENIED' || trackError.message?.includes('Permission denied')) {
                                alert('Vui lòng cho phép truy cập camera và microphone trong trình duyệt của bạn!');
                            } else if (trackError.code === 'DEVICE_NOT_FOUND') {
                                alert('Không tìm thấy camera hoặc microphone. Vui lòng kiểm tra thiết bị của bạn.');
                            } else {
                                alert('Không thể khởi tạo camera/microphone: ' + trackError.message);
                            }
                        }
                    } catch (error) {
                        console.error('Error setting up Agora:', error);
                    }
                }

                resolve();
            };

            socket.once('joinedRoom', onJoinedRoom);
            socket.once('error', onError);

            socket.emit('joinRoom', { roomId, password, userId }, async (response: any) => {
                console.log('Socket emit joinRoom acknowledged:', response);
                // If response contains error, reject
                if (response?.error) {
                    socket.off('joinedRoom', onJoinedRoom);
                    socket.off('error', onError);
                    reject(new Error(response.error));
                }
            });
        });
    }, [socket, agoraClient, user]);

    const leaveRoom = useCallback(() => {
        if (socket && roomIdRef.current && user) {
            socket.emit('leaveRoom', { roomId: roomIdRef.current, userId: user.id });
            socket.disconnect();
        }
        if (agoraClient) {
            agoraClient.leave();
            if (localTracks.videoTrack) {
                localTracks.videoTrack.close();
            }
            if (localTracks.audioTrack) {
                localTracks.audioTrack.close();
            }
            setLocalTracks({ videoTrack: null, audioTrack: null });
            setRemoteUsers([]);
        }
        setParticipants([]);
        setMessages([]);
        roomIdRef.current = null;
    }, [socket, agoraClient, localTracks]);

    const sendPlaybackControl = (control: PlaybackControl) => {
        if (socket && roomIdRef.current && user) {
            console.log('[sendPlaybackControl] Sending:', control);
            socket.emit('playbackControl', { roomId: roomIdRef.current, userId: user.id, control });
        } else {
            console.warn('[sendPlaybackControl] Cannot send - missing:', {
                hasSocket: !!socket,
                hasRoomId: !!roomIdRef.current,
                hasUser: !!user
            });
        }
    };

    const sendMessage = (content: string) => {
        if (socket && roomIdRef.current && user) {
            socket.emit('chatMessage', { roomId: roomIdRef.current, userId: user.id, message: { content } });
        }
    };

    const toggleAudio = async (enabled: boolean) => {
        try {
            if (localTracks.audioTrack) {
                await localTracks.audioTrack.setEnabled(enabled);
                console.log('Audio toggled:', enabled);
            } else {
                console.warn('No audio track available to toggle');
            }
        } catch (error) {
            console.error('Error toggling audio:', error);
        }
    };

    const toggleVideo = async (enabled: boolean) => {
        try {
            if (localTracks.videoTrack) {
                await localTracks.videoTrack.setEnabled(enabled);
                console.log('Video toggled:', enabled);
            } else {
                console.warn('No video track available to toggle');
            }
        } catch (error) {
            console.error('Error toggling video:', error);
        }
    };

    return (
        <WatchTogetherContext.Provider value={{
            socket,
            agoraClient,
            participants,
            messages,
            isConnected,
            joinRoom,
            leaveRoom,
            sendPlaybackControl,
            sendMessage,
            toggleAudio,
            toggleVideo,
            localTracks,
            remoteUsers,
            room,
            timelineState,
            clockOffset,
            getDrift,
            isSyncing,
            videoElement,
            setVideoElement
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
