'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

export function usePlaybackSync(
    artInstance: any,
    isOwnerOrModerator: boolean,
    sendPlaybackControl: (control: any) => void,
    clockOffset: number,
    timelineState: any,
) {
    const sendPlaybackControlRef = useRef(sendPlaybackControl);
    useEffect(() => { sendPlaybackControlRef.current = sendPlaybackControl; }, [sendPlaybackControl]);
    const clockOffsetRef = useRef(clockOffset);
    useEffect(() => { clockOffsetRef.current = clockOffset; }, [clockOffset]);

    const seekTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Periodic heartbeat — only owner/moderator
    useEffect(() => {
        if (!isOwnerOrModerator || !artInstance) return;

        const interval = setInterval(() => {
            if (!artInstance.video.paused && timelineState) {
                sendPlaybackControlRef.current({
                    action: 'SYNC',
                    state: 'playing',
                    videoTime: artInstance.currentTime,
                    serverTime: Date.now() + clockOffsetRef.current,
                    playbackRate: 1.0,
                });
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [isOwnerOrModerator, artInstance, timelineState]);

    // Reactive event listeners (play/pause/seek/waiting)
    useEffect(() => {
        if (!artInstance || !isOwnerOrModerator) return;

        const onPlay = () => {
            sendPlaybackControlRef.current({
                action: 'PLAY',
                state: 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onPause = () => {
            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onWaiting = () => {
            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
            toast.loading('Mạng chậm, đang tạm dừng phòng để chờ tải phim...', { id: 'host-buffering', duration: 3000 });
        };

        const onPlaying = () => {
            toast.dismiss('host-buffering');
            sendPlaybackControlRef.current({
                action: 'PLAY',
                state: 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onSeek = () => {
            if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);
            seekTimeoutRef.current = setTimeout(() => {
                sendPlaybackControlRef.current({
                    action: 'SEEK',
                    state: artInstance.video.paused ? 'paused' : 'playing',
                    videoTime: artInstance.currentTime,
                    serverTime: Date.now() + clockOffsetRef.current,
                    playbackRate: 1.0,
                });
                seekTimeoutRef.current = null;
            }, 300);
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
}