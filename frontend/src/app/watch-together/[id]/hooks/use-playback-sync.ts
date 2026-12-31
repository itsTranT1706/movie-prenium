'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

const STARTUP_BUFFER_GRACE_MS = 4000; // Ignore waiting events within 4s of startup
const STALL_BROADCAST_THROTTLE_MS = 3000; // Minimum gap between PAUSE broadcasts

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
    const lastPauseBroadcastRef = useRef(0);
    const playStartTimeRef = useRef(0);
    const isStalledRef = useRef(false);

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

        // A video being loaded, or loaded again with a new link, says 0. Sent, that would take the whole room back to the start.
        const knowsPosition = () => artInstance.video.readyState >= HTMLMediaElement.HAVE_METADATA;

        const onPlay = () => {
            if (!knowsPosition()) return;
            playStartTimeRef.current = Date.now();
            isStalledRef.current = false;
            sendPlaybackControlRef.current({
                action: 'PLAY',
                state: 'playing',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onPause = () => {
            if (!knowsPosition()) return;
            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onWaiting = () => {
            // During initial startup buffering or brief HLS level switch, do NOT send PAUSE
            const elapsedSincePlay = Date.now() - playStartTimeRef.current;
            if (elapsedSincePlay < STARTUP_BUFFER_GRACE_MS) {
                return;
            }

            if (isStalledRef.current) return;
            isStalledRef.current = true;

            // Throttle repeated PAUSE broadcasts
            const now = Date.now();
            if (now - lastPauseBroadcastRef.current < STALL_BROADCAST_THROTTLE_MS) return;
            lastPauseBroadcastRef.current = now;

            toast.loading('Mạng chậm, đang tạm dừng phòng để chờ tải phim...', { id: 'host-buffering', duration: 3000 });

            sendPlaybackControlRef.current({
                action: 'PAUSE',
                state: 'paused',
                videoTime: artInstance.currentTime,
                serverTime: Date.now() + clockOffsetRef.current,
                playbackRate: 1.0,
            });
        };

        const onPlaying = () => {
            toast.dismiss('host-buffering');
            isStalledRef.current = false;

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