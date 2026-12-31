import { useState, useEffect, useRef, useCallback, Dispatch, SetStateAction } from 'react';
import { Socket, io } from 'socket.io-client';
import { apiClient } from '@/shared/lib/api';
import type { Participant, Message, TimelineState } from './types';

interface UseSocketRoomOptions {
  user: { id: string } | null;
  onParticipantJoined?: (participant: Participant) => void;
  onParticipantLeft?: (userId: string) => void;
  onChatMessage?: (message: Message) => void;
  onRoomClosed?: () => void;
  onUserTyping?: (data: { userId: string; isTyping: boolean }) => void;
}

interface UseSocketRoomReturn {
  socket: Socket | null;
  isConnected: boolean;
  isReconnecting: boolean;
  joinRoom: (roomId: string, password?: string) => Promise<any>;
  leaveRoom: (isIntentionalClose?: boolean) => void;
  sendPlaybackControl: (control: any) => void;
  sendMessage: (content: string, type?: string) => void;
  sendTyping: (isTyping: boolean) => void;
  roomIdRef: React.MutableRefObject<string | null>;
  room: any;
  setRoom: Dispatch<SetStateAction<any>>;
  messages: Message[];
  setMessages: Dispatch<SetStateAction<Message[]>>;
  participants: Participant[];
  setParticipants: Dispatch<SetStateAction<Participant[]>>;
  timelineState: TimelineState | null;
  setTimelineState: Dispatch<SetStateAction<TimelineState | null>>;
}

export function useSocketRoom(options: UseSocketRoomOptions): UseSocketRoomReturn {
  const { user, onParticipantJoined, onParticipantLeft, onChatMessage, onRoomClosed, onUserTyping } = options;

  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [room, setRoom] = useState<any | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [timelineState, setTimelineState] = useState<TimelineState | null>(null);

  const roomIdRef = useRef<string | null>(null);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL}/watch-together`, {
      autoConnect: false,
      // The server identifies the user from this JWT (read on every (re)connect so a refreshed token is used).
      auth: (cb) => cb({ token: apiClient.getAccessToken() }),
    });

    setSocket(newSocket);

    return () => {
      const tracks = (window as any).__localTracks__;
      if (tracks?.videoTrack) try { tracks.videoTrack.close(); } catch {}
      if (tracks?.audioTrack) try { tracks.audioTrack.close(); } catch {}
      try { newSocket.disconnect(); } catch {}
    };
  }, []);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // Kept in the room, so whoever reads it sees what the room plays now and not what it played when we joined.
    const showPlaying = (playing: { currentEpisode?: number; serverIndex?: number }) => {
      setRoom((known: any) => known && {
        ...known,
        currentEpisode: playing.currentEpisode ?? known.currentEpisode,
        serverIndex: playing.serverIndex ?? known.serverIndex,
      });
    };

    const onConnect = () => {
      setIsConnected(true);
      setIsReconnecting(false);

      if (roomIdRef.current && userRef.current) {
        socket.emit('rejoinRoom', {
          roomId: roomIdRef.current,
          userId: userRef.current.id,
        }, (response: any) => {
          if (response?.status === 'expired') {
            leaveRoomFn();
          } else if (response) {
            showPlaying(response);
          }
        });
      }
    };

    const onDisconnect = (reason: string) => {
      setIsConnected(false);
      if (roomIdRef.current && reason !== 'io client disconnect') {
        setIsReconnecting(true);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('episodeChanged', showPlaying);

    if (onParticipantJoined) socket.on('participant-joined', onParticipantJoined);
    if (onParticipantLeft) socket.on('participant-left', onParticipantLeft);
    if (onChatMessage) socket.on('chat-message', onChatMessage);
    if (onRoomClosed) socket.on('room-closed', onRoomClosed);
    if (onUserTyping) socket.on('user-typing', onUserTyping);

    socket.on('timeline-sync', (syncState: TimelineState) => {
      setTimelineState(syncState);
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('episodeChanged', showPlaying);
      if (onParticipantJoined) socket.off('participant-joined', onParticipantJoined);
      if (onParticipantLeft) socket.off('participant-left', onParticipantLeft);
      if (onChatMessage) socket.off('chat-message', onChatMessage);
      if (onRoomClosed) socket.off('room-closed', onRoomClosed);
      if (onUserTyping) socket.off('user-typing', onUserTyping);
      socket.off('timeline-sync');
    };
  }, [socket, onParticipantJoined, onParticipantLeft, onChatMessage, onRoomClosed, onUserTyping]);

  const joinRoom = useCallback(async (roomId: string, password?: string): Promise<any> => {
    if (!socket || !user) throw new Error('Missing dependencies');

    return new Promise((resolve, reject) => {
      socket.connect();

      const onError = (error: any) => {
        socket.off('joinedRoom', onJoinedRoom);
        socket.off('error', onError);
        reject(new Error(error.message || 'Failed to join room'));
      };

      const onJoinedRoom = (data: any) => {
        if (data.participant.roomId !== roomId) return;
        socket.off('error', onError);
        roomIdRef.current = roomId;
        setParticipants(data.room.participants || []);
        setRoom(data.room);
        setTimelineState(data.syncState || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        resolve(data);
      };

      socket.once('joinedRoom', onJoinedRoom);
      socket.once('error', onError);

      socket.emit('joinRoom', { roomId, password, userId: user.id }, (response: any) => {
        if (response?.error) {
          socket.off('joinedRoom', onJoinedRoom);
          socket.off('error', onError);
          reject(new Error(response.error));
        }
      });
    });
  }, [socket, user]);

  const leaveRoomFn = useCallback((isIntentionalClose: boolean = false) => {
    if (socket && roomIdRef.current && user) {
      socket.emit('leaveRoom', { roomId: roomIdRef.current, userId: user.id, isIntentionalClose });
      socket.disconnect();
    }
    roomIdRef.current = null;
    setParticipants([]);
    setMessages([]);
    setTimelineState(null);
    setRoom(null);
    setIsReconnecting(false);
  }, [socket, user]);

  const sendPlaybackControl = useCallback((control: any) => {
    if (socket && roomIdRef.current && user) {
      socket.emit('playbackControl', { roomId: roomIdRef.current, userId: user.id, control });
    }
  }, [socket, user]);

  const sendMessage = useCallback((content: string, type: string = 'TEXT') => {
    if (socket && roomIdRef.current && user) {
      socket.emit('chatMessage', {
        roomId: roomIdRef.current,
        userId: user.id,
        message: { content, type },
      });
    }
  }, [socket, user]);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (socket && roomIdRef.current && user) {
      socket.emit('typing', { roomId: roomIdRef.current, userId: user.id, isTyping });
    }
  }, [socket, user]);

  return {
    socket,
    isConnected,
    isReconnecting,
    joinRoom,
    leaveRoom: leaveRoomFn,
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
  };
}