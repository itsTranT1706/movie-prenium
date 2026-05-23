'use client';

import React, { useEffect, useRef } from 'react';
import Artplayer from 'artplayer';
import Hls from 'hls.js';

declare module 'artplayer' {
  interface Artplayer {
    seeking: boolean;
  }
}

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

        // Prevent re-initialization if player already exists
        if (playerRef.current) {
            const oldPlayer = playerRef.current;
            if (oldPlayer.video && (oldPlayer.video as any).hls) {
                (oldPlayer.video as any).hls.destroy();
            }
            oldPlayer.destroy(false);
            playerRef.current = null;
        }

        // Hard clear the container to prevent ghost video elements
        if (artRef.current) {
            artRef.current.innerHTML = '';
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
            pip: false,
            autoSize: true,
            autoMini: !isOwnerOrModerator, // Disable mini player for viewers
            screenshot: !isMobileDevice, // Hide screenshot on mobile
            setting: false,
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
            // autoPlayback: false,
            playsInline: true,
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
            controls: [

                ...((totalEpisodes && totalEpisodes > 1) ? [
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
                ] : []),
            ],
            icons: {
                state: `<div style="display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 20px rgba(0,0,0,0.4))"><svg width="80" height="80" viewBox="0 0 24 24" fill="white"><path d="M7 4v16l13-8z"/></svg></div>`,
                loading: `<div class="custom-art-loader">
                    <div class="loader-ring-inner"></div>
                </div>`,
            },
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

        // --- YouTube-style Seek Feedback (Global) ---
        const feedbackLayer = document.createElement('div');
        feedbackLayer.className = 'seek-feedback-layer';
        feedbackLayer.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 100;
            display: flex;
            justify-content: center;
            align-items: center;
        `;
        art.layers.add({
            name: 'seek-feedback',
            html: feedbackLayer,
        });

        const showSeekFeedback = (delta: number) => {
            const isForward = delta > 0;
            const side = isForward ? 'right' : 'left';
            
            // Create container for the specific side if not exists
            let sideContainer = feedbackLayer.querySelector(`.seek-side-${side}`) as HTMLDivElement | null;
            if (!sideContainer) {
                sideContainer = document.createElement('div');
                sideContainer.className = `seek-side-${side}`;
                sideContainer.style.cssText = `
                    position: absolute;
                    top: 50%;
                    ${side}: 20%;
                    transform: translateY(-50%);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    pointer-events: none;
                `;
                feedbackLayer.appendChild(sideContainer);
            }

            // Clear previous animation in this side
            sideContainer.innerHTML = '';

            const el = document.createElement('div');
            el.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                animation: netflix-pulse 0.6s ease-out forwards;
            `;

            el.innerHTML = `
                <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 104px; height: 104px; background: rgba(0,0,0,0.4); backdrop-filter: blur(12px); border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.1); box-shadow: 0 10px 40px rgba(0,0,0,0.5);">
                    <!-- Icon Wrapper -->
                    <div style="position: relative; width: 64px; height: 64px; transform: ${isForward ? '' : 'scaleX(-1)'};">
                        <!-- Circular Arc -->
                        <div style="position: absolute; inset: 0; border: 2.5px solid white; border-radius: 50%; border-top-color: transparent; transform: rotate(45deg);"></div>
                        
                        <!-- Arrow Head -->
                        <div style="position: absolute; top: -5px; right: 4px; width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-bottom: 10px solid white; transform: rotate(45deg);"></div>
                        
                        <!-- Chevrons -->
                        <div style="position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font-family: system-ui; font-size: 18px; font-weight: 900; color: white; letter-spacing: -2px;">
                            »
                        </div>
                    </div>

                    <!-- Number -->
                    <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-family: 'Inter', system-ui, sans-serif; font-size: 18px; font-weight: 900; color: white;">
                        10
                    </div>
                </div>
                <div style="margin-top: 16px; font-family: 'Inter', system-ui, sans-serif; font-size: 13px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: white; text-shadow: 0 2px 10px rgba(0,0,0,1); white-space: nowrap;">
                    ${isForward ? 'Tiến' : 'Lùi'} ${Math.abs(delta)} giây
                </div>
            `;

            sideContainer.appendChild(el);
            setTimeout(() => {
                if (el.parentNode === sideContainer) el.remove();
            }, 600);
        };

        if (!document.getElementById('artplayer-custom-styles')) {
            const style = document.createElement('style');
            style.id = 'artplayer-custom-styles';
            style.innerHTML = `
                @keyframes netflix-pulse {
                    0% { transform: scale(0.6); opacity: 0; }
                    40% { transform: scale(1.1); opacity: 1; }
                    100% { transform: scale(1); opacity: 0; }
                }
                .art-state, .art-state-icon, .art-icon-state {
                    background: none !important;
                    background-color: transparent !important;
                    border: none !important;
                    box-shadow: none !important;
                }
                .art-state {
                    width: 100px !important;
                    height: 100px !important;
                }
            `;
            document.head.appendChild(style);
        }

        let prevTime = art.currentTime;
        art.on('video:timeupdate', () => {
            if (!(art as any).seeking) {
                prevTime = art.currentTime;
            }
        });

        art.on('seek', (currentTime) => {
            const delta = Math.round(currentTime - prevTime);
            if (Math.abs(delta) >= 2) {
                showSeekFeedback(delta);
            }
            prevTime = currentTime;
        });

        // --- Owner Features (Double Click to Seek) ---
        if (isOwnerOrModerator) {
            const leftZone = document.createElement('div');
            const rightZone = document.createElement('div');
            const zoneStyle = `
                position: absolute;
                top: 0;
                bottom: 44px;
                width: 25%;
                z-index: 25;
                cursor: pointer;
            `;
            leftZone.style.cssText = zoneStyle + 'left: 0;';
            rightZone.style.cssText = zoneStyle + 'right: 0;';

            leftZone.addEventListener('dblclick', (e) => {
                e.preventDefault();
                e.stopPropagation();
                art.seek = Math.max(0, art.currentTime - 10);
            });

            rightZone.addEventListener('dblclick', (e) => {
                e.preventDefault();
                e.stopPropagation();
                art.seek = Math.min(art.duration, art.currentTime + 10);
            });

            art.layers.add({ name: 'seek-zone-left', html: leftZone });
            art.layers.add({ name: 'seek-zone-right', html: rightZone });
        }

        // --- Viewer Restrictions ---
        if (!isOwnerOrModerator) {
            const applyViewerRestrictions = () => {
                const container = artRef.current;
                if (!container) return;

                // Hide Controls
                const selectors = [
                    '.art-control-play', 
                    '.art-state', 
                    '.art-control-progress', 
                    '.art-control-time'
                ];
                selectors.forEach(s => {
                    const el = container.querySelector(s) as HTMLElement;
                    if (el) el.style.display = 'none';
                });

                // Avoid duplicate layers
                if (art.layers['viewer-guard']) return;

                // Viewer Guard Overlay
                const videoOverlay = document.createElement('div');
                videoOverlay.style.cssText = `
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 44px;
                    z-index: 20;
                    cursor: default;
                `;
                videoOverlay.addEventListener('dblclick', (e) => {
                    e.preventDefault();
                    art.fullscreen = !art.fullscreen;
                });
                videoOverlay.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                });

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
            };

            if (art.isReady) {
                applyViewerRestrictions();
            } else {
                art.on('ready', applyViewerRestrictions);
            }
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
