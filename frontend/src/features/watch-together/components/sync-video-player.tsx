'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Artplayer from 'artplayer';
import Hls from 'hls.js';
import { renderToStaticMarkup } from 'react-dom/server';
import { NO_AUDIO, saveAudio, watchAudio, type AudioState } from '@/features/watch/lib/audio-tracks';
import type { SubtitleOption } from '@/features/watch/lib/subtitle-choice';
import { chooseQuality, NO_QUALITY, watchQuality, type QualityState } from '@/features/watch/lib/video-quality';
import type { PreviewTile } from '@/features/watch/lib/timeline-preview';
import { RoomTimelinePreview } from './room-timeline-preview';
import { RoomPlayerOverlay } from './room-player-overlay';
import { AccountWatermark } from '@/features/watch/components/player/ui/account-watermark';
import { playExclusive, type ExclusiveSource } from '@/features/watch/lib/play-exclusive';
import { 
    PlayIcon, 
    PauseIcon, 
    VolumeUpIcon, 
    VolumeMuteIcon, 
    FullscreenIcon, 
    ExitFullscreenIcon, 
    SettingsIcon, 
    PrevEpisodeIcon, 
    NextEpisodeIcon,
    SeekBackward10Icon,
    SeekForward10Icon
} from '@/shared/components/icons/phephim-icons';

declare module 'artplayer' {
  interface Artplayer {
    seeking: boolean;
  }
}

interface SyncVideoPlayerProps {
    videoUrl: string;
    /** Set for a video we host; [videoUrl] is empty then. */
    exclusive?: ExclusiveSource;
    /** Where the room is now, in seconds. Asked when a hosted video starts loading. */
    getStartAt?: () => number;
    /** Undefined for a server whose timing the subtitles do not follow. */
    subtitles?: SubtitleOption[];
    subtitleEpisode?: number;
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
    exclusive,
    getStartAt,
    subtitles,
    subtitleEpisode,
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
    const getStartAtRef = useRef(getStartAt);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    // The account code goes inside the player, or it would be missing in full screen.
    const [playerBox, setPlayerBox] = useState<HTMLElement | null>(null);
    const [watermark, setWatermark] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const hlsRef = useRef<Hls | null>(null);
    const [video, setVideo] = useState<HTMLVideoElement | null>(null);
    const [audio, setAudio] = useState<AudioState>(NO_AUDIO);
    const [quality, setQuality] = useState<QualityState>(NO_QUALITY);
    const [preview, setPreview] = useState<PreviewTile[]>([]);
    const [timeline, setTimeline] = useState<HTMLElement | null>(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSmall, setIsSmall] = useState(false);
    const handleQualitySelect = (choice: string) => {
        if (!hlsRef.current) return;
        chooseQuality(hlsRef.current, choice);
        setQuality((now) => ({ ...now, chosen: choice }));
    };
    const handleAudioSelect = (index: number) => {
        const track = audio.tracks[index];
        if (!track || !hlsRef.current) return;
        saveAudio(track);
        hlsRef.current.audioTrack = index;
    };
    const hasSettings = !!subtitles || audio.tracks.length > 1 || quality.options.length > 0;
    useEffect(() => {
        const button = playerBox?.querySelector<HTMLElement>('.art-control-room-settings');
        if (button) button.style.display = hasSettings ? '' : 'none';
    }, [playerBox, hasSettings]);
    const slug = exclusive?.slug;
    const sourceId = exclusive?.sourceId;

    // Keep onReady ref up-to-date without triggering effect
    useEffect(() => {
        onReadyRef.current = onReady;
        onPrevRef.current = onPrevEpisode;
        onNextRef.current = onNextEpisode;
        getStartAtRef.current = getStartAt;
    }, [onReady, onPrevEpisode, onNextEpisode, getStartAt]);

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

        const hosted = slug && sourceId ? { slug, sourceId } : null;
        let stopHosted: (() => void) | undefined;
        let isGone = false;

        // Determine if URL is M3U8
        const isM3U8 = videoUrl.includes('.m3u8') || videoUrl.includes('m3u8');
        
        // Check if on mobile to reduce control bar clutter
        const isMobileDevice = typeof window !== 'undefined' && window.innerWidth <= 768;

        const customIcons = {
            play: renderToStaticMarkup(<PlayIcon size={22} color="white" />),
            pause: renderToStaticMarkup(<PauseIcon size={22} color="white" />),
            volume: renderToStaticMarkup(<VolumeUpIcon size={22} color="white" />),
            volumeClose: renderToStaticMarkup(<VolumeMuteIcon size={22} color="white" />),
            fullscreenOff: renderToStaticMarkup(<ExitFullscreenIcon size={22} color="white" />),
            fullscreenOn: renderToStaticMarkup(<FullscreenIcon size={22} color="white" />),
            setting: renderToStaticMarkup(<SettingsIcon size={22} color="white" />),
        };

