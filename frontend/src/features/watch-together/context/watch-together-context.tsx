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
    agoraUid?: number;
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
    leaveRoom: (isIntentionalClose?: boolean, redirectTo?: string) => void;
    sendPlaybackControl: (control: PlaybackControl) => void;
    sendMessage: (content: string, type?: string) => void;
    toggleAudio: (enabled: boolean) => Promise<void>;
    toggleVideo: (enabled: boolean) => Promise<void>;
    typingUsers: Participant[];
    sendTyping: (isTyping: boolean) => void;
    networkQualities: Record<string, number>;
    localTracks: {
        videoTrack: ICameraVideoTrack | null;
        audioTrack: IMicrophoneAudioTrack | null;
    };
    isVideoEnabled: boolean;
    isAudioEnabled: boolean;
    remoteUsers: any[]; // Agora users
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
    const [socket, setSocket] = useState<Socket | null>(null);
    const [agoraClient, setAgoraClient] = useState<IAgoraRTCClient | null>(null);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const participantsRef = useRef<Participant[]>([]);

    useEffect(() => {
        participantsRef.current = participants;
    }, [participants]);

    const userRef = useRef(user);
    useEffect(() => {
        userRef.current = user;
    }, [user]);

    const leaveRoomRef = useRef<(isIntentionalClose?: boolean, redirectTo?: string) => void>(() => {});


    const [messages, setMessages] = useState<Message[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isReconnecting, setIsReconnecting] = useState(false);
    const [timelineState, setTimelineState] = useState<TimelineState | null>(null);

    const [typingUsers, setTypingUsers] = useState<Participant[]>([]);
    const [networkQualities, setNetworkQualities] = useState<Record<string, number>>({});

    const [localTracks, setLocalTracks] = useState<{
        videoTrack: ICameraVideoTrack | null,
        audioTrack: IMicrophoneAudioTrack | null
    }>({ videoTrack: null, audioTrack: null });

    const localTracksRef = useRef(localTracks);
    useEffect(() => {
        localTracksRef.current = localTracks;
    }, [localTracks]);

    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);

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
        isOwnerOrModerator,
        clockOffset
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
            // Unmount should just disconnect socket to let backend handle cleanup
            // We shouldn't call leave() explicitly here as it breaks hot reloads
            try {
                newSocket.disconnect();
            } catch (e) {
                console.error('Error disconnecting socket in unmount:', e);
            }

            // Clean up tracks but don't force leave channel here 
            // otherwise refresh kicks you out permanently if backend hasn't timed out
            const tracks = localTracksRef.current;
            try {
                if (tracks.videoTrack) tracks.videoTrack.close();
            } catch (e) {
                console.error('Error closing video track in unmount:', e);
            }
            try {
                if (tracks.audioTrack) tracks.audioTrack.close();
            } catch (e) {
                console.error('Error closing audio track in unmount:', e);
            }
        };
    }, []);

    useEffect(() => {
        if (!socket) return;

        const onConnect = () => {
            setIsConnected(true);
            setIsReconnecting(false);
            console.log('Socket connected, socket.id:', socket.id);

            // AUTO-REJOIN: If we were already in a room, rejoin silently
            if (roomIdRef.current && userRef.current) {
                console.log('Socket reconnected, attempting to rejoin room:', roomIdRef.current);
                socket.emit('rejoinRoom', { 
                    roomId: roomIdRef.current, 
                    userId: userRef.current.id 
                }, (response: any) => {
                    if (response?.status === 'success') {
                        console.log('Successfully rejoined room after reconnection');
                    } else if (response?.status === 'expired') {
                        console.warn('Rejoin failed: session expired. Leaving room.');
                        toast.error('Kết nối mạng không ổn định, bạn đã bị ngắt kết nối khỏi phòng.');
                        leaveRoomRef.current(false);
                    }
                });
            }
        };

        const onDisconnect = (reason: string) => {
            setIsConnected(false);
            console.log('Socket disconnected:', reason);
            
            // If it wasn't an intentional close, we are reconnecting
            if (roomIdRef.current && reason !== 'io client disconnect') {
                setIsReconnecting(true);
            }
        };

        const playSound = (type: 'join' | 'leave' | 'message') => {
            try {
                const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                const osc = ctx.createOscillator();
                const gainNode = ctx.createGain();

                osc.connect(gainNode);
                gainNode.connect(ctx.destination);

                osc.type = 'sine';

                if (type === 'join') {
                    // Discord-like join sound (ascending)
                    osc.frequency.setValueAtTime(300, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0, ctx.currentTime);
                    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
                    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.2);
                } else if (type === 'leave') {
                    // Discord-like leave sound (descending)
                    osc.frequency.setValueAtTime(500, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(250, ctx.currentTime + 0.15);
                    gainNode.gain.setValueAtTime(0, ctx.currentTime);
                    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
                    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.25);
                } else if (type === 'message') {
                    // Discord-like message pop (short pop)
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(400, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.05);
                    gainNode.gain.setValueAtTime(0, ctx.currentTime);
                    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.02);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.1);
                }
            } catch (e) {
                console.error('Error playing sound', e);
            }
        };

        const onPlaybackControl = (state: TimelineState) => {
            console.log('[Context] Received timeline sync:', state);
            setTimelineState(state);
        };

        const onParticipantJoined = (participant: Participant) => {
            console.log('[Context] Participant joined:', participant);

            const isNew = !participantsRef.current.some(p => p.userId === participant.userId);
            if (isNew) {
                playSound('join');
                // Add a system message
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
        };

        const onParticipantLeft = (userId: string) => {
            console.log('[Context] Participant left:', userId);

            const leavingUser = participantsRef.current.find(p => p.userId === userId);
            if (leavingUser) {
                playSound('leave');
                // Add a system message
                setMessages(msgs => [...msgs, {
                    id: `sys-${Date.now()}-${Math.random()}`,
                    userId: 'system',
                    content: `${leavingUser.user.name} đã rời phòng.`,
                    type: 'SYSTEM',
                    createdAt: new Date(),
                }]);
            }

            setParticipants(prev => prev.filter(p => p.userId !== userId));
        };

        const onChatMessage = (message: Message) => {
            console.log('[Context] Chat message received:', message);
            setMessages(prev => [...prev, message]);

            // Handle sound notification for incoming messages from others
            if (userRef.current?.id && message.userId !== userRef.current.id && message.type !== 'SYSTEM') {
                playSound('message');
            }
        };

        const onRoomClosed = () => {
            console.log('[Context] Room closed by owner');
            toast.error('Phòng đã bị đóng bởi chủ phòng', {
                description: 'Bạn sẽ được chuyển về trang chủ Watch Together.',
                duration: 5000,
            });
            // Cleanup and redirect
            if (agoraClient) {
                try {
                    agoraClient.leave();
                } catch (e) {
                    console.error('Error leaving Agora client in onRoomClosed:', e);
                }
                const tracks = localTracksRef.current;
                try {
                    if (tracks.videoTrack) tracks.videoTrack.close();
                } catch (e) {
                    console.error('Error closing video track in onRoomClosed:', e);
                }
                try {
                    if (tracks.audioTrack) tracks.audioTrack.close();
                } catch (e) {
                    console.error('Error closing audio track in onRoomClosed:', e);
                }
                setLocalTracks({ videoTrack: null, audioTrack: null });
            }
            // Disconnect socket to avoid further events
            socket.disconnect();

            router.push('/watch-together');

            // Fallback redirect if next/router gets stuck
            setTimeout(() => {
                if (window.location.pathname.startsWith('/watch-together/')) {
                    console.warn('[onRoomClosed] Router redirect stuck, executing fallback reload redirect');
                    window.location.href = '/watch-together';
                }
            }, 1500);
        };

        const onUserTyping = ({ userId, isTyping }: { userId: string, isTyping: boolean }) => {
            setTypingUsers(prev => {
                const user = participantsRef.current.find(p => p.userId === userId);
                if (!user) return prev;

                if (isTyping) {
                    if (!prev.some(p => p.userId === userId)) {
                        return [...prev, user];
                    }
                    return prev;
                } else {
                    return prev.filter(p => p.userId !== userId);
                }
            });
        };

        console.log('[Context] Setting up socket listeners');
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('timeline-sync', onPlaybackControl);
        socket.on('participant-joined', onParticipantJoined);
        socket.on('participant-left', onParticipantLeft);
        socket.on('chat-message', onChatMessage);
        socket.on('room-closed', onRoomClosed);
        socket.on('user-typing', onUserTyping);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('timeline-sync', onPlaybackControl);
            socket.off('participant-joined', onParticipantJoined);
            socket.off('participant-left', onParticipantLeft);
            socket.off('chat-message', onChatMessage);
            socket.off('room-closed', onRoomClosed);
            socket.off('user-typing', onUserTyping);
        };
    }, [socket, agoraClient, router]);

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

        const handleUserLeft = (user: any) => {
            console.log('[Context] Agora user left:', user.uid);
            setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
        };

        agoraClient.on('user-published', handleUserPublished);
        agoraClient.on('user-unpublished', handleUserUnpublished);
        agoraClient.on('user-left', handleUserLeft);

        return () => {
            agoraClient.off('user-published', handleUserPublished);
            agoraClient.off('user-unpublished', handleUserUnpublished);
            agoraClient.off('user-left', handleUserLeft);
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

                // Initialize message history
                if (data.messages && Array.isArray(data.messages)) {
                    setMessages(data.messages);
                } else {
                    setMessages([]);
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

                        // Listen to network quality events
                        agoraClient.on('network-quality', (stats) => {
                            const downlink = stats.downlinkNetworkQuality;
                            const uplink = stats.uplinkNetworkQuality;
                            const localScore = Math.max(downlink, uplink);

                            setNetworkQualities(prev => {
                                if (prev[user.id] === localScore) return prev;
                                return {
                                    ...prev,
                                    [user.id]: localScore
                                };
                            });
                        });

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

    const leaveRoom = useCallback((isIntentionalClose: boolean = false, redirectTo: string = '/watch-together') => {
        if (socket && roomIdRef.current && user) {
            try {
                socket.emit('leaveRoom', { roomId: roomIdRef.current, userId: user.id, isIntentionalClose });
            } catch (e) {
                console.error('Error emitting leaveRoom on socket:', e);
            }
            try {
                socket.disconnect();
            } catch (e) {
                console.error('Error disconnecting socket:', e);
            }
        }
        if (agoraClient) {
            try {
                agoraClient.leave();
            } catch (e) {
                console.error('Error leaving Agora client in leaveRoom:', e);
            }
            const tracks = localTracksRef.current;
            try {
                if (tracks.videoTrack) {
                    tracks.videoTrack.close();
                }
            } catch (e) {
                console.error('Error closing video track in leaveRoom:', e);
            }
            try {
                if (tracks.audioTrack) {
                    tracks.audioTrack.close();
                }
            } catch (e) {
                console.error('Error closing audio track in leaveRoom:', e);
            }
            setLocalTracks({ videoTrack: null, audioTrack: null });
            setRemoteUsers([]);
        }
        setParticipants([]);
        setMessages([]);
        setTimelineState(null);
        setVideoElement(null);
        setRoom(null);
        setIsReconnecting(false);
        roomIdRef.current = null;

        // Perform router redirection to ensure user does not get stuck in the room page
        router.push(redirectTo);

        // Fallback redirect if next/router gets stuck
        setTimeout(() => {
            const currentPath = window.location.pathname;
            if (currentPath.startsWith('/watch-together/') && currentPath !== redirectTo) {
                console.warn('[leaveRoom] Router redirect stuck, executing fallback reload redirect to:', redirectTo);
                window.location.href = redirectTo;
            }
        }, 1500);
    }, [socket, agoraClient, router, user]);

    useEffect(() => {
        leaveRoomRef.current = leaveRoom;
    }, [leaveRoom]);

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

    const sendMessage = (content: string, type: string = 'TEXT') => {
        if (socket && roomIdRef.current && user) {
            socket.emit('chatMessage', { 
                roomId: roomIdRef.current, 
                userId: user.id, 
                message: { content, type } 
            });
        }
    };

    const toggleAudio = async (enabled: boolean) => {
        try {
            if (localTracks.audioTrack) {
                await localTracks.audioTrack.setEnabled(enabled);
                setIsAudioEnabled(enabled);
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
                setIsVideoEnabled(enabled);
                console.log('Video toggled:', enabled);
            } else {
                console.warn('No video track available to toggle');
            }
        } catch (error) {
            console.error('Error toggling video:', error);
        }
    };

    const sendTyping = useCallback((isTyping: boolean) => {
        if (socket && roomIdRef.current && user) {
            socket.emit('typing', { roomId: roomIdRef.current, userId: user.id, isTyping });
        }
    }, [socket, user]);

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
