'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { ChevronRight, ChevronLeft, ChevronDown, Sun, AlertTriangle, Mic, Loader2, Check, Subtitles, Gauge, Upload, Settings } from 'lucide-react';
import {
  PlayIcon, PauseIcon, SeekBackward10Icon, SeekForward10Icon,
  VolumeUpIcon, VolumeMuteIcon, FullscreenIcon, ExitFullscreenIcon,
  SettingsIcon, PrevEpisodeIcon, NextEpisodeIcon, PipIcon, EpisodeListIcon
} from '@/shared/components/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { PhePhimTooltip, NavigationLink } from '@/shared/components/ui';
import { SkipIntroButton } from './skip-intro-button';
import { useAuth } from '@/features/auth';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';
import { formatServerName } from '@/shared/lib/utils';
import { formatTime, parseSRT, findCueByTime } from '@/shared/lib/subtitle-utils';
import { BilingualTimelineSidebar } from './bilingual-timeline-sidebar';

interface EpisodeItem {
  id: string;
  number: number;
  name?: string;
  posterUrl?: string;
}

const SettingsSelect = ({ value, onChange, options }: { value: string, onChange: (v: string) => void, options: {value: string, label: string}[] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <div 
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className="w-full bg-transparent hover:bg-white/10 text-white text-[11px] p-2 rounded-lg outline-none cursor-pointer transition-colors border border-white/50 flex items-center justify-between"
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-black/90 backdrop-blur-md border border-white/20 rounded-lg overflow-hidden z-50 shadow-xl">
          {options.map((option) => (
            <div
              key={option.value}
              onClick={(e) => {
                e.stopPropagation();
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`px-3 py-2 text-[11px] text-white cursor-pointer hover:bg-white/20 transition-colors ${value === option.value ? 'bg-white/10 font-bold text-yellow-500' : ''}`}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface HlsVideoPlayerProps {
  m3u8Url: string;
  fallbackEmbedUrl?: string;
  title: string;
  episodeName?: string;
  episodes?: EpisodeItem[];
  moviePosterUrl?: string;
  onEpisodeSelect?: (episodeId: string) => void;
  posterUrl?: string;
  movieId: string;
  episodeId: string;
  hasPrevEpisode?: boolean;
  hasNextEpisode?: boolean;
  onPrevEpisode?: () => void;
  onNextEpisode?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  isMobile?: boolean;
  onSwitchToEmbed?: () => void;
  logoUrl?: string;
  genres?: string[];
  originalTitle?: string;
  description?: string;
  serverName?: string;
  serverDisplayName?: string;
  servers?: { id: string; name: string }[];
  onServerSelect?: (serverId: string) => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  mediaType?: string;
  releaseYear?: string | number;
  movieDuration?: number | string;
  rating?: number;
  dbSubtitles?: any[];
  children?: React.ReactNode;
}


export function HlsVideoPlayer({
  m3u8Url,
  fallbackEmbedUrl,
  title,
  episodeName,
  episodes = [],
  moviePosterUrl,
  onEpisodeSelect,
  posterUrl,
  movieId,
  episodeId,
  hasPrevEpisode = false,
  hasNextEpisode = false,
  onPrevEpisode,
  onNextEpisode,
  onTimeUpdate,
  isMobile = false,
  onSwitchToEmbed,
  logoUrl,
  genres = [],
  originalTitle,
  description,
  serverName,
  serverDisplayName,
  servers = [],
  onServerSelect,
  onFullscreenChange,
  mediaType,
  releaseYear,
  movieDuration,
  rating,
  dbSubtitles = [],
  children
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const activeEpisodeRef = useRef<HTMLButtonElement>(null);
  const panelScrollContainerRef = useRef<HTMLDivElement>(null);
  const preservedTimeRef = useRef<number>(0);
  const wasPlayingRef = useRef<boolean>(false);

  const currentAdOffsetRef = useRef<number>(0);
  const handleCueClick = useCallback((cueStart: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = cueStart + currentAdOffsetRef.current;
    }
  }, []);

  // Authentication & Episode details
  const { isAuthenticated } = useAuth();
  const activeEpisode = episodes?.find((ep) => ep.id === episodeId);
  const episodeNumber = activeEpisode ? activeEpisode.number : undefined;

  // Core state
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [isAdActive, setIsAdActive] = useState(false);
  const [adSkipTarget, setAdSkipTarget] = useState<number | null>(null);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<'main' | 'speed' | 'subtitle' | 'subtitle-style'>('main');
  const [subtitleStatus, setSubtitleStatus] = useState<string>('off');
  const [subColor, setSubColor] = useState<string>('white');
  const [subBgOpacity, setSubBgOpacity] = useState<number>(65);
  const [subSize, setSubSize] = useState<number>(24);
  const [subPosition, setSubPosition] = useState<number>(5);
  const [subFont, setSubFont] = useState<string>('sans-serif');
  const [subEdge, setSubEdge] = useState<string>('shadow');
  const [localSubtitleUrl, setLocalSubtitleUrl] = useState<string | null>(null);
  const [subtitleCues, setSubtitleCues] = useState<{ start: number; end: number; text: string }[]>([]);
  const [currentSubtitleText, setCurrentSubtitleText] = useState<string>('');
  const [isLoadingSubtitle, setIsLoadingSubtitle] = useState<boolean>(false);
  const subtitleCacheRef = useRef<Map<string, { start: number; end: number; text: string }[]>>(new Map());
  const subtitleInputRef = useRef<HTMLInputElement>(null);
  const [isServerDropdownOpen, setIsServerDropdownOpen] = useState(false);
  const [isBilingualSidebarOpen, setIsBilingualSidebarOpen] = useState(false);
  const [showEpisodePanel, setShowEpisodePanel] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Floating buttons state
  const [showAutoNext, setShowAutoNext] = useState(false);

  // Mobile specific gestures
  const [isIOS, setIsIOS] = useState(false);
  const [useNativeApplePlayer, setUseNativeApplePlayer] = useState(false);
  const [isForceLandscape, setIsForceLandscape] = useState(false);
  const [doubleTapFeedback, setDoubleTapFeedback] = useState<{ show: boolean; side: 'left' | 'right'; x: number; y: number } | null>(null);
  const [longPressFeedback, setLongPressFeedback] = useState<{ show: boolean; x: number; y: number } | null>(null);
  const lastClickRef = useRef<{ time: number; x: number; y: number } | null>(null);

  // Resume prompt state
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [savedTime, setSavedTime] = useState(0);

  const lastTimeRef = useRef(0);

  // Timeline hover tooltip state
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  // Ref tracking for touch swipe gestures
  const touchStartRef = useRef<{ x: number; y: number; clientX: number; clientY: number; time: number } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const singleTapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef<boolean>(false);
  // Stable refs so triggerControlsTimeout doesn't need to re-create on every state change
  const isPlayingRef = useRef<boolean>(false);
  const isSettingsOpenRef = useRef<boolean>(false);
  const prevEpisodeNumberRef = useRef<number | undefined>(episodeNumber);

  // Key for local storage (tied to episode number so it carries over between servers)
  const progressKey = `phephim_progress_${movieId}_ep${episodeNumber || '1'}`;

  // Check if iOS on mount and load Native Player setting
  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(ios);

    const saved = localStorage.getItem('phephim_use_native_apple_player');
    setUseNativeApplePlayer(saved === 'true');
  }, []);

  // Force maximum volume on mobile devices and disable muted state
  useEffect(() => {
    if (isMobile) {
      setVolume(1);
      setIsMuted(false);
      if (videoRef.current) {
        videoRef.current.volume = 1;
        videoRef.current.muted = false;
      }
    }
  }, [isMobile, videoRef]);

  // Sync fullscreen state changes with parent component
  useEffect(() => {
    if (onFullscreenChange) {
      onFullscreenChange(isFullscreen);
    }
  }, [isFullscreen, onFullscreenChange]);

  // Initialize HLS or native playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setHasError(false);
    setErrorMessage('');
    setHasPlayed(false);

    // Reset preserved time ONLY if switching to a DIFFERENT episode number
    // (If episodeNumber is same but episodeId changes, it's just a server switch)
    if (prevEpisodeNumberRef.current !== episodeNumber) {
      console.log('[HlsVideoPlayer] 🆕 Actual episode changed, resetting preserved time');
      preservedTimeRef.current = 0;
      prevEpisodeNumberRef.current = episodeNumber;
      // Also reset current time and UI state
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setIsBuffering(true);
    }


    // Clean up previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (Hls.isSupported()) {
      // Tách profile buffer riêng cho Desktop và Mobile
      // Desktop: buffer mạnh tay vì RAM dồi dào, mạng ổn định (Wifi/LAN)
      // Mobile: buffer nhẹ nhàng vì RAM giới hạn, mạng biến động (4G), tránh bị kill tab
      const hlsConfig = isMobile
        ? {
            maxBufferLength: 60,        // Mục tiêu đệm trước 60 giây
            maxMaxBufferLength: 300,    // Cho phép tối đa 5 phút
            maxBufferSize: 60 * 1000 * 1000, // Tối đa 60MB RAM
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 300,      // Giữ lại 5 phút đã xem
            fragLoadingTimeOut: 60000,
            manifestLoadingTimeOut: 30000,
            levelLoadingTimeOut: 30000,
            abrEwmaDefaultEstimate: 500000,
            startLevel: -1,
            maxBufferHole: 1.0,
          }
        : {
            maxBufferLength: 300,       // Mục tiêu đệm trước 5 phút
            maxMaxBufferLength: 1800,   // Cho phép tối đa 30 phút nếu mạng khỏe
            maxBufferSize: 300 * 1000 * 1000, // Tối đa 300MB RAM
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 1800,     // Giữ lại 30 phút đã xem (tua lại đỡ phải tải)
            fragLoadingTimeOut: 60000,
            manifestLoadingTimeOut: 30000,
            levelLoadingTimeOut: 30000,
            abrEwmaDefaultEstimate: 500000,
            startLevel: -1,
            maxBufferHole: 1.0,
          };
      const hls = new Hls(hlsConfig);
      hlsRef.current = hls;
      hls.loadSource(m3u8Url);
      hls.attachMedia(video);

      hls.on(Hls.Events.LEVEL_LOADED, (event, data) => {
        const fragments = data.details.fragments || [];
        
        // Check for common patterns indicating KKPhim CDN structure
        const hasPattern = (f: any) => f.url && (f.url.includes('segment_') || f.url.includes('/v7/'));
        const patternCount = fragments.filter(hasPattern).length;
        const totalSegments = fragments.length;
        
        // If the playlist has mixed segment patterns, determine which is the minority (ads) and majority (movie)
        if (patternCount > 0 && patternCount < totalSegments) {
          const patternIsAd = patternCount < (totalSegments / 2);
          fragments.forEach((f: any) => {
            const matches = hasPattern(f);
            f.isAd = patternIsAd ? matches : !matches;
          });
        } else {
          // Uniform playlist, no ads detected
          fragments.forEach((f: any) => {
            f.isAd = false;
          });
        }
      });

      hls.on(Hls.Events.FRAG_CHANGED, (event, data) => {
        const fragment = data.frag;
        const isAd = (fragment as any).isAd || false;
        
        if (isAd) {
          setIsAdActive(true);
          
          // Find next main content segment to get skip target
          const fragments = hls.levels[hls.currentLevel]?.details?.fragments || [];
          const nextMainFrag = fragments.find((f: any) => !f.isAd && f.start > fragment.start);
          if (nextMainFrag) {
            setAdSkipTarget(nextMainFrag.start);
          } else {
            // Fallback: Skip 30s
            setAdSkipTarget(video.currentTime + 30);
          }
        } else {
          setIsAdActive(false);
          setAdSkipTarget(null);
        }
      });

      // Restore time after new stream is ready - READ FROM REFS ONLY (for server switch)
      const timeToRestore = preservedTimeRef.current;
      if (timeToRestore > 0) {
        let restored = false;

        const doRestore = () => {
          if (restored || timeToRestore === 0) return;

          console.log('[HlsVideoPlayer] 🔄 Checking readyState:', video.readyState, 'Time to restore:', timeToRestore);

          if (video.readyState >= 2) { // HAVE_CURRENT_DATA
            restored = true;
            const shouldPlay = preservedTimeRef.current > 0 ? wasPlayingRef.current : true;

            console.log('[HlsVideoPlayer] ✅ Restoring to:', timeToRestore, 'shouldPlay:', shouldPlay);
            video.currentTime = timeToRestore;

            if (shouldPlay) {
              setTimeout(() => {
                video.play().then(() => {
                  console.log('[HlsVideoPlayer] ▶️ Resumed playback');
                  setIsPlaying(true);
                  setHasPlayed(true);
                }).catch(err => console.warn('[HlsVideoPlayer] Play blocked:', err));
              }, 150);
            }

            // Clear refs after restore
            preservedTimeRef.current = 0;
            wasPlayingRef.current = false;
          }
        };

        video.addEventListener('loadedmetadata', doRestore, { once: true });
        video.addEventListener('loadeddata', doRestore, { once: true });
        video.addEventListener('canplay', doRestore, { once: true });
      }

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.error('Fatal network error, trying to recover...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.error('Fatal media error, trying to recover...');
              hls.recoverMediaError();
              break;
            default:
              console.error('Fatal HLS error:', data);
              setHasError(true);
              setErrorMessage('Lỗi tải luồng phát HLS');
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // iOS Safari native support
      video.src = m3u8Url;

      // Restore time for native HLS - READ FROM REFS
      if (preservedTimeRef.current > 0) {
        const restoreTime = () => {
          if (video.readyState >= 1 && preservedTimeRef.current > 0) {
            console.log('[HlsVideoPlayer] Restoring currentTime (native):', preservedTimeRef.current);
            video.currentTime = preservedTimeRef.current;
            if (wasPlayingRef.current) {
              video.play().catch(err => console.warn('Play blocked:', err));
            }
            preservedTimeRef.current = 0;
            wasPlayingRef.current = false;
            video.removeEventListener('loadedmetadata', restoreTime);
          }
        };
        video.addEventListener('loadedmetadata', restoreTime);
      }
    } else {
      setHasError(true);
      setErrorMessage('Trình duyệt không hỗ trợ phát HLS');
    }

    return () => {
      const video = videoRef.current;
      if (video && video.currentTime > 0) {
        preservedTimeRef.current = video.currentTime;
        wasPlayingRef.current = !video.paused;
        console.log('[HlsVideoPlayer] 💾 Saving state for potential resume (cleanup):', {
          time: preservedTimeRef.current,
          playing: wasPlayingRef.current,
          ep: episodeNumber
        });
        localStorage.setItem(`phephim_progress_${movieId}_ep${episodeNumber || '1'}`, video.currentTime.toString());
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [m3u8Url, isMobile, movieId, episodeId, episodeNumber]);

  // Load Saved watch progress (LocalStorage & cross-device server sync fallback)
  useEffect(() => {
    // Reset savedTime to prevent progress carrying over from previous episode/movie
    setSavedTime(0);
    setShowResumePrompt(false);

    const loadProgress = async () => {
      let localTime = 0;
      try {
        const saved = localStorage.getItem(progressKey);
        if (saved) {
          localTime = parseFloat(saved);
        }
      } catch (e) {
        console.error('Failed to load saved local progress:', e);
      }

      let serverTime = 0;
      if (isAuthenticated) {
        try {
          let cleanSlug = movieId;
          if (movieId.includes('.tmdb.')) {
            cleanSlug = movieId.split('.tmdb.')[0];
          } else if (movieId.includes('.')) {
            cleanSlug = movieId.split('.')[0];
          }

          const response = await watchHistoryService.getHistory(50, 0);
          const historyItem = response.find(
            (item: any) =>
              (item.movieId === movieId ||
                item.movie?.id === movieId ||
                item.movie?.slug === movieId ||
                item.movie?.externalId === movieId ||
                item.movie?.slug === cleanSlug ||
                item.movie?.externalId === cleanSlug) &&
              (item.episodeNumber === (episodeNumber ?? null) ||
                (!item.episodeNumber && !episodeNumber)),
          );
          if (historyItem && historyItem.watchedTime > 30 && !historyItem.completed) {
            serverTime = historyItem.watchedTime;
          }
        } catch (err) {
          console.error('Failed to load saved server progress:', err);
        }
      }

      const bestTime = Math.max(localTime, serverTime);
      if (bestTime > 30) {
        setSavedTime(bestTime);

        let isAutoResume = false;
        try {
          const params = new URLSearchParams(window.location.search);
          isAutoResume = params.get('resume') === 'true';
        } catch (e) {
          console.error(e);
        }

        if (isAutoResume) {
          console.log('🚀 [Player] Auto-resuming watch progress to:', bestTime);
          const video = videoRef.current;
          if (video) {
            const doSeek = () => {
              video.play()
                .then(() => {
                  setTimeout(() => {
                    video.currentTime = bestTime;
                    console.log('🎯 [Player] Auto-set currentTime successfully:', video.currentTime);
                  }, 150);
                })
                .catch(err => {
                  console.log('Auto-play error, seeking anyway:', err);
                  video.currentTime = bestTime;
                });
            };

            setIsPlaying(true);
            setHasPlayed(true);

            if (video.readyState >= 1) {
              doSeek();
            } else {
              const handleLoadedMetadata = () => {
                doSeek();
                video.removeEventListener('loadedmetadata', handleLoadedMetadata);
              };
              video.addEventListener('loadedmetadata', handleLoadedMetadata);
            }
          }
        } else {
          setShowResumePrompt(true);
          const timer = setTimeout(() => setShowResumePrompt(false), 8000);
          return () => clearTimeout(timer);
        }
      }
    };

    loadProgress();
  }, [progressKey, isAuthenticated, movieId, episodeNumber]);

  // Save progress periodically (every 10 seconds)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    const interval = setInterval(async () => {
      if (isPlaying && video.currentTime > 5 && video.duration > 0) {
        const remaining = video.duration - video.currentTime;
        if (remaining > 15) {
          localStorage.setItem(progressKey, video.currentTime.toString());
          try {
            await watchHistoryService.updateProgress({
              movieId,
              episodeNumber,
              watchedTime: video.currentTime,
              duration: video.duration,
              serverName,
              serverDisplayName,
              flush: false,
            });
          } catch (err) {
            console.error('Failed to sync progress to server:', err);
          }
        } else {
          localStorage.removeItem(progressKey);
        }
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isPlaying, isAuthenticated, movieId, episodeNumber, progressKey, serverName, serverDisplayName]);

  // Keepalive beforeunload handler for closing/refreshing tab
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    const handleUnload = () => {
      if (video.currentTime > 5 && video.duration > 0) {
        localStorage.setItem(progressKey, video.currentTime.toString());
        const token = watchHistoryService.getAccessToken();
        if (!token) return;

        const payload = JSON.stringify({
          movieId,
          episodeNumber,
          watchedTime: video.currentTime,
          duration: video.duration,
          serverName,
          serverDisplayName,
          flush: true,
        });

        // Use modern fetch with keepalive: true to prevent request cancellation on unload
        fetch('/api/v1/watch-history/progress', {
          method: 'POST',
          body: payload,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          keepalive: true,
        });
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [isAuthenticated, movieId, episodeNumber, progressKey, serverName, serverDisplayName]);

  // Debounced pause synchronization
  const pauseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handlePauseSync = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isAuthenticated) return;

    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }

    pauseTimeoutRef.current = setTimeout(async () => {
      if (video.currentTime > 5 && video.duration > 0) {
        try {
          await watchHistoryService.updateProgress({
            movieId,
            episodeNumber,
            watchedTime: video.currentTime,
            duration: video.duration,
            serverName,
            serverDisplayName,
            flush: true,
          });
        } catch (err) {
          console.error('Failed to sync progress on pause:', err);
        }
      }
    }, 1000);
  }, [isAuthenticated, movieId, episodeNumber, serverName, serverDisplayName]);

  // Attach play/pause event handlers to video tag
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePause = () => {
      setIsPlaying(false);
      handlePauseSync();
    };

    const handlePlay = () => {
      setIsPlaying(true);
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };

    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);

    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };
  }, [handlePauseSync]);

  // Trigger controls auto-hide
  // Keep refs in sync so triggerControlsTimeout reads latest values without re-creating
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { isSettingsOpenRef.current = isSettingsOpen; }, [isSettingsOpen]);

  useEffect(() => {
    if (!isSettingsOpen) {
      setTimeout(() => setSettingsView('main'), 200);
    }
  }, [isSettingsOpen]);

  const triggerControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    controlsTimeoutRef.current = setTimeout(() => {
      // Read fresh values from refs – no stale closure, no re-creation
      if (isPlayingRef.current && !isSettingsOpenRef.current) {
        setShowControls(false);
      }
    }, 3500);
  }, []); // stable – no deps needed

  // handleControlInteraction: chỉ stopPropagation + gia hạn timer nếu controls ĐANG hiện
  // Không force setShowControls(true) — tránh xung đột với toggle ẩn
  const handleControlInteraction = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    // Chỉ gia hạn timer nếu controls đang hiển thị — không tự bật lại
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = setTimeout(() => {
        if (isPlayingRef.current && !isSettingsOpenRef.current) {
          setShowControls(false);
        }
      }, 3500);
    }
  }, []);

  // Show controls once on mount; cleanup on unmount
  useEffect(() => {
    setShowControls(true);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlayingRef.current && !isSettingsOpenRef.current) {
        setShowControls(false);
      }
    }, 3500);
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []); // run once on mount only

  // Auto-scroll active episode into view in side panel
  useEffect(() => {
    if (showEpisodePanel && activeEpisodeRef.current && panelScrollContainerRef.current) {
      const container = panelScrollContainerRef.current;
      const activeElement = activeEpisodeRef.current;

      const timer = setTimeout(() => {
        if (container && activeElement) {
          const containerHeight = container.clientHeight;
          const elemTop = activeElement.offsetTop;
          const elemHeight = activeElement.clientHeight;

          // Center the active episode item in the sidebar vertically
          const targetScroll = elemTop - (containerHeight / 2) + (elemHeight / 2);
          container.scrollTop = Math.max(0, targetScroll);
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [showEpisodePanel, episodeId]);


  const handleLocalSubtitleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (localSubtitleUrl) {
      URL.revokeObjectURL(localSubtitleUrl);
      setLocalSubtitleUrl(null);
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const cues = parseSRT(text);
      setSubtitleCues(cues);
      setSubtitleStatus('local');
    };
    reader.readAsText(file, 'UTF-8');

    e.target.value = '';
    setIsSettingsOpen(false);
  };

  // Update ad offset and displayed subtitle on each timeupdate
  useEffect(() => {
    // 1. Calculate accumulated ad time to offset subtitles
    let adOffset = 0;
    if (hlsRef.current && hlsRef.current.levels && hlsRef.current.levels.length > 0) {
      let fragments = hlsRef.current.levels[Math.max(0, hlsRef.current.currentLevel)]?.details?.fragments;
      if (!fragments) {
        const levelWithDetails = hlsRef.current.levels.find((l: any) => l.details && l.details.fragments);
        fragments = levelWithDetails ? levelWithDetails.details?.fragments ?? [] : [];
      }
      adOffset = fragments
        .filter((f: any) => f.isAd && f.start < currentTime)
        .reduce((sum: number, f: any) => sum + f.duration, 0);
    }
    
    // Update ref so child components (like BilingualTimelineSidebar) get the latest offset
    currentAdOffsetRef.current = adOffset;

    // 2. Update local subtitle
    if (subtitleStatus === 'off' || subtitleCues.length === 0 || isAdActive) {
      setCurrentSubtitleText('');
      return;
    }
    
    const realContentTime = currentTime - adOffset;
    const cue = findCueByTime(subtitleCues, realContentTime);
    setCurrentSubtitleText(cue ? cue.text : '');
  }, [currentTime, subtitleCues, subtitleStatus, isAdActive]);

  // Preload default subtitle and fetch selected subtitle
  useEffect(() => {
    // Preload default subtitle if available and not already cached
    const defaultSub = dbSubtitles.find(s => s.isDefault);
    if (defaultSub?.id && !subtitleCacheRef.current.has(defaultSub.id)) {
      const proxyUrl = `/api/v1/subtitles/proxy/${defaultSub.id}`;
      fetch(proxyUrl)
        .then(res => res.text())
        .then(text => {
          const cues = parseSRT(text);
          subtitleCacheRef.current.set(defaultSub.id, cues);
        })
        .catch(err => console.error('Failed to preload default subtitle', err));
    }

    // Fetch selected subtitle
    if (subtitleStatus === 'off' || subtitleStatus === 'local' || subtitleStatus === 'vi' || subtitleStatus === 'en') return;
    const sub = dbSubtitles.find(s => s.id === subtitleStatus);
    if (!sub || !sub.id) return;

    // Check cache first
    if (subtitleCacheRef.current.has(sub.id)) {
      setSubtitleCues(subtitleCacheRef.current.get(sub.id)!);
      return;
    }

    // Not in cache, fetch it
    const proxyUrl = `/api/v1/subtitles/proxy/${sub.id}`;
    setIsLoadingSubtitle(true);
    fetch(proxyUrl)
      .then(res => res.text())
      .then(text => {
        const cues = parseSRT(text);
        setSubtitleCues(cues);
        subtitleCacheRef.current.set(sub.id, cues);
      })
      .catch(err => console.error('Failed to load subtitle', err))
      .finally(() => setIsLoadingSubtitle(false));
  }, [subtitleStatus, dbSubtitles]);

  // Playback handlers
  const handlePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(err => console.log('Playback error:', err));
    }
    triggerControlsTimeout();
  }, [isPlaying, triggerControlsTimeout]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = parseFloat(e.target.value);
    video.currentTime = time;
    setCurrentTime(time);
    triggerControlsTimeout();
  }, [triggerControlsTimeout]);

  const updateBuffered = useCallback(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      const buffered = video.buffered;
      const dur = video.duration || 0;
      if (buffered.length > 0 && dur > 0) {
        let currentBufferedEnd = 0;
        for (let i = 0; i < buffered.length; i++) {
          if (video.currentTime >= buffered.start(i) && video.currentTime <= buffered.end(i)) {
            currentBufferedEnd = buffered.end(i);
            break;
          }
        }
        if (currentBufferedEnd === 0 && buffered.length > 0) {
          currentBufferedEnd = buffered.end(buffered.length - 1);
        }
        setBufferedEnd(currentBufferedEnd);
      }
    }
  }, []);

  const handleSkipAd = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      const target = adSkipTarget !== null ? adSkipTarget : video.currentTime + 30;
      video.currentTime = target;
      setCurrentTime(target);
      setIsAdActive(false);
      setAdSkipTarget(null);
    }
  }, [adSkipTarget]);

  const handleTimelineMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    setHoverPosition(percentage * 100);
    if (duration > 0) {
      setHoverTime(percentage * duration);
    }
  }, [duration]);

  const handleTimelineMouseLeave = useCallback(() => {
    setHoverTime(null);
  }, []);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = parseFloat(e.target.value);
    video.volume = val;
    setVolume(val);
    setIsMuted(val === 0);
    triggerControlsTimeout();
  }, [triggerControlsTimeout]);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMute = !isMuted;
    video.muted = nextMute;
    setIsMuted(nextMute);
    triggerControlsTimeout();
  }, [isMuted, triggerControlsTimeout]);

  const handleSpeedChange = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }, []);

  const seekBackward10 = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
      triggerControlsTimeout();
    }
  }, [triggerControlsTimeout]);

  const seekForward10 = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
      triggerControlsTimeout();
    }
  }, [triggerControlsTimeout]);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch (e) {
      console.error('PiP error:', e);
    }
  }, []);


  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    // Native iOS Player Flow
    if (isIOS && useNativeApplePlayer) {
      if (!isFullscreen) {
        try {
          // @ts-ignore
          video.webkitEnterFullscreen?.();
          setIsFullscreen(true);
        } catch (err) {
          console.error('[HlsVideoPlayer] Native fullscreen entry failed:', err);
        }
      } else {
        try {
          // @ts-ignore
          video.webkitExitFullscreen?.();
          setIsFullscreen(false);
        } catch (err) {
          console.error('[HlsVideoPlayer] Native fullscreen exit failed:', err);
        }
      }
      return;
    }

    // Default / Fake Fullscreen Flow
    if (!isFullscreen) {
      try {
        if (isIOS) {
          // iOS Safari doesn't support element-level Fullscreen reliably
          // We force "fake fullscreen" to guarantee custom HTML controls are kept
          setIsFullscreen(true);
          if (isMobile) {
            setIsForceLandscape(true);
          }
          // Strict iOS Safari scroll & bounce lock
          const scrollY = window.scrollY;
          document.body.style.position = 'fixed';
          document.body.style.top = `-${scrollY}px`;
          document.body.style.width = '100%';
          document.body.style.height = '100dvh';
          document.body.style.overflow = 'hidden';
        } else if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
          // Guard: chỉ vào fullscreen nếu chưa có element nào đang fullscreen
          if (container.requestFullscreen) {
            await container.requestFullscreen();
          } else if ((container as any).webkitRequestFullscreen) {
            await (container as any).webkitRequestFullscreen();
          }
        }
      } catch (err) {
        console.error('Fullscreen request failed:', err);
      }
    } else {
      try {
        if (isIOS) {
          // Exit fake fullscreen
          setIsFullscreen(false);
          setIsForceLandscape(false);
          
          // Restore iOS Safari scroll & bounce lock
          const scrollY = parseInt(document.body.style.top || '0', 10) * -1;
          document.body.style.position = '';
          document.body.style.top = '';
          document.body.style.width = '';
          document.body.style.height = '';
          document.body.style.overflow = '';
          window.scrollTo(0, scrollY);
        } else if (document.fullscreenElement || (document as any).webkitFullscreenElement) {
          // Guard: chỉ exit nếu thực sự đang ở fullscreen — tránh lỗi "Document not active"
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            await (document as any).webkitExitFullscreen();
          }
        } else {
          // DOM đã thoát fullscreen nhưng state chưa cập nhật — đồng bộ lại
          setIsFullscreen(false);
          setIsForceLandscape(false);
        }
      } catch (err) {
        console.error('Exit fullscreen failed:', err);
      }
    }
  }, [isFullscreen, isIOS, isMobile, useNativeApplePlayer]);

  // Handle floating buttons visibility (Auto Next)
  useEffect(() => {
    // Auto Next: >= 94% duration (Only for series with a next episode)
    if (duration > 0 && hasNextEpisode) {
      const progress = (currentTime / duration) * 100;
      if (progress >= 94) {
        setShowAutoNext((prev) => (!prev ? true : prev));
      } else if (progress < 91) { // Add some buffer to hide if user seeks back
        setShowAutoNext((prev) => (prev ? false : prev));
      }
    } else {
      setShowAutoNext((prev) => (prev ? false : prev));
    }
  }, [currentTime, duration, hasNextEpisode]);

  // Handle document fullscreen change events
  useEffect(() => {
    const handleFsChange = () => {
      const fsElement = document.fullscreenElement || (document as any).webkitFullscreenElement;
      const fs = !!fsElement;

      if (fs) {
        setIsFullscreen(true);
      } else {
        // On iOS (especially iPhone), we might be in "fake fullscreen" mode
        // which doesn't have a native fullscreen element.
        // We only auto-exit if the browser actually supports element-level fullscreen.
        const supportsElementFs = !!(
          document.documentElement.requestFullscreen ||
          (document.documentElement as any).webkitRequestFullscreen
        );

        if (supportsElementFs || !isIOS) {
          setIsFullscreen(false);
          if (isIOS) document.body.style.overflow = '';
        }
      }

      if (isMobile) {
        // For orientation, we follow the same logic
        const fsElement = document.fullscreenElement || (document as any).webkitFullscreenElement;
        const fs = !!fsElement;

        if (fs) {
          setIsForceLandscape(true);
        } else {
          const supportsElementFs = !!(
            document.documentElement.requestFullscreen ||
            (document.documentElement as any).webkitRequestFullscreen
          );
          if (supportsElementFs || !isIOS) {
            setIsForceLandscape(false);
          }
        }

        const screenObj = window.screen as any;
        if (fs) {
          if (screenObj && screenObj.orientation && typeof screenObj.orientation.lock === 'function') {
            screenObj.orientation.lock('landscape').catch((err: any) => {
              console.warn('[HlsVideoPlayer] Orientation lock to landscape failed:', err);
            });
          }
        } else {
          if (screenObj && screenObj.orientation && typeof screenObj.orientation.unlock === 'function') {
            try {
              screenObj.orientation.unlock();
            } catch (err) {
              console.warn('[HlsVideoPlayer] Orientation unlock failed:', err);
            }
          }
        }
      }
    };

    const handlePresentationModeChange = () => {
      const video = videoRef.current;
      if (!video) return;
      
      // @ts-ignore - webkitPresentationMode is iOS-specific
      if (video.webkitPresentationMode === 'fullscreen') {
        // If native iOS player option is checked, do not intercept native fullscreen
        if (useNativeApplePlayer) return;

        // Otherwise (default), exit native iOS fullscreen and force our fake one
        try {
          // @ts-ignore
          video.webkitExitFullscreen?.();
        } catch (err) {
          console.error('[HlsVideoPlayer] Error exiting native iOS fullscreen:', err);
        }
        // Ensure our custom fullscreen is active
        if (!isFullscreen) {
          setIsFullscreen(true);
          if (isMobile) {
            setIsForceLandscape(true);
          }
          document.body.style.overflow = 'hidden';
        }
      }
    };

    const handleBeginFullscreen = () => {
      setIsFullscreen(true);
    };

    const handleEndFullscreen = () => {
      setIsFullscreen(false);
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    
    // Listen to video element for native player events
    const video = videoRef.current;
    if (video) {
      // @ts-ignore
      video.addEventListener('webkitpresentationmodechanged', handlePresentationModeChange);
      video.addEventListener('webkitbeginfullscreen', handleBeginFullscreen);
      video.addEventListener('webkitendfullscreen', handleEndFullscreen);
    }

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      if (video) {
        // @ts-ignore
        video.removeEventListener('webkitpresentationmodechanged', handlePresentationModeChange);
        video.removeEventListener('webkitbeginfullscreen', handleBeginFullscreen);
        video.removeEventListener('webkitendfullscreen', handleEndFullscreen);
      }
    };
  }, [isMobile, useNativeApplePlayer, isFullscreen]);

  // Cleanup body overflow on unmount and handle iOS scroll lock
  useEffect(() => {
    // Only lock scroll for Fake Fullscreen (if useNativeApplePlayer is false)
    if (isFullscreen && isIOS && !useNativeApplePlayer) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `0px`;
      document.body.style.left = '0px';
      document.body.style.right = '0px';
      document.body.style.bottom = '0px';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.bottom = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.bottom = '';
    };
  }, [isFullscreen, isIOS, useNativeApplePlayer]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in inputs or textareas
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          handlePlayPause();
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
            triggerControlsTimeout();
          }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
            triggerControlsTimeout();
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (videoRef.current) {
            const nextVol = Math.min(1, videoRef.current.volume + 0.1);
            videoRef.current.volume = nextVol;
            setVolume(nextVol);
            setIsMuted(false);
            triggerControlsTimeout();
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (videoRef.current) {
            const nextVol = Math.max(0, videoRef.current.volume - 0.1);
            videoRef.current.volume = nextVol;
            setVolume(nextVol);
            setIsMuted(nextVol === 0);
            triggerControlsTimeout();
          }
          break;
        case 'KeyF':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'KeyM':
          e.preventDefault();
          handleToggleMute();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePlayPause, toggleFullscreen, handleToggleMute, triggerControlsTimeout]);

  // Touch Swipe & Double Tap Gestures
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    
    // Tọa độ tương đối để vẽ hiệu ứng UI
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    touchStartRef.current = {
      x,
      y,
      clientX: touch.clientX,
      clientY: touch.clientY,
      time: Date.now()
    };

    // Reset long press state
    isLongPressRef.current = false;
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }

    // Set up long press detection (500ms hold)
    longPressTimeoutRef.current = setTimeout(() => {
      if (touchStartRef.current && videoRef.current && isMobile) {
        isLongPressRef.current = true;
        const video = videoRef.current;

        // Set playback rate to 3x
        video.playbackRate = 3;
        setPlaybackRate(3);

        // Show feedback at touch position
        setLongPressFeedback({
          show: true,
          x: touchStartRef.current.x,
          y: touchStartRef.current.y
        });

        // Hide feedback after timeout
        setTimeout(() => setLongPressFeedback(null), 800);
      }
    }, 500);
  }, [isMobile, triggerControlsTimeout]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;

    // Clear long press timeout
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }

    if (!touchStartRef.current) return;
    const start = touchStartRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.changedTouches[0];
    
    // Tọa độ tương đối để vẽ hiệu ứng UI (nếu cần)
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    // Tính toán khoảng cách di chuyển dựa trên tọa độ tuyệt đối màn hình (clientY)
    // Để tránh việc element bị giật/shift (do thanh địa chỉ ẩn/hiện) làm thay đổi rect.top và gây sai số deltaY
    const deltaX = touch.clientX - start.clientX!;
    const deltaY = touch.clientY - start.clientY!;
    const duration = Date.now() - start.time;

    touchStartRef.current = null;

    // If it was a long press, reset playback rate to normal
    if (isLongPressRef.current) {
      e.preventDefault(); // Ngăn browser hiển thị menu hoặc bôi đen chữ
      isLongPressRef.current = false;
      if (videoRef.current) {
        videoRef.current.playbackRate = 1;
      }
      setPlaybackRate(1);
      return;
    }

    // Check for single tap vs double tap
    const MAX_TAP_DURATION = 350; // Tăng lên 350ms để chạm thoải mái hơn
    const MAX_TAP_MOVEMENT = 25; // Cho phép ngón tay xê dịch nhẹ 25px
    if (Math.abs(deltaX) < MAX_TAP_MOVEMENT && Math.abs(deltaY) < MAX_TAP_MOVEMENT && duration < MAX_TAP_DURATION) {
      e.preventDefault(); // Ngăn browser click nhầm ra ngoài hoặc bôi đen chữ (text selection pass-through)
      const now = Date.now();
      const lastTap = lastTapRef.current;

      // Khoảng cách giữa 2 lần kết thúc chạm (300ms) để nhận diện double tap
      if (lastTap && (now - lastTap.time) < 300) {
        // Double tap detected! - Clear single tap pending action
        if (singleTapTimeoutRef.current) {
          clearTimeout(singleTapTimeoutRef.current);
          singleTapTimeoutRef.current = null;
        }

        // Double tap: toggle fullscreen
        toggleFullscreen();
        lastTapRef.current = null;
      } else {
        // Potential single tap - wait to see if it's a double tap
        lastTapRef.current = { time: now, x, y };

        if (singleTapTimeoutRef.current) clearTimeout(singleTapTimeoutRef.current);
        singleTapTimeoutRef.current = setTimeout(() => {
          // Đọc showControls trực tiếp bằng functional update
          // Nếu controls đang ẨN  → hiện lên + bắt đầu timer 3.5s tự ẩn
          // Nếu controls đang HIỆN → ẩn ngay + hủy timer
          setShowControls((prev) => {
            if (!prev) {
              // Đang ẩn → hiện lên, schedule tự ẩn
              if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
              controlsTimeoutRef.current = setTimeout(() => {
                if (isPlayingRef.current && !isSettingsOpenRef.current) {
                  setShowControls(false);
                }
              }, 3500);
              return true;
            } else {
              // Đang hiện → ẩn đi, hủy timer
              if (controlsTimeoutRef.current) {
                clearTimeout(controlsTimeoutRef.current);
                controlsTimeoutRef.current = null;
              }
              return false;
            }
          });
          singleTapTimeoutRef.current = null;
        }, 300);
      }
    }
  }, [isMobile, toggleFullscreen]);

  // Accept saved progress
  const acceptResume = useCallback(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      const doSeek = () => {
        console.log('🎯 [Player] Seeking to saved time:', savedTime);
        video.play()
          .then(() => {
            setTimeout(() => {
              video.currentTime = savedTime;
              console.log('🎯 [Player] Set currentTime successfully:', video.currentTime);
            }, 100);
          })
          .catch(err => {
            console.log('Playback error, seeking anyway:', err);
            video.currentTime = savedTime;
          });
      };

      setIsPlaying(true);
      setHasPlayed(true);

      if (video.readyState >= 1) {
        doSeek();
      } else {
        const handleLoadedMetadata = () => {
          doSeek();
          video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
        video.addEventListener('loadedmetadata', handleLoadedMetadata);
        // Trigger play to start loading
        video.play().catch(err => console.log('Playback error:', err));
      }
    }
    setShowResumePrompt(false);
  }, [savedTime]);


  // Next episode overlay status
  const timeRemaining = duration - currentTime;

  const isPlayerRotated = isMobile && isFullscreen && (typeof window !== 'undefined' && window.innerHeight > window.innerWidth);

  return (
    <div
      ref={containerRef}
      style={{ 
        touchAction: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent'
      }}
      className={`hls-player-container ${!showControls && isPlaying ? 'cursor-none' : ''} ${isFullscreen && isIOS && !useNativeApplePlayer ? 'fixed inset-0 z-[9999] h-[100dvh] w-[100dvw] hls-player-fake-fullscreen' : 'relative w-full h-full'} ${!isMobile && isBilingualSidebarOpen ? '' : 'overflow-hidden'} select-none text-white ${isFullscreen
          ? (!isIOS ? 'h-[100dvh] w-[100dvw] bg-black' : 'bg-black')
          : 'bg-transparent'
        }`}
      onMouseMove={!isMobile ? triggerControlsTimeout : undefined}
      onMouseLeave={!isMobile ? () => isPlaying && !isSettingsOpen && !isServerDropdownOpen && !showEpisodePanel && setShowControls(false) : undefined}
      onTouchStart={isMobile ? handleTouchStart : undefined}
      onTouchEnd={isMobile ? handleTouchEnd : undefined}
      onDoubleClick={() => {
        // Double-click: toggle fullscreen (works on both desktop and mobile)
        toggleFullscreen();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={`flex flex-col gap-4 ${!isMobile && isBilingualSidebarOpen ? 'w-[calc(100%-436px)]' : 'w-full'} ${isFullscreen ? 'h-full' : ''} ${isMobile && isBilingualSidebarOpen ? 'flex-col-reverse' : ''}`}>
        <div className={`hls-player-inner relative w-full bg-black overflow-hidden ${isFullscreen ? 'h-full rounded-none' : 'aspect-video max-h-[85vh] rounded-md shadow-2xl'}`}>
        {/* Video Element */}
        <video
          ref={videoRef}
          crossOrigin="anonymous"
          className={`w-full h-full object-contain ${!showControls && isPlaying ? 'cursor-none' : 'cursor-pointer'}`}
          poster={posterUrl}
          preload="auto"
          playsInline
          webkit-playsinline="true"
          controls={false}
          onClick={!isMobile ? handlePlayPause : undefined}
          onPlay={() => {
            setIsPlaying(true);
            setHasPlayed(true);
          }}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsBuffering(true)}
          onSeeking={() => setIsBuffering(true)}
          onPlaying={() => setIsBuffering(false)}
          onSeeked={() => setIsBuffering(false)}
          onCanPlay={() => setIsBuffering(false)}
          onLoadStart={() => setIsBuffering(true)}
          onLoadedData={() => setIsBuffering(false)}
          onProgress={updateBuffered}
          onTimeUpdate={() => {
            if (videoRef.current) {
              const time = videoRef.current.currentTime;
              const dur = videoRef.current.duration || 0;
              setCurrentTime(time);
              setDuration(dur);
              updateBuffered();
              if (onTimeUpdate) onTimeUpdate(time, dur);
            }
          }}
          onDurationChange={() => {
            if (videoRef.current) setDuration(videoRef.current.duration || 0);
          }}
        />

        {/* Subtitle Loading Indicator */}
        {subtitleStatus !== 'off' && isLoadingSubtitle && (
          <div
            className="absolute left-0 right-0 z-[5] flex justify-center pointer-events-none transition-[bottom] duration-300"
            style={{
              bottom: showControls ? `calc(${subPosition}% + 64px)` : `${subPosition}%`
            }}
          >
            <div className="px-3 py-1 rounded-md bg-black/80 text-white text-sm flex items-center gap-2">
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Đang tải phụ đề...
            </div>
          </div>
        )}

        {/* Custom Subtitle Overlay */}
        {subtitleStatus !== 'off' && currentSubtitleText && !isLoadingSubtitle && (
          <div
            className="absolute left-0 right-0 z-[5] flex justify-center pointer-events-none transition-[bottom] duration-300 will-change-[bottom]"
            style={{
              bottom: showControls ? `calc(${subPosition}% + 64px)` : `${subPosition}%`
            }}
          >
            <div
              className="px-3 py-1 rounded-md text-center"
              style={{
                color: subColor,
                background: `rgba(0,0,0,${subBgOpacity / 100})`,
                fontFamily: subFont,
                fontWeight: subFont.includes('Arial Narrow') ? '700' : 'normal',
                fontSize: isMobile ? `${Math.max(12, subSize * 0.8)}px` : `${subSize}px`,
                lineHeight: '1.5',
                maxWidth: '85%',
                WebkitTextStroke: subEdge === 'stroke' ? '1.5px black' : 'unset',
                textShadow: subEdge === 'shadow' ? '0 1px 4px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)' : subEdge === 'stroke' ? '2px 2px 4px rgba(0,0,0,0.5)' : 'none',
                whiteSpace: 'pre-line',
                transform: 'translateZ(0)',
                willChange: 'contents',
              }}
            >
              {currentSubtitleText}
            </div>
          </div>
        )}

        {/* Loading/Buffering Spinner */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/45 z-[15] flex items-center justify-center pointer-events-none"
            >
              <svg
                className="animate-spin w-16 h-16 text-[#e50914]"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-20"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  className="opacity-80"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V2C6.477 2 2 6.477 2 12h2zm2 5.291A7.962 7.962 0 014 12H2c0 3.042 1.135 5.824 3 7.938l1-2.647z"
                />
              </svg>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Poster Backdrop Overlay (Before playback starts) */}
        {currentTime === 0 && !hasPlayed && posterUrl && (
          <img
            src={posterUrl}
            alt={title}
            className="absolute left-0 right-0 top-0 w-full object-cover z-10 pointer-events-none"
            style={{ height: isMobile ? '100%' : '115%' }}
          />
        )}

        {/* Mobile Interaction Layer (touch gestures) */}
        {isMobile && (
          <div
            className="absolute inset-0 z-10"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          />
        )}

        <AnimatePresence>
          {doubleTapFeedback?.show && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute z-40 pointer-events-none flex flex-col items-center justify-center"
              style={isPlayerRotated ? {
                top: '50%',
                left: doubleTapFeedback.side === 'left' ? '25%' : '75%',
                transform: 'translate(-50%, -50%)',
              } : {
                top: doubleTapFeedback.y - 40,
                left: doubleTapFeedback.side === 'left' ? '25%' : '75%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              {doubleTapFeedback.side === 'left' ? (
                <SeekBackward10Icon size={40} className="text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]" />
              ) : (
                <SeekForward10Icon size={40} className="text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]" />
              )}
            </motion.div>
          )}

          {/* Long Press Feedback (3x Speed) */}
          {longPressFeedback?.show && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute z-40 pointer-events-none bg-transparent px-4 py-2 flex items-center justify-center drop-shadow-lg"
              style={isPlayerRotated ? {
                top: '20%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              } : {
                top: longPressFeedback.y - 30,
                left: longPressFeedback.x,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <span className="text-xs font-black text-white">Tốc độ 3x</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        {hasError && (
          <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center z-50">
            <AlertTriangle className="w-12 h-12 text-red-500 mb-4 animate-bounce" />
            <h3 className="text-lg font-black tracking-wide mb-2 uppercase text-white">{errorMessage}</h3>
            <p className="text-zinc-500 text-xs max-w-md mb-6 leading-relaxed">
              Luồng phát video gặp sự cố. Bạn có thể thử chuyển qua sử dụng trình phát nhúng truyền thống (Iframe).
            </p>
            <div className="flex gap-4">
              {onSwitchToEmbed && (
                <button
                  onClick={onSwitchToEmbed}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full shadow-lg shadow-red-600/20 transition-all cursor-pointer"
                >
                  Chuyển sang nguồn Nhúng (Iframe)
                </button>
              )}
              <button
                onClick={() => {
                  setHasError(false);
                  if (videoRef.current) {
                    if (Hls.isSupported() && hlsRef.current) {
                      hlsRef.current.loadSource(m3u8Url);
                    } else {
                      videoRef.current.src = m3u8Url;
                    }
                    videoRef.current.load();
                  }
                }}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full transition-all cursor-pointer border border-white/10"
              >
                Thử lại
              </button>
            </div>
          </div>
        )}

        {/* Resume Watch Progress Overlay */}
        <AnimatePresence>
          {showResumePrompt && !hasError && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-20 left-4 z-40 bg-zinc-950/90 border border-white/10 p-4 rounded-xl flex flex-col gap-3 max-w-[280px] shadow-2xl backdrop-blur-md"
            >
              <div className="text-left">
                <h4 className="text-xs font-black uppercase tracking-wider text-white">Xem tiếp?</h4>
                <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
                  Bạn đã xem đến <strong className="text-white">{formatTime(savedTime)}</strong> trước đó. Tiếp tục từ điểm này?
                </p>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowResumePrompt(false)}
                  className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[9px] font-black uppercase tracking-wider cursor-pointer"
                >
                  Bỏ qua
                </button>
                <button
                  onClick={acceptResume}
                  className="px-3 py-1.5 rounded bg-white hover:bg-zinc-200 text-black text-[9px] font-black uppercase tracking-wider cursor-pointer"
                >
                  Đồng ý
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Netflix-style Pause Screen (Dim background, Info on left) */}
        <AnimatePresence>
          {!isPlaying && hasPlayed && !isMobile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-black/75 z-10 flex flex-col justify-end pb-[8%] sm:pb-[10%] lg:pb-[12%] pl-6 sm:pl-10 md:pl-16 lg:pl-20 pr-8 pointer-events-none select-none"
            >
              <div className="flex flex-col items-start max-w-[90%] sm:max-w-[80%] lg:max-w-[60%] animate-in fade-in slide-in-from-left-8 duration-[400ms] ease-out">
                {/* Row 1: Logo or Fallback Title */}
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={title}
                    className="max-w-[180px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[400px] max-h-[60px] sm:max-h-[80px] md:max-h-[110px] lg:max-h-[150px] object-contain mb-2 sm:mb-4 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white mb-1 sm:mb-2 drop-shadow-[0_8px_24px_rgba(0,0,0,0.85)] tracking-tight leading-tight uppercase line-clamp-2">{title}</h2>
                )}

                {/* Row 2: Original Title */}
                {originalTitle && originalTitle !== title && (
                  <div className="text-sm sm:text-base md:text-lg lg:text-2xl font-medium text-zinc-400 mb-1 sm:mb-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] leading-tight line-clamp-2">{originalTitle}</div>
                )}

                {/* Row 3: Movie/Episode Info */}
                <div className="text-xs sm:text-sm md:text-base lg:text-lg font-medium text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] truncate w-full mb-1">
                  {mediaType === 'movie' || mediaType === 'single' || !mediaType ? (
                    [
                      releaseYear,
                      movieDuration ? `${movieDuration} phút` : null,
                      rating ? `⭐ ${rating}` : null
                    ].filter(Boolean).join(' · ')
                  ) : (
                    [
                      serverDisplayName?.includes('Mùa') || serverDisplayName?.includes('Phần') || serverDisplayName?.includes('Season') ? serverDisplayName : null,
                      `Tập ${episodeNumber || 1}`,
                      movieDuration ? `${movieDuration} phút` : null
                    ].filter(Boolean).join(' · ')
                  )}
                </div>

                {/* Row 3.5: Episode Title */}
                {mediaType !== 'movie' && mediaType !== 'single' && episodeName && episodeName.replace(new RegExp(`^Tập ${episodeNumber || 1}( - )?`), '').trim() && (
                  <div className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] truncate w-full mb-1 sm:mb-3">
                    {episodeName.replace(new RegExp(`^Tập ${episodeNumber || 1}( - )?`), '').trim()}
                  </div>
                )}

                {/* Row 4: Description */}
                {description && (
                  <div className="text-[10px] sm:text-xs md:text-sm lg:text-base font-normal text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] line-clamp-2 sm:line-clamp-3 lg:line-clamp-4 leading-relaxed mt-1 sm:mt-2 max-w-[100%] sm:max-w-[95%] lg:max-w-[85%]">
                    {description}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Center Controls Overlay (Seek Back, Play/Pause, Seek Forward) */}
        <AnimatePresence>
          {isMobile && showControls && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-auto flex items-center justify-center select-none ${isFullscreen ? 'top-1/2' : 'top-[43%]'} ${(!isFullscreen || isPlayerRotated) ? 'gap-4' : 'gap-14'}`}
              onTouchStart={handleControlInteraction}
              onTouchEnd={handleControlInteraction}
              onClick={handleControlInteraction}
              onDoubleClick={handleControlInteraction}
            >
              {/* Rewind Button */}
              <motion.button
                whileTap={{ scale: 0.85 }}
                className="p-3 active:scale-95 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  seekBackward10();
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  seekBackward10();
                }}
              >
                <SeekBackward10Icon size={36} className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]" />
              </motion.button>

              {/* Play / Pause Button */}
              <motion.button
                whileTap={{ scale: 0.85 }}
                className="p-4 active:scale-90 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayPause();
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePlayPause();
                }}
              >
                {isPlaying ? (
                  <PauseIcon size={52} className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]" />
                ) : (
                  <PlayIcon size={52} className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]" />
                )}
              </motion.button>

              {/* Fast Forward Button */}
              <motion.button
                whileTap={{ scale: 0.85 }}
                className="p-3 active:scale-95 text-white active:opacity-75 transition-all cursor-pointer flex items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  seekForward10();
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  seekForward10();
                }}
              >
                <SeekForward10Icon size={36} className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls Overlay */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 transition-opacity duration-300 z-20 flex flex-col justify-between pointer-events-none ${showControls ? 'opacity-100' : 'opacity-0'
            }`}
        >
          {/* Top Header with subtle overlay */}
          <div
            className={`relative px-4 pt-4 pb-3 mb-4 ${showControls ? 'pointer-events-auto' : 'pointer-events-none'}`}
            style={{ paddingTop: isFullscreen ? 'calc(16px + env(safe-area-inset-top))' : '16px' }}
            onTouchStart={handleControlInteraction}
            onTouchEnd={handleControlInteraction}
            onClick={handleControlInteraction}
            onDoubleClick={handleControlInteraction}
          >
            {/* Dark gradient band */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pointer-events-none" />

            <div className="relative flex items-center justify-between w-full">
              {/* Left Group: Back Button + Title/Episode */}
              <div className="flex items-center gap-1">
                {/* Back button - only visible on mobile when not fullscreen */}
                {isMobile && !isFullscreen && (
                  <NavigationLink
                    href={`/movies/${movieId}`}
                    className="p-2 -ml-2 text-white/90 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </NavigationLink>
                )}
                
                <div className={`flex flex-col gap-0.5 ${isMobile && !isFullscreen ? 'pl-1' : 'pl-3'}`}>
                  {/* Removed title and episode as requested */}
                </div>
              </div>

              {/* Episode List Toggle Button - Visible on mobile fullscreen and desktop */}
              {episodes.length > 0 && (!isMobile || isFullscreen) && (
                <PhePhimTooltip text="Danh sách các tập phim" position="bottom" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                  <button
                    onClick={() => setShowEpisodePanel(p => !p)}
                    className={`flex items-center gap-1.5 transition-colors duration-200 cursor-pointer pr-3 ${showEpisodePanel ? 'text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                  >
                    <EpisodeListIcon size={isMobile ? 32 : 44} strokeWidth={1} className="phephim-icon" />
                    <span className="text-xs md:text-sm font-semibold tracking-wide transition-colors duration-[250ms] hidden md:inline">Danh sách tập</span>
                  </button>
                </PhePhimTooltip>
              )}
            </div>
          </div>

          {/* Bottom Control Bar */}
          <div
            className={`flex flex-col gap-3 w-full mt-auto px-4 pb-4 ${(!isFullscreen && !isMobile) ? 'mb-0' : ''
              } ${showControls ? 'pointer-events-auto' : 'pointer-events-none'}`}
            style={{ paddingBottom: isFullscreen ? 'calc(16px + env(safe-area-inset-bottom))' : '16px' }}
            onTouchStart={handleControlInteraction}
            onTouchEnd={handleControlInteraction}
            onClick={handleControlInteraction}
            onDoubleClick={handleControlInteraction}
          >
            {/* Progress Bar & Time */}
            <div className="flex items-center gap-3 w-full">
              <span className="text-xs md:text-[13px] font-bold tabular-nums text-zinc-300">{formatTime(currentTime)}</span>
              <div
                className="relative flex-1 group/slider h-5 flex items-center cursor-pointer"
                onMouseMove={handleTimelineMouseMove}
                onMouseLeave={handleTimelineMouseLeave}
              >
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-red-600 outline-none transition-all focus:outline-none focus:ring-0"
                  style={{
                    background: (() => {
                      const playedPercent = duration ? (currentTime / duration) * 100 : 0;
                      const bufferedPercent = duration ? Math.max(playedPercent, (bufferedEnd / duration) * 100) : 0;
                      return `linear-gradient(to right, 
                        #dc2626 0%, 
                        #dc2626 ${playedPercent}%, 
                        rgba(255, 255, 255, 0.4) ${playedPercent}%, 
                        rgba(255, 255, 255, 0.4) ${bufferedPercent}%, 
                        rgba(255, 255, 255, 0.15) ${bufferedPercent}%, 
                        rgba(255, 255, 255, 0.15) 100%)`;
                    })()
                  }}
                />

                {/* Tooltip */}
                {hoverTime !== null && duration > 0 && !isMobile && (
                  <div
                    className="absolute bottom-6 z-30 pointer-events-none flex flex-col items-center -translate-x-1/2"
                    style={{ left: `${hoverPosition}%` }}
                  >
                    <div className="bg-white text-black text-[10px] font-black px-2 py-1.5 rounded shadow-xl leading-none whitespace-nowrap">
                      {formatTime(hoverTime)}
                    </div>
                    {/* Arrow pointing down */}
                    <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[4px] border-l-transparent border-r-transparent border-t-white mt-[-1px]" />
                  </div>
                )}
              </div>
              <span className="text-xs md:text-[13px] font-bold tabular-nums text-zinc-300">{formatTime(duration)}</span>
            </div>

            {/* Buttons Row */}
            <div className="flex items-center justify-between w-full">
              <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'}`}>
                {/* Previous Episode */}
                {onPrevEpisode && hasPrevEpisode && (
                  <PhePhimTooltip text="Tập trước" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={onPrevEpisode}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    >
                      <PrevEpisodeIcon size={isMobile ? 24 : 32} strokeWidth={2} />
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Play / Pause - Desktop Only */}
                {!isMobile && (
                  <PhePhimTooltip text={isPlaying ? "Tạm dừng" : "Phát phim"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={handlePlayPause}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    >
                      {isPlaying ? <PauseIcon size={48} strokeWidth={1.5} /> : <PlayIcon size={48} strokeWidth={1.5} />}
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Next Episode */}
                {onNextEpisode && hasNextEpisode && (
                  <PhePhimTooltip text="Tập tiếp theo" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={onNextEpisode}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    >
                      <NextEpisodeIcon size={isMobile ? 24 : 32} strokeWidth={2} />
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Seek Backward 10s - Desktop Only */}
                {!isMobile && (
                  <PhePhimTooltip text="Lùi 10 giây" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={seekBackward10}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    >
                      <SeekBackward10Icon size={32} strokeWidth={2} />
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Seek Forward 10s - Desktop Only */}
                {!isMobile && (
                  <PhePhimTooltip text="Tới 10 giây" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={seekForward10}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    >
                      <SeekForward10Icon size={32} strokeWidth={2} />
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Volume Control - Only show on desktop, always hidden on mobile */}
                {!isMobile && (
                  <div className="flex items-center gap-2">
                    <PhePhimTooltip text={isMuted || volume === 0 ? "Bật âm thanh" : "Tắt tiếng"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                      <button
                        onClick={handleToggleMute}
                        className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      >
                        {isMuted || volume === 0 ? <VolumeMuteIcon size={32} strokeWidth={2} /> : <VolumeUpIcon size={32} strokeWidth={2} />}
                      </button>
                    </PhePhimTooltip>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white transition-all outline-none"
                      style={{
                        background: `linear-gradient(to right, white 0%, white ${isMuted ? 0 : volume * 100
                          }%, rgba(255, 255, 255, 0.2) ${isMuted ? 0 : volume * 100
                          }%, rgba(255, 255, 255, 0.2) 100%)`,
                      }}
                    />
                  </div>
                )}
              </div>

              <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'} relative`}>
                {/* Server Selection - Desktop Only */}
                {servers && servers.length > 0 && onServerSelect && !isMobile && (
                  <div className="relative">
                    <PhePhimTooltip text="Đổi Server" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsServerDropdownOpen(!isServerDropdownOpen);
                        }}
                        className={`text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center justify-center p-1 ${isServerDropdownOpen ? 'text-white bg-white/10 rounded-full' : ''}`}
                      >
                        <Mic size={32} strokeWidth={2} />
                      </button>
                    </PhePhimTooltip>

                    <AnimatePresence>
                      {isServerDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 5 }}
                          className="absolute bottom-full mb-2 right-0 bg-black/40 border border-white/10 rounded-xl p-3 shadow-2xl z-30 min-w-[150px] max-h-[200px] overflow-y-auto backdrop-blur-xl flex flex-col gap-1.5 custom-scrollbar"
                          onClick={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          onTouchEnd={(e) => e.stopPropagation()}
                        >
                          {servers.map((srv) => {
                            const isActive = serverName === srv.id;
                            return (
                              <button
                                key={srv.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const video = videoRef.current;
                                  if (video && video.currentTime > 0) {
                                    preservedTimeRef.current = video.currentTime;
                                    wasPlayingRef.current = !video.paused;
                                  }
                                  onServerSelect(srv.id);
                                  setIsServerDropdownOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-2 py-1.5 text-left rounded text-[10px] font-bold transition-all cursor-pointer ${isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                                  }`}
                              >
                                <span>{formatServerName(srv.name)}</span>
                                {isActive && <Check size={14} strokeWidth={3} className="text-yellow-500" />}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Picture-in-Picture - Desktop Only */}
                {!isMobile && (
                  <PhePhimTooltip text="Hình trong hình (PiP)" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={togglePip}
                      className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <PipIcon size={32} strokeWidth={2} />
                    </button>
                  </PhePhimTooltip>
                )}

                {/* Settings Trigger & Dropdown Group */}
                <div className="relative">
                  <PhePhimTooltip text="Cài đặt" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsSettingsOpen(!isSettingsOpen);
                      }}
                      className={`text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center justify-center p-1 gap-1 ${isSettingsOpen ? 'text-white bg-white/10 rounded-full' : ''}`}
                    >
                      <SettingsIcon size={isMobile ? 24 : 32} strokeWidth={2} />
                      {!isMobile && <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Auto</span>}
                    </button>
                  </PhePhimTooltip>

                  {/* Settings Dropdown (Desktop Only) */}
                  <AnimatePresence>
                    {isSettingsOpen && !isMobile && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 5 }}
                        className={`absolute bottom-full mb-2 right-0 bg-black/60 border border-white/5 rounded-md p-2 shadow-2xl z-30 ${settingsView === 'subtitle' || settingsView === 'subtitle-style' ? 'w-[420px]' : 'w-[300px]'} backdrop-blur-xl flex flex-col overflow-hidden transition-all duration-300`}
                        onClick={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        onTouchEnd={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                      >
                        <AnimatePresence mode="wait">
                          {settingsView === 'main' ? (
                            <motion.div
                              key="main"
                              initial={{ x: -10, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: -10, opacity: 0 }}
                              transition={{ duration: 0.15 }}
                              className="flex flex-col"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSettingsView('subtitle');
                                }}
                                className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                              >
                                <div className="flex items-center gap-3">
                                  <Subtitles size={16} />
                                  <span>Phụ đề</span>
                                </div>
                                <div className="flex items-center gap-1 text-zinc-400">
                                  <span>{subtitleStatus === 'off' ? 'Tắt' : subtitleStatus === 'local' ? 'Sub tải lên' : (dbSubtitles.find(s => s.id === subtitleStatus)?.label || dbSubtitles.find(s => s.id === subtitleStatus)?.language || 'Tiếng Anh')}</span>
                                  <ChevronRight size={16} />
                                </div>
                              </button>
                              
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSettingsView('speed');
                                }}
                                className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                              >
                                <div className="flex items-center gap-3">
                                  <Gauge size={16} className="text-zinc-400" />
                                  <span>Tốc độ phát</span>
                                </div>
                                <div className="flex items-center gap-1 text-zinc-400">
                                  <span>{playbackRate === 1.0 ? 'Chuẩn' : `${playbackRate}x`}</span>
                                  <ChevronRight size={16} />
                                </div>
                              </button>
                            </motion.div>
                          ) : settingsView === 'speed' ? (
                            <motion.div
                              key="speed"
                              initial={{ x: 10, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: 10, opacity: 0 }}
                              transition={{ duration: 0.15 }}
                              className="flex flex-col pb-2"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSettingsView('main');
                                }}
                                className="w-full flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/10 text-left rounded-t-xl text-sm font-black transition-all cursor-pointer text-white hover:bg-white/5"
                              >
                                <ChevronLeft size={18} strokeWidth={3} />
                                <span>Tốc độ phát</span>
                              </button>

                              {/* Current Speed Text */}
                              <div className="text-center font-bold text-lg text-white mb-4">
                                {playbackRate.toFixed(2)}x
                              </div>

                              {/* Slider Row */}
                              <div className="flex items-center gap-4 px-4 mb-6">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeedChange(Math.max(0.25, playbackRate - 0.05));
                                  }}
                                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-2xl shrink-0 transition-colors cursor-pointer"
                                >
                                  -
                                </button>
                                
                                <input
                                  type="range"
                                  min="0.25"
                                  max="3"
                                  step="0.05"
                                  value={playbackRate}
                                  onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                                  className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none transition-all focus:outline-none focus:ring-0"
                                  onClick={(e) => e.stopPropagation()}
                                  onTouchStart={(e) => e.stopPropagation()}
                                />

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeedChange(Math.min(3.0, playbackRate + 0.05));
                                  }}
                                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xl shrink-0 transition-colors cursor-pointer"
                                >
                                  +
                                </button>
                              </div>

                              {/* Quick Pills */}
                              <div className="flex items-start justify-center gap-2 px-2">
                                {[1.0, 1.25, 1.5, 2.0, 3.0].map((rate) => (
                                  <div key={rate} className="flex flex-col items-center gap-1">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSpeedChange(rate);
                                      }}
                                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                                        playbackRate === rate ? 'bg-white/20 text-white' : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                                      } flex items-center gap-1 cursor-pointer`}
                                    >
                                      {rate === 3.0 && (
                                        <span className="bg-red-600 text-white text-[8px] px-1 rounded font-black">P</span>
                                      )}
                                      {rate.toString().replace('.', ',')}
                                    </button>
                                    {rate === 1.0 && (
                                      <span className="text-[10px] text-zinc-400 font-medium">Chuẩn</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          ) : (settingsView === 'subtitle' || settingsView === 'subtitle-style') ? (
                            <motion.div
                              key="subtitle-container"
                              initial={{ x: 10, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: 10, opacity: 0 }}
                              transition={{ duration: 0.15 }}
                              className="flex flex-col pb-2"
                            >
                              <div className="flex items-center justify-between px-4 py-3 mb-2 border-b border-white/10">
                                <div className="flex items-center gap-2">
                                  <button onClick={(e) => { e.stopPropagation(); setSettingsView('main'); }} className="flex items-center gap-1 text-sm font-black text-white hover:text-yellow-400 transition-colors cursor-pointer">
                                    <ChevronLeft size={18} strokeWidth={3} /> Phụ đề
                                  </button>
                                </div>
                                <div className="flex items-center gap-1 bg-transparent rounded-full p-1 border border-white/50">
                                  <button onClick={(e) => { e.stopPropagation(); if(subtitleStatus === 'off') setSubtitleStatus(dbSubtitles[0]?.id || 'local'); }} className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${subtitleStatus !== 'off' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'}`}>Bật</button>
                                  <button onClick={(e) => { e.stopPropagation(); setIsBilingualSidebarOpen(!isBilingualSidebarOpen); setIsSettingsOpen(false); }} className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${isBilingualSidebarOpen ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'}`}>Song ngữ</button>
                                  <button onClick={(e) => { e.stopPropagation(); setSubtitleStatus('off'); }} className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${subtitleStatus === 'off' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'}`}>Tắt</button>
                                  <button onClick={(e) => { e.stopPropagation(); setSettingsView(settingsView === 'subtitle' ? 'subtitle-style' : 'subtitle'); }} className={`w-6 h-6 ml-1 flex items-center justify-center rounded-full transition-colors cursor-pointer border ${settingsView === 'subtitle-style' ? 'bg-transparent border-white text-white' : 'border-transparent text-white hover:border-white/50'}`}>
                                    <Settings size={12} />
                                  </button>
                                </div>
                              </div>

                              <div className="flex flex-col md:flex-row gap-4 p-4 max-h-[350px] overflow-y-auto custom-scrollbar">
                                {settingsView === 'subtitle' ? (
                                  <>
                                    <div className="flex-1 flex flex-col gap-2">
                                      <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Phụ đề 1</div>
                                      <div className="bg-transparent rounded-xl border border-white/50 p-1 flex flex-col gap-0.5">
                                        <input type="file" ref={subtitleInputRef} accept=".vtt,.srt" className="hidden" onChange={handleLocalSubtitleUpload} />
                                        {dbSubtitles.map((sub) => (
                                          <button
                                            key={sub.id}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSubtitleStatus(sub.id);
                                            }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold transition-all cursor-pointer ${subtitleStatus === sub.id ? 'bg-white/20 text-white shadow-sm' : 'text-white hover:bg-white/10 border border-transparent'}`}
                                          >
                                            <span>{sub.label || sub.language}</span>
                                            {subtitleStatus === sub.id && <Check size={14} strokeWidth={3} />}
                                          </button>
                                        ))}
                                        {localSubtitleUrl && (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSubtitleStatus('local');
                                            }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold transition-all cursor-pointer ${subtitleStatus === 'local' ? 'bg-white/20 text-white shadow-sm' : 'text-white hover:bg-white/10 border border-transparent'}`}
                                          >
                                            <span>Tệp tải lên</span>
                                            {subtitleStatus === 'local' && <Check size={14} strokeWidth={3} />}
                                          </button>
                                        )}
                                        {dbSubtitles.length === 0 && !localSubtitleUrl && (
                                           <div className="w-full text-center py-4 text-xs text-zinc-500 font-bold">Chưa có bản dịch nào</div>
                                        )}
                                      </div>
                                      <button onClick={(e) => { e.stopPropagation(); subtitleInputRef.current?.click(); }} className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-2 text-center rounded-lg text-xs font-bold transition-all cursor-pointer bg-transparent border border-white/50 text-white hover:bg-white/20">
                                        <Upload size={14} /> Tải Sub lên
                                      </button>
                                    </div>
                                    <div className="flex-1 flex flex-col gap-2 border-l border-white/10 pl-4">
                                      <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Phụ đề 2 (Song ngữ)</div>
                                      <div className="bg-transparent rounded-xl border border-white/50 p-1 flex flex-col gap-0.5 opacity-50 pointer-events-none">
                                        {dbSubtitles.map((sub) => (
                                          <button
                                            key={sub.id}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold transition-all text-white`}
                                          >
                                            <span>{sub.label || sub.language}</span>
                                          </button>
                                        ))}
                                        {dbSubtitles.length === 0 && (
                                           <div className="w-full text-center py-4 text-xs text-zinc-500 font-bold">Chưa có bản dịch nào</div>
                                        )}
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <div className="w-full flex flex-col gap-4">
                                    <div className="flex gap-4">
                                      <div className="flex-1">
                                        <div className="text-[10px] text-zinc-500 mb-1.5 font-semibold tracking-wide">Màu chữ</div>
                                        <div className="flex gap-2">
                                          {['white', 'black', 'yellow', '#00e5ff', '#ff0055'].map(c => (
                                            <button key={c} onClick={(e)=>{e.stopPropagation();setSubColor(c);}} className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${subColor === c ? 'border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]' : 'border-white/20'}`} style={{backgroundColor: c}}>
                                              {subColor === c && <Check size={14} className={c === 'white' || c === 'yellow' || c === '#00e5ff' ? 'text-black' : 'text-white'} />}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                      <div className="flex-1">
                                        <div className="text-[10px] text-zinc-500 mb-1 font-semibold tracking-wide">Font</div>
                                        <SettingsSelect
                                          value={subFont}
                                          onChange={setSubFont}
                                          options={[
                                            { value: 'sans-serif', label: 'Mặc định' },
                                            { value: 'serif', label: 'Có chân' },
                                            { value: '"Oswald", "Roboto Condensed", "Arial Narrow", sans-serif', label: 'Nét đậm' }
                                          ]}
                                        />
                                      </div>
                                    </div>

                                    <div className="flex gap-4">
                                      <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                          <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">Nền</div>
                                        </div>
                                        <div className="flex gap-2">
                                          {[
                                            { l: 'Mờ', v: 65 },
                                            { l: 'Đậm', v: 95 },
                                            { l: 'Tắt', v: 0 }
                                          ].map(bg => (
                                            <button key={bg.v} onClick={(e)=>{e.stopPropagation();setSubBgOpacity(bg.v);}} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${subBgOpacity === bg.v ? 'bg-white text-black border-white' : 'bg-transparent border-white/50 text-white hover:bg-white/10'}`}>
                                              {bg.l}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                      <div className="flex-1">
                                        <div className="text-[10px] text-zinc-500 mb-1 font-semibold tracking-wide">Viền</div>
                                        <SettingsSelect
                                          value={subEdge}
                                          onChange={setSubEdge}
                                          options={[
                                            { value: 'shadow', label: 'Đổ bóng' },
                                            { value: 'stroke', label: 'Viền cứng' },
                                            { value: 'none', label: 'Không' }
                                          ]}
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <div className="flex justify-between items-center mb-1">
                                        <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">Cỡ chữ chính</div>
                                        <div className="text-[10px] font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{subSize}px</div>
                                      </div>
                                      <input
                                        type="range" min="12" max="54" step="1" value={subSize} onChange={(e) => setSubSize(parseInt(e.target.value))} onClick={(e) => e.stopPropagation()} className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none"
                                      />
                                    </div>

                                    <div>
                                      <div className="flex justify-between items-center mb-1">
                                        <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">Vị trí dòng</div>
                                        <div className="text-[10px] font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{subPosition}%</div>
                                      </div>
                                      <input
                                        type="range" min="-20" max="80" step="1" value={subPosition} onChange={(e) => setSubPosition(parseInt(e.target.value))} onClick={(e) => e.stopPropagation()} className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Fullscreen */}
                <PhePhimTooltip text={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                  <button
                    onClick={toggleFullscreen}
                    className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {isFullscreen ? <ExitFullscreenIcon size={isMobile ? 24 : 32} strokeWidth={2} /> : <FullscreenIcon size={isMobile ? 24 : 32} strokeWidth={2} />}
                  </button>
                </PhePhimTooltip>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Action Buttons (Skip Intro & Auto Next Episode) */}
        <div className={`absolute transition-all duration-300 z-40 ${isMobile && !isFullscreen
            ? `right-4 ${showControls ? 'bottom-20' : 'bottom-6'}`
            : `right-8 ${showControls ? 'bottom-28' : 'bottom-8'}`
          }`}>
          {/* HLS Stream Ad Skip Button */}
          <SkipIntroButton
            isVisible={isAdActive}
            label="Bỏ qua quảng cáo"
            onAction={handleSkipAd}
            isMobile={isMobile}
            isFullscreen={isFullscreen}
            isPlaying={isPlaying}
            duration={5}
            className="relative !bottom-0 !right-0 mb-2"
          />


          {/* Auto Next Episode Button */}
          <SkipIntroButton
            isVisible={showAutoNext}
            label="Tập tiếp theo"
            onAction={() => {
              if (onNextEpisode) onNextEpisode();
            }}
            isMobile={isMobile}
            isFullscreen={isFullscreen}
            isPlaying={isPlaying}
            duration={5}
            className="relative !bottom-0 !right-0"
          />
        </div>

        {/* Episode List Side Panel */}
        <AnimatePresence>
          {showEpisodePanel && episodes.length > 0 && (
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="absolute top-0 right-0 bottom-0 z-50 w-80 md:w-[350px] flex flex-col bg-zinc-950/95 backdrop-blur-md border-l border-white/10 shadow-2xl pointer-events-auto"
              onTouchStart={handleControlInteraction}
              onTouchEnd={handleControlInteraction}
              onClick={handleControlInteraction}
            >
              {/* Panel Header */}
              <div className="flex flex-col gap-2 px-4 py-4 border-b border-white/10 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-white truncate max-w-[240px] leading-tight">{title}</span>
                  <button
                    onClick={() => setShowEpisodePanel(false)}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer shrink-0"
                  >
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Active episode status */}
                <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-zinc-400">
                  <span className="text-[#e2b659] font-bold uppercase tracking-wider text-[10px]">Đang phát</span>
                  <span className="text-zinc-600">•</span>
                  <span>Tập {episodes.find(e => e.id === episodeId)?.number || 1}</span>
                </div>
              </div>

              {/* Episode List */}
              <div ref={panelScrollContainerRef} className="flex-1 overflow-y-auto py-2 space-y-1">
                {episodes.map(ep => {
                  const isActive = ep.id === episodeId;
                  const thumb = ep.posterUrl || moviePosterUrl;
                  return (
                    <button
                      key={ep.id}
                      ref={isActive ? activeEpisodeRef : null}
                      onClick={() => {
                        onEpisodeSelect?.(ep.id);
                        setShowEpisodePanel(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-3 text-left transition-all cursor-pointer group ${isActive
                          ? 'bg-white/5'
                          : 'hover:bg-white/5'
                        }`}
                    >
                      {/* Thumbnail - Enlarged to w-28 h-[63px] (16:9 ratio) */}
                      <div className={`relative shrink-0 w-28 h-[63px] rounded-lg overflow-hidden border-2 transition-all ${isActive ? 'border-[#e2b659] shadow-[0_0_12px_rgba(226,182,89,0.25)]' : 'border-zinc-800 group-hover:border-zinc-700'
                        }`}>
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={`Tập ${ep.number}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-zinc-600">
                              <polygon points="5,3 19,12 5,21" fill="currentColor" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Episode info */}
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-semibold truncate leading-tight transition-colors ${isActive ? 'text-[#e2b659] font-bold' : 'text-zinc-300 group-hover:text-white'
                          }`}>
                          Tập {ep.number}
                        </div>
                        {ep.name && ep.name !== `Tập ${ep.number}` && (
                          <div className="text-xs text-zinc-500 group-hover:text-zinc-400 truncate leading-tight mt-1">
                            {ep.name}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      {/* Mobile Settings Modal Overlay with Backdrop (Placed inside forced-landscape-content so it rotates in landscape) */}
      <AnimatePresence>
        {isSettingsOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4 pointer-events-auto"
            onClick={() => setIsSettingsOpen(false)}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-zinc-950/95 border border-white/10 rounded-3xl p-5 shadow-2xl w-full max-w-[300px] landscape:max-w-[540px] flex flex-col landscape:flex-row gap-4 landscape:gap-6 text-white max-h-[90%] overflow-y-auto custom-scrollbar"
              onTouchStart={handleControlInteraction}
              onTouchEnd={handleControlInteraction}
              onClick={handleControlInteraction}
            >
              {/* Left Column in Landscape, or Top in Portrait */}
              <div className="flex-1 flex flex-col gap-4">
                {/* Server Selection Section */}
                {servers && servers.length > 0 && onServerSelect && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                      <Mic size={12} /> Server / Nguồn phát
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {servers.map((srv) => {
                        const isActive = serverName === srv.id;
                        return (
                          <button
                            key={srv.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              const video = videoRef.current;
                              if (video && video.currentTime > 0) {
                                preservedTimeRef.current = video.currentTime;
                                wasPlayingRef.current = !video.paused;
                              }
                              onServerSelect(srv.id);
                              setIsSettingsOpen(false);
                            }}
                            className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              isActive
                                ? 'bg-white text-black shadow-lg'
                                : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            <span className="truncate">{formatServerName(srv.name)}</span>
                            {isActive && <Check size={10} strokeWidth={3} className="text-black shrink-0 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column in Landscape, or Bottom in Portrait */}
              <div className="flex-1 flex flex-col gap-4 landscape:border-l landscape:border-white/10 landscape:pl-6 justify-between">
                {/* Playback Speed Section */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    ⏱️ Tốc độ phát
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => {
                      const isActive = playbackRate === rate;
                      return (
                        <button
                          key={rate}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSpeedChange(rate);
                            setIsSettingsOpen(false);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-center text-[10px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-black shadow-lg'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {rate === 1.0 ? 'Chuẩn' : `${rate}x`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PiP Trigger Section */}
                <div className="flex flex-col gap-3 border-t border-white/10 pt-3 landscape:border-t-0 landscape:pt-0">
                  {/* Native iOS Player Toggle */}
                  {isIOS && (
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                        🍎 Trình phát Apple (Native)
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextVal = !useNativeApplePlayer;
                          setUseNativeApplePlayer(nextVal);
                          localStorage.setItem('phephim_use_native_apple_player', nextVal.toString());
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          useNativeApplePlayer ? 'bg-[#e50914]' : 'bg-white/10'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            useNativeApplePlayer ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePip();
                      setIsSettingsOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 active:bg-white/20 text-white py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer border border-white/10"
                  >
                    <PipIcon size={14} />
                    <span>Hình trong hình (PiP)</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    {!isFullscreen && children}
  </div>
    {isMobile ? (
      isBilingualSidebarOpen && (
        <div className="bg-black/80 backdrop-blur-xl border-t border-white/5 w-full h-[60vh] flex-shrink-0 overflow-hidden">
          <BilingualTimelineSidebar 
            isOpen={true} 
            onClose={() => setIsBilingualSidebarOpen(false)} 
            currentTime={currentTime} 
            adOffset={currentAdOffsetRef.current} 
            isAdActive={isAdActive}
            onSeek={handleCueClick}
            dbSubtitles={dbSubtitles}
          />
        </div>
      )
    ) : (
      <BilingualTimelineSidebar 
        isOpen={isBilingualSidebarOpen} 
        onClose={() => setIsBilingualSidebarOpen(false)} 
        currentTime={currentTime} 
        adOffset={currentAdOffsetRef.current} 
        isAdActive={isAdActive}
        onSeek={handleCueClick}
        dbSubtitles={dbSubtitles}
      />
    )}
  </div>
);
}