        const art = new Artplayer({
            container: artRef.current,
            url: hosted ? hosted.sourceId : videoUrl,
            ...(hosted && { type: 'hosted' }),
            poster: posterUrl || '',
            volume: 0.5,
            isLive: false,
            muted: !isOwnerOrModerator, // Muted for viewers to bypass Autoplay Policy
            autoplay: false,
            pip: false,
            autoSize: false,
            autoMini: !isOwnerOrModerator, // Disable mini player for viewers
            screenshot: !isMobileDevice && !hosted, // Hide screenshot on mobile
            setting: false,
            loop: false,
            flip: isOwnerOrModerator,
            playbackRate: isOwnerOrModerator,
            aspectRatio: isOwnerOrModerator,
            fullscreen: true,
            fullscreenWeb: false, // Hide Web Fullscreen completely
            subtitleOffset: isOwnerOrModerator,
            miniProgressBar: true,
            mutex: true,
            backdrop: true,
            // autoPlayback: false,
            playsInline: true,
            hotkey: isOwnerOrModerator, // Disable hotkeys for viewers
            fastForward: isOwnerOrModerator,
            contextmenu: isOwnerOrModerator ? [
                {
                    html: 'About Artplayer',
                    click: function (context: any) {
                        context.info.show = true;
                    },
                },
            ] : [], // Disable context menu
            airplay: !hosted, // the account code would stay behind
            controls: [
                {
                    name: 'room-settings',
                    position: 'right',
                    index: 5,
                    tooltip: 'Cài đặt',
                    html: `<span role="button" aria-label="Cài đặt" style="display:flex">${customIcons.setting}</span>`,
                    click: () => {
                        setIsSmall(art.template.$player.clientWidth < 640);
                        setIsSettingsOpen((open) => !open);
                    },
                },
                ...(isOwnerOrModerator && !isMobileDevice ? [{
                    name: 'backward-10s',
                    position: 'left',
                    index: 12,
                    html: `<div title="Tua lùi 10s" style="display:flex;align-items:center;justify-content:center;width:30px;height:36px;opacity:0.85;cursor:pointer;transition:all 0.2s;margin:0 -4px 0 8px" onmouseenter="this.style.opacity='1';this.style.transform='scale(1.1)'" onmouseleave="this.style.opacity='0.85';this.style.transform='scale(1)'">${renderToStaticMarkup(<SeekBackward10Icon size={26} color="white" />)}</div>`,
                    click: function (this: any) {
                        const player = playerRef.current || this;
                        if (player && player.currentTime !== undefined) {
                            const newTime = Math.max(0, player.currentTime - 10);
                            player.currentTime = newTime;
                            if (typeof (player as any).seek === 'function') {
                                (player as any).seek(newTime);
                            } else {
                                (player as any).seek = newTime;
                            }
                        }
                    },
                }] : []),
                ...(isOwnerOrModerator && !isMobileDevice ? [{
                    name: 'forward-10s',
                    position: 'left',
                    index: 13,
                    html: `<div title="Tua tiến 10s" style="display:flex;align-items:center;justify-content:center;width:30px;height:36px;opacity:0.85;cursor:pointer;transition:all 0.2s;margin:0 0 0 -4px" onmouseenter="this.style.opacity='1';this.style.transform='scale(1.1)'" onmouseleave="this.style.opacity='0.85';this.style.transform='scale(1)'">${renderToStaticMarkup(<SeekForward10Icon size={26} color="white" />)}</div>`,
                    click: function (this: any) {
                        const player = playerRef.current || this;
                        if (player && player.currentTime !== undefined && player.duration) {
                            const newTime = Math.min(player.duration, player.currentTime + 10);
                            player.currentTime = newTime;
                            if (typeof (player as any).seek === 'function') {
                                (player as any).seek(newTime);
                            } else {
                                (player as any).seek = newTime;
                            }
                        }
                    },
                }] : []),
                ...((totalEpisodes && totalEpisodes > 1) ? [
                    ...(isOwnerOrModerator && !isMobileDevice ? [{
                        name: 'prev-episode',
                        position: 'left',
                        index: 9,
                        html: `<div title="Tập trước" style="display:flex;align-items:center;justify-content:center;width:30px;height:36px;opacity:${currentEpisode && currentEpisode <= 1 ? '0.3' : '0.85'};cursor:${currentEpisode && currentEpisode <= 1 ? 'not-allowed' : 'pointer'};transition:all 0.2s;margin:0 -4px 0 0" ${currentEpisode && currentEpisode <= 1 ? '' : 'onmouseenter="this.style.opacity=\'1\';this.style.transform=\'scale(1.1)\'" onmouseleave="this.style.opacity=\'0.85\';this.style.transform=\'scale(1)\'"'}>${renderToStaticMarkup(<PrevEpisodeIcon size={26} color="white" />)}</div>`,
                        click: () => {
                            if (currentEpisode && currentEpisode > 1 && onPrevRef.current) {
                                onPrevRef.current();
                            }
                        },
                    }] : []),
                    ...(isOwnerOrModerator && !isMobileDevice ? [{
                        name: 'next-episode',
                        position: 'left',
                        index: 11,
                        html: `<div title="Tập sau" style="display:flex;align-items:center;justify-content:center;width:30px;height:36px;opacity:${currentEpisode && currentEpisode >= totalEpisodes ? '0.3' : '0.85'};cursor:${currentEpisode && currentEpisode >= totalEpisodes ? 'not-allowed' : 'pointer'};transition:all 0.2s;margin:0 0 0 -4px" ${currentEpisode && currentEpisode >= totalEpisodes ? '' : 'onmouseenter="this.style.opacity=\'1\';this.style.transform=\'scale(1.1)\'" onmouseleave="this.style.opacity=\'0.85\';this.style.transform=\'scale(1)\'"'}>${renderToStaticMarkup(<NextEpisodeIcon size={26} color="white" />)}</div>`,
                        click: () => {
                            if (currentEpisode && totalEpisodes && currentEpisode < totalEpisodes && onNextRef.current) {
                                onNextRef.current();
                            }
                        },
                    }] : []),
                ] : []),
            ],
            plugins: [
                (art: any) => {
                    art.on('ready', () => {
                        const bottom = art.template.$bottom;
                        const progress = art.template.$progress;
                        if (!bottom || !progress) return;

                        const formatTime = (time: number) => {
                            if (!time || isNaN(time)) return '00:00';
                            const h = Math.floor(time / 3600);
                            const m = Math.floor((time % 3600) / 60);
                            const s = Math.floor(time % 60);
                            if (h > 0) {
                                return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                            }
                            return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                        };

                        const leftTime = document.createElement('div');
                        leftTime.className = 'art-progress-time-current';
                        leftTime.style.cssText = 'position:absolute;right:100%;margin-right:15px;top:50%;transform:translateY(-50%);color:rgba(255,255,255,0.85);font-size:12px;font-weight:600;pointer-events:none;z-index:20;font-variant-numeric:tabular-nums;';
                        leftTime.innerHTML = '00:00';

                        const rightTime = document.createElement('div');
                        rightTime.className = 'art-progress-time-total';
                        rightTime.style.cssText = 'position:absolute;left:100%;margin-left:15px;top:50%;transform:translateY(-50%);color:rgba(255,255,255,0.5);font-size:12px;font-weight:600;pointer-events:none;z-index:20;font-variant-numeric:tabular-nums;';
                        rightTime.innerHTML = '00:00';

                        if (progress) {
                            progress.appendChild(leftTime);
                            progress.appendChild(rightTime);
                        }

                        const updateTime = () => {
                            leftTime.innerHTML = formatTime(art.currentTime);
                            rightTime.innerHTML = formatTime(art.duration);
                        };

                        art.on('video:timeupdate', updateTime);
                        art.on('video:loadedmetadata', updateTime);
                    });
                    return { name: 'inline-time' };
                }
            ],
            icons: {
                ...customIcons,
                state: `<div style="display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 20px rgba(0,0,0,0.4))">${renderToStaticMarkup(<PlayIcon size={80} color="white" />)}</div>`,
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
            customType: hosted ? {
                hosted: (video: HTMLVideoElement) => {
                    if (isGone) return;
                    stopHosted?.();
                    stopHosted = playExclusive({
                        video,
                        source: hosted,
                        startAt: getStartAtRef.current?.() ?? 0,
                        // The room decides when to play.
                        autoplay: false,
                        onHls: (hls) => { hlsRef.current = hls; },
                        onReady: () => setProblem(null),
                        onError: setProblem,
                        onSuspend: () => {},
                        onWatermark: setWatermark,
                        onAudio: setAudio,
                        onPreview: setPreview,
                        onQuality: setQuality,
                    });
                },
            } : isM3U8 ? {
                m3u8: (video: HTMLVideoElement, url: string) => {
                    if (Hls.isSupported()) {
                        const isMobile = window.innerWidth <= 768;
                        const hlsConfig = isMobile
                            ? {
                                maxBufferLength: 30,
                                maxMaxBufferLength: 120,
                                maxBufferSize: 20 * 1000 * 1000,
                                enableWorker: true,
                                lowLatencyMode: false,
                                backBufferLength: 90,
                                fragLoadingTimeOut: 60000,
                                manifestLoadingTimeOut: 30000,
                                levelLoadingTimeOut: 30000,
                                abrEwmaDefaultEstimate: 500000,
                                startLevel: -1, // Auto-select best quality on start
                                maxBufferHole: 1.0, // Maximum buffer hole tolerance
                            }
                            : {
                                maxBufferLength: 120,
                                maxMaxBufferLength: 600,
                                maxBufferSize: 60 * 1000 * 1000,
                                enableWorker: true,
                                lowLatencyMode: false,
                                backBufferLength: 90,
                                fragLoadingTimeOut: 60000,
                                manifestLoadingTimeOut: 30000,
                                levelLoadingTimeOut: 30000,
                                abrEwmaDefaultEstimate: 500000,
                                startLevel: -1, // Auto-select best quality on start
                                maxBufferHole: 1.0, // Maximum buffer hole tolerance
                            };
                        const hls = new Hls(hlsConfig);
                        hlsRef.current = hls;
                        watchQuality(hls, Hls.Events, setQuality);
                        watchAudio(hls, Hls.Events, setAudio);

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
        videoRef.current = art.video;
        setPlayerBox(art.template.$player);
        setVideo(art.video);
        setTimeline(art.template.$progress);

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
                <div style="filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5))">
                    ${isForward 
                        ? renderToStaticMarkup(<SeekForward10Icon size={80} color="white" />)
                        : renderToStaticMarkup(<SeekBackward10Icon size={80} color="white" />)
                    }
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
                /* Reset Artplayer's aggressive SVG fill for our custom icons */
                .art-video-player .phephim-icon {
                    fill: none !important;
                }
                .art-video-player .phephim-icon path:not([fill]),
                .art-video-player .phephim-icon circle:not([fill]),
                .art-video-player .phephim-icon rect:not([fill]),
                .art-video-player .phephim-icon polygon:not([fill]),
                .art-video-player .phephim-icon line:not([fill]),
                .art-video-player .phephim-icon polyline:not([fill]) {
                    fill: none !important;
                }
                .art-video-player .room-ui svg[fill="none"] {
                    fill: none !important;
                }
                /* Protect elements that explicitly use fill="currentColor" from Artplayer CSS */
                .art-video-player .phephim-icon [fill="currentColor"] {
                    fill: currentColor !important;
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
                const newTime = Math.max(0, art.currentTime - 10);
                art.currentTime = newTime;
                if (typeof (art as any).seek === 'function') {
                    (art as any).seek(newTime);
                } else {
                    (art as any).seek = newTime;
                }
            });

            rightZone.addEventListener('dblclick', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const newTime = Math.min(art.duration, art.currentTime + 10);
                art.currentTime = newTime;
                if (typeof (art as any).seek === 'function') {
                    (art as any).seek(newTime);
                } else {
                    (art as any).seek = newTime;
                }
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
            isGone = true;
            stopHosted?.();
            setPlayerBox(null);
            hlsRef.current = null;
            setAudio(NO_AUDIO);
            setQuality(NO_QUALITY);
            setPreview([]);
            setTimeline(null);
            setIsSettingsOpen(false);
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
    }, [videoUrl, slug, sourceId, attempt, isOwnerOrModerator]);

    return (
        <div className="relative w-full h-full">
            <div ref={artRef} className="w-full h-full" />
            {playerBox && createPortal(<AccountWatermark code={watermark} videoRef={videoRef} />, playerBox)}
            {timeline && video && preview.length > 0 && createPortal(<RoomTimelinePreview bar={timeline} video={video} tiles={preview} />, timeline)}
            {playerBox && video && hasSettings && createPortal(
                <RoomPlayerOverlay
                    video={video}
                    episodeId={sourceId ?? videoUrl}
                    subtitles={subtitles}
                    subtitleEpisode={subtitleEpisode}
                    audio={audio}
                    onAudioSelect={handleAudioSelect}
                    quality={quality}
                    onQualitySelect={handleQualitySelect}
                    isOpen={isSettingsOpen}
                    setIsOpen={setIsSettingsOpen}
                    isMobile={isSmall}
                />,
                playerBox,
            )}
            {problem && (
                <div role="alert" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/85 p-6 text-center text-white">
                    <p className="max-w-md text-sm">{problem}</p>
                    <button onClick={() => { setProblem(null); setAttempt((n) => n + 1); }} className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black active:scale-95">
                        Thử lại
                    </button>
                </div>
            )}
        </div>
    );
};
