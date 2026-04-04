'use client';

import React, { useEffect, useRef } from 'react';
import Artplayer from 'artplayer';
import Hls from 'hls.js';

interface SyncVideoPlayerProps {
    videoUrl: string;
    title: string;
    posterUrl?: string;
    onReady?: (player: Artplayer) => void;
    isOwnerOrModerator?: boolean;
    // Episode navigation
    currentEpisode?: number;
    totalEpisodes?: number;
    onPrevEpisode?: () => void;
    onNextEpisode?: () => void;
}

export const SyncVideoPlayer: React.FC<SyncVideoPlayerProps> = ({
    videoUrl,
    title,
    posterUrl,
    onReady,
    isOwnerOrModerator = false,
    currentEpisode,
    totalEpisodes,
    onPrevEpisode,
    onNextEpisode,
}) => {
    const artRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<Artplayer | null>(null);
    const onReadyRef = useRef(onReady);
    const onPrevRef = useRef(onPrevEpisode);
    const onNextRef = useRef(onNextEpisode);

    // Keep onReady ref up-to-date without triggering effect
    useEffect(() => {
        onReadyRef.current = onReady;
        onPrevRef.current = onPrevEpisode;
        onNextRef.current = onNextEpisode;
    }, [onReady, onPrevEpisode, onNextEpisode]);

    useEffect(() => {
        if (!artRef.current) return;

        // Prevent re-initialization if player already exists with same URL
        if (playerRef.current) {
            playerRef.current.destroy(false);
            playerRef.current = null;
        }

        console.log('Initializing Artplayer with URL:', videoUrl);

        // Determine if URL is M3U8
        const isM3U8 = videoUrl.includes('.m3u8') || videoUrl.includes('m3u8');
        
        // Check if on mobile to reduce control bar clutter
        const isMobileDevice = typeof window !== 'undefined' && window.innerWidth <= 768;

        const art = new Artplayer({
            container: artRef.current,
            url: videoUrl,
            poster: posterUrl || '',
            volume: 0.5,
            isLive: false,
            muted: false,
            autoplay: false,
            pip: !isMobileDevice, // Hide PIP on mobile to save space
            autoSize: true,
            autoMini: !isOwnerOrModerator, // Disable mini player for viewers
            screenshot: !isMobileDevice, // Hide screenshot on mobile
            setting: true, // Allow settings
            loop: false,
            flip: isOwnerOrModerator,
            playbackRate: isOwnerOrModerator,
            aspectRatio: isOwnerOrModerator,
            fullscreen: true,
            fullscreenWeb: !isMobileDevice, // Hide Web Fullscreen on mobile
            subtitleOffset: isOwnerOrModerator,
            miniProgressBar: true,
            mutex: true,
            backdrop: true,
            playsInline: true,
            autoPlayback: true,
            hotkey: isOwnerOrModerator, // Disable hotkeys for viewers
            contextmenu: isOwnerOrModerator ? [
                {
                    html: 'About Artplayer',
                    click: function (context: any) {
                        context.info.show = true;
                    },
                },
            ] : [], // Disable context menu
            airplay: true,
            controls: (totalEpisodes && totalEpisodes > 1) ? [
                ...(isOwnerOrModerator && !isMobileDevice ? [{
                    name: 'prev-episode',
                    position: 'right',
                    index: 1,
                    html: `<div title="Tập trước" style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,0.6);border:1px solid rgba(255,255,255,0.08);backdrop-filter:blur(8px);opacity:${currentEpisode && currentEpisode <= 1 ? '0.3' : '1'};cursor:${currentEpisode && currentEpisode <= 1 ? 'not-allowed' : 'pointer'};transition:all 0.2s;margin:0 4px" ${currentEpisode && currentEpisode <= 1 ? '' : 'onmouseenter="this.style.background=\'rgba(255,255,255,0.15)\'" onmouseleave="this.style.background=\'rgba(0,0,0,0.6)\'"'}><svg width="20" height="20" viewBox="0 0 24 24" fill="white"><rect x="4" y="5" width="2.5" height="14" rx="1"/><path d="M20 5.5a1 1 0 0 0-1.5-.86l-10 6a1 1 0 0 0 0 1.72l10 6A1 1 0 0 0 20 17.5v-12z"/></svg></div>`,
                    click: () => {
                        if (currentEpisode && currentEpisode > 1 && onPrevRef.current) {
                            onPrevRef.current();
                        }
                    },
                }] : []),
                {
                    name: 'episode-indicator',
                    position: 'right',
                    index: 2,
                    html: `<div style="display:flex;align-items:center;justify-content:center;padding:${isMobileDevice ? '4px 10px' : '6px 16px'};border-radius:999px;background:rgba(0,0,0,0.6);border:1px solid rgba(255,255,255,0.08);backdrop-filter:blur(8px);margin:0 2px"><span style="font-size:${isMobileDevice ? '12px' : '14px'};color:rgba(255,255,255,0.95);white-space:nowrap;font-weight:600">Tập ${currentEpisode || 1}</span></div>`,
                },
                ...(isOwnerOrModerator && !isMobileDevice ? [{
                    name: 'next-episode',
                    position: 'right',
                    index: 3,
                    html: `<div title="Tập sau" style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,0.6);border:1px solid rgba(255,255,255,0.08);backdrop-filter:blur(8px);opacity:${currentEpisode && currentEpisode >= totalEpisodes ? '0.3' : '1'};cursor:${currentEpisode && currentEpisode >= totalEpisodes ? 'not-allowed' : 'pointer'};transition:all 0.2s;margin:0 4px" ${currentEpisode && currentEpisode >= totalEpisodes ? '' : 'onmouseenter="this.style.background=\'rgba(255,255,255,0.15)\'" onmouseleave="this.style.background=\'rgba(0,0,0,0.6)\'"'}><svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M4 5.5a1 1 0 0 1 1.5-.86l10 6a1 1 0 0 1 0 1.72l-10 6A1 1 0 0 1 4 17.5v-12z"/><rect x="17.5" y="5" width="2.5" height="14" rx="1"/></svg></div>`,
                    click: () => {
                        if (currentEpisode && totalEpisodes && currentEpisode < totalEpisodes && onNextRef.current) {
                            onNextRef.current();
                        }
                    },
                }] : []),
            ] : [],
            theme: '#ef4444',
            lang: 'vi',
            moreVideoAttr: {
                crossOrigin: 'anonymous',
            },
            // HLS support for M3U8
            customType: isM3U8 ? {
                m3u8: (video: HTMLVideoElement, url: string) => {
                    if (Hls.isSupported()) {
                        const hls = new Hls({
                            // Buffer configuration for better sync
                            maxBufferLength: 30, // Maximum buffer length in seconds
                            maxMaxBufferLength: 60, // Maximum max buffer length
                            maxBufferSize: 60 * 1000 * 1000, // 60MB
                            maxBufferHole: 0.5, // Maximum buffer hole tolerance

                            // Playback configuration
                            liveSyncDurationCount: 3,
                            liveMaxLatencyDurationCount: 10,

                            // Error recovery
                            enableWorker: true,
                            lowLatencyMode: false,
                            backBufferLength: 90,

                            // Fragment loading
                            fragLoadingTimeOut: 20000,
                            manifestLoadingTimeOut: 10000,
                            levelLoadingTimeOut: 10000,
                        });

                        hls.loadSource(url);
                        hls.attachMedia(video);

                        // Handle HLS events
                        hls.on(Hls.Events.MANIFEST_PARSED, () => {
                            console.log('HLS manifest parsed successfully');
                        });

                        hls.on(Hls.Events.ERROR, (event, data) => {
                            if (data.fatal) {
                                console.error('Fatal HLS error:', data);
                                switch (data.type) {
                                    case Hls.ErrorTypes.NETWORK_ERROR:
                                        console.log('Network error, trying to recover...');
                                        hls.startLoad();
                                        break;
                                    case Hls.ErrorTypes.MEDIA_ERROR:
                                        console.log('Media error, trying to recover...');
                                        hls.recoverMediaError();
                                        break;
                                    default:
                                        console.error('Unrecoverable error, destroying HLS instance');
                                        hls.destroy();
                                        break;
                                }
                            } else {
                                // Non-fatal errors like buffer stalling
                                if (data.details === 'bufferStalledError') {
                                    console.log('Buffer stalled, attempting recovery...');
                                    // Let HLS.js handle it automatically
                                } else {
                                    console.warn('Non-fatal HLS error:', data.details);
                                }
                            }
                        });

                        // Store HLS instance for cleanup
                        (video as any).hls = hls;
                    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
                        // Native HLS support (Safari)
                        video.src = url;
                    }
                },
            } : {},
        });

        playerRef.current = art;

        // Disable controls for viewers
        if (!isOwnerOrModerator) {

            art.on('ready', () => {
                const container = artRef.current;
                if (!container) return;

                // Hide Play/Pause Buttons
                const playBtn = container.querySelector('.art-control-play');
                if (playBtn) (playBtn as HTMLElement).style.display = 'none';

                const centerState = container.querySelector('.art-state');
                if (centerState) (centerState as HTMLElement).style.display = 'none';

                // Hide Progress Bar
                const progress = container.querySelector('.art-control-progress');
                if (progress) (progress as HTMLElement).style.visibility = 'hidden';

                // Hide Time
                const time = container.querySelector('.art-control-time');
                if (time) (time as HTMLElement).style.display = 'none';

                // Add overlay ONLY over the VIDEO area (not controls) to intercept clicks
                // Video is usually 100% height, but controls are at bottom with z-index.
                // We want to cover the video part to prevent click-to-play.

                const videoOverlay = document.createElement('div');
                videoOverlay.style.cssText = `
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 44px; /* Approximate height of bottom controls */
                    z-index: 20; /* Above video(0), below controls(usually higher) */
                    cursor: default;
                `;

                // Handle Double Click for Fullscreen
                videoOverlay.addEventListener('dblclick', (e) => {
                    e.preventDefault();
                    art.fullscreen = !art.fullscreen;
                });

                // Intercept Click to prevent Play/Pause
                videoOverlay.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Optional: Show toast or feedback "Only owner can control playback"
                });

                // Append to layer
                art.layers.add({
                    name: 'viewer-guard',
                    html: videoOverlay,
                    style: {
                        position: 'absolute',
                        top: '0',
                        left: '0',
                        width: '100%',
                        height: 'calc(100% - 44px)',
                        zIndex: '20',
                        pointerEvents: 'auto'
                    }
                });
            });
        }

        // Notify parent when player is ready (using ref to avoid re-trigger)
        if (onReadyRef.current) {
            onReadyRef.current(art);
        }

        // Cleanup
        return () => {
            if (art && art.destroy) {
                // Cleanup HLS instance if exists
                const video = art.video;
                if (video && (video as any).hls) {
                    (video as any).hls.destroy();
                }
                art.destroy(false);
            }
        };
        // Only recreate player when URL or role changes — NOT on callback changes
    }, [videoUrl, isOwnerOrModerator]);

    return (
        <div
            ref={artRef}
            className="w-full h-full"
        />
    );
};
