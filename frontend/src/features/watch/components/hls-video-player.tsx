'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  SeekBackward10Icon, SeekForward10Icon
} from '@/shared/components/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipIntroButton } from './skip-intro-button';
import { useSkipIntro } from './player/hooks/use-skip-intro';
import { SkipIntroOverlay } from './skip-intro-overlay';
import { useAuth } from '@/features/auth';
import { useHlsPlayer } from './player/hooks/use-hls-player';
import { useWatchTracking } from './player/hooks/use-watch-tracking';
import { useKeyboardControls } from './player/hooks/use-keyboard-controls';
import { useSubtitleState } from './player/hooks/use-subtitle-state';
import { usePlayerGestures } from './player/hooks/use-player-gestures';
import { useVideoControls } from './player/hooks/use-video-controls';
import { useFullscreenManager } from './player/hooks/use-fullscreen-manager';
import { useDeviceDetect } from './player/hooks/use-device-detect';
import { useControlsVisibility } from './player/hooks/use-controls-visibility';
import { useAutoNext } from './player/hooks/use-auto-next';
import { useAdState } from './player/hooks/use-ad-state';
import { useSkipIntroMarker } from './player/hooks/use-skip-intro-marker';
import { BilingualTimelineSidebar } from './bilingual-timeline-sidebar';
import { MobileSettingsMenu } from './player/ui/mobile-settings-menu';
import { ResumePrompt } from './player/ui/resume-prompt';
import { TitleOverlay } from './player/ui/title-overlay';
import { SubtitleDisplay } from './player/ui/subtitle-display';
import { EpisodePanel, EpisodeItem } from './player/ui/episode-panel';
import { BottomControlBar } from './player/ui/bottom-control-bar';
import { PlayerMobileControls } from './player/ui/player-mobile-controls';
import { PlayerErrorState } from './player/ui/player-error-state';
import { PlayerOverlayHeader } from './player/ui/player-overlay-header';
import { AccountWatermark } from './player/ui/account-watermark';
import { chooseQuality, NO_QUALITY, type QualityState } from '../lib/video-quality';
import type { PreviewTile } from '../lib/timeline-preview';
import { NO_AUDIO, saveAudio, type AudioState } from '../lib/audio-tracks';
import type { ExclusiveSource } from '../lib/play-exclusive';
import { UNAVAILABLE_SOURCE } from '../lib/exclusive-sources';
import { useRouter } from 'next/navigation';
import { PlayerBufferingSpinner } from './player/ui/player-buffering-spinner';

export interface PlayerActions {
  startMarkIntro: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (time: number) => void;
}

interface HlsVideoPlayerProps {
  playerActions?: React.MutableRefObject<PlayerActions | null>;
  m3u8Url: string;
  /** A video on our own servers; played instead of m3u8Url. */
  exclusive?: ExclusiveSource;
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
  exclusive,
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
  children,
  playerActions,
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const preservedTimeRef = useRef<number>(0);
  const wasPlayingRef = useRef<boolean>(false);
  const prevEpisodeNumberRef = useRef<number | undefined>(undefined);

  const { user, isAuthenticated } = useAuth();
  const activeEpisode = episodes?.find((ep) => ep.id === episodeId);
  const subtitleEpisode = mediaType === 'movie' ? undefined : activeEpisode?.number;
  const episodeNumber = activeEpisode ? activeEpisode.number : undefined;

  const progressKey = `phephim_progress_${movieId}_ep${episodeNumber || '1'}`;

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('phephim_playback_rate');
      return saved ? parseFloat(saved) : 1;
    }
    return 1;
  });
  const [isServerDropdownOpen, setIsServerDropdownOpen] = useState(false);
  const [isBilingualSidebarOpen, setIsBilingualSidebarOpen] = useState(false);
  const [showEpisodePanel, setShowEpisodePanel] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();
  const retryExclusive = () => {
    setAttempt((n) => n + 1);
    // The page was made while the CMS was off, so it does not know the videos yet.
    if (exclusive?.sourceId === UNAVAILABLE_SOURCE) router.refresh();
  };
  const [watermark, setWatermark] = useState<string | null>(null);
  const [audio, setAudio] = useState<AudioState>(NO_AUDIO);
  const [preview, setPreview] = useState<PreviewTile[]>([]);
  const [quality, setQuality] = useState<QualityState>(NO_QUALITY);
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

  // A picture-in-picture window would show the video without the account code.
  useEffect(() => {
    if (videoRef.current) videoRef.current.disablePictureInPicture = !!watermark;
  }, [watermark]);

  const { isIOS, useNativeApplePlayer, setUseNativeApplePlayer } = useDeviceDetect({ videoRef, isMobile });

  const { showControls, setShowControls, isSettingsOpen, setIsSettingsOpen, triggerControlsTimeout, handleControlInteraction } = useControlsVisibility({ isPlaying });

  const { showAutoNext } = useAutoNext({ currentTime, duration, hasNextEpisode });

  const {
    currentAdOffsetRef,
    adSegmentsRef, currentFragIsAdRef, currentFragAdEndTimeRef,
    adMovieTypeRef, adPtsOffsetRef,
    isAdActive, currentAdEnd, adOffset,
    getMovieTime, handleCueClick, setIsAdActive, setCurrentAdEnd,
  } = useAdState({ currentTime, videoRef });

  const { isFullscreen, isForceLandscape, setIsFullscreen, toggleFullscreen } = useFullscreenManager({
    containerRef,
    videoRef,
    isMobile,
    isIOS,
    useNativeApplePlayer,
    onFullscreenChange
  });

  const { handleSkipAd } = useHlsPlayer({
    videoRef,
    hlsRef,
    m3u8Url,
    exclusive,
    attempt,
    setWatermark,
    setAudio,
    setPreview,
    setQuality,
    episodeNumber,
    episodeId,
    movieId,
    isMobile,
    isIOS,
    useNativeApplePlayer,
    setHasError,
    setErrorMessage,
    setHasPlayed,
    setCurrentTime,
    setDuration,
    setIsPlaying,
    setIsBuffering,
    adSegmentsRef,
    currentFragIsAdRef,
    currentFragAdEndTimeRef,
    adMovieTypeRef,
    adPtsOffsetRef,
    prevEpisodeNumberRef,
    preservedTimeRef,
    wasPlayingRef,
    setIsAdActive,
    setCurrentAdEnd,
  });

  const { handlePauseSync, savedTime, showResumePrompt, setShowResumePrompt, acceptResume } = useWatchTracking({
    videoRef,
    isAuthenticated,
    movieId,
    episodeNumber,
    serverName,
    serverDisplayName,
    progressKey,
    isPlaying,
    setIsPlaying,
    setHasPlayed,
  });

  useEffect(() => {
    localStorage.setItem('phephim_playback_rate', playbackRate.toString());
  }, [playbackRate]);

  const {
    skipIntro,
    showSkipButton,
    checkTime,
    handleSkip,
  } = useSkipIntro(movieId, episodeNumber);

  const skipIntroMarker = useSkipIntroMarker({ videoRef });

  // Loop video when contribution preview is active and exceeds endTime
  useEffect(() => {
    if (
      skipIntroMarker.isMarking && 
      skipIntroMarker.markState === 'confirm' && 
      !skipIntroMarker.draggingMarker &&
      skipIntroMarker.endTime > skipIntroMarker.startTime &&
      currentTime >= skipIntroMarker.endTime
    ) {
      if (videoRef.current) {
        videoRef.current.currentTime = skipIntroMarker.startTime;
      }
    }
  }, [currentTime, skipIntroMarker.isMarking, skipIntroMarker.markState, skipIntroMarker.draggingMarker, skipIntroMarker.startTime, skipIntroMarker.endTime]);

  useEffect(() => {
    if (!playerActions) return;
    const canContribute = isAuthenticated && !showSkipButton && !skipIntroMarker.isMarking;
    playerActions.current = {
      startMarkIntro: () => {
        if (canContribute) {
          skipIntroMarker.startMarking(currentTime);
        }
      },
      getCurrentTime: () => videoRef.current?.currentTime ?? 0,
      getDuration: () => videoRef.current?.duration ?? 0,
      seekTo: (time: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
          videoRef.current.play().catch(() => {});
        }
      },
    };
    return () => { if (playerActions) playerActions.current = null; };
  }, [playerActions, isAuthenticated, showSkipButton, skipIntroMarker, currentTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePause = () => {
      setIsPlaying(false);
      handlePauseSync();
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);

    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
    };
  }, [handlePauseSync]);

  const {
    subtitleStatus,
    setSubtitleStatus,
    secondSubtitleStatus,
    setSecondSubtitleStatus,
    subColor,
    setSubColor,
    secondSubColor,
    setSecondSubColor,
    subBgOpacity,
    setSubBgOpacity,
    subSize,
    setSubSize,
    subPosition,
    setSubPosition,
    subEdge,
    setSubEdge,
    localSubtitleUrl,
    currentSubtitleText,
    secondSubtitleText,
    isLoadingSubtitle,
    subtitleInputRef,
    handleLocalSubtitleUpload
  } = useSubtitleState({
    episodeId,
    movieTime: getMovieTime(currentTime),
    isAdActive,
    dbSubtitles,
    setIsSettingsOpen
  });

  const {
    doubleTapFeedback,
    longPressFeedback,
    hoverTime,
    setHoverTime,
    hoverPosition,
    setHoverPosition,
    handleTouchStart,
    handleTouchEnd
  } = usePlayerGestures({
    videoRef,
    isMobile,
    isPlaying,
    isSettingsOpen,
    setShowControls,
    setPlaybackRate,
    toggleFullscreen,
    triggerControlsTimeout
  });

  const {
    handlePlayPause,
    handleSeekStart,
    handleSeekEnd,
    handleSeek,
    updateBuffered,
    handleTimelineMouseMove,
    handleTimelineMouseLeave,
    handleVolumeChange,
    handleToggleMute,
    handleSpeedChange,
    seekBackward10,
    seekForward10,
    togglePip
  } = useVideoControls({
    videoRef,
    isPlaying,
    duration,
    isMuted,
    setCurrentTime,
    setBufferedEnd,
    setHoverTime,
    setHoverPosition,
    setVolume,
    setIsMuted,
    setPlaybackRate,
    triggerControlsTimeout
  });

  useKeyboardControls({
    videoRef,
    handlePlayPause,
    toggleFullscreen,
    handleToggleMute,
    setVolume,
    setIsMuted,
    triggerControlsTimeout
  });

  const isPlayerRotated = isMobile && isFullscreen && (typeof window !== 'undefined' && window.innerHeight > window.innerWidth);

  return (
    <>
      <div
        ref={containerRef}
      style={{ 
        touchAction: skipIntroMarker.isMarking ? 'manipulation' : 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent'
      }}
      className={`hls-player-container ${!showControls && isPlaying ? 'cursor-none' : ''} ${isFullscreen && isIOS && !useNativeApplePlayer ? 'fixed inset-0 z-[9999] h-[100dvh] w-[100dvw] hls-player-fake-fullscreen' : 'relative w-full h-full'} ${isFullscreen ? 'overflow-hidden' : ''} select-none text-white ${isFullscreen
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
        <div className={`hls-player-inner relative w-full bg-black ${skipIntroMarker.isMarking ? '' : 'overflow-hidden'} ${isFullscreen ? 'h-full rounded-none' : 'aspect-video max-h-[85vh] rounded-md shadow-2xl'}`}>
        {/* Video Element */}
        <video
          ref={videoRef}
          crossOrigin="anonymous"
          className={`w-full h-full object-contain ${isMobile ? 'pointer-events-none' : ''} ${!showControls && isPlaying ? 'cursor-none' : 'cursor-pointer'}`}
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
          onLoadedData={() => {
            setIsBuffering(false);
            if (videoRef.current) videoRef.current.playbackRate = playbackRate;
          }}
          onProgress={updateBuffered}
          onTimeUpdate={() => {
            if (videoRef.current) {
              const time = videoRef.current.currentTime;
              const dur = videoRef.current.duration || 0;
              
              setCurrentTime(time);
              setDuration(dur);
              updateBuffered();
              checkTime(time);
              if (onTimeUpdate) onTimeUpdate(time, dur);
            }
          }}
          onDurationChange={() => {
            if (videoRef.current) setDuration(videoRef.current.duration || 0);
          }}
        />

        {/* Subtitle Display */}
        <SubtitleDisplay
          subtitleStatus={subtitleStatus}
          isLoadingSubtitle={isLoadingSubtitle}
          subPosition={subPosition}
          currentSubtitleText={currentSubtitleText}
          secondSubtitleText={secondSubtitleText}
          subColor={subColor}
          secondSubColor={secondSubColor}
          subBgOpacity={subBgOpacity}
          subSize={subSize}
          subEdge={subEdge}
        />

        {/* Loading/Buffering Spinner */}
        <PlayerBufferingSpinner isBuffering={isBuffering} />

        {/* Poster Backdrop Overlay (Before playback starts) */}
        {currentTime === 0 && !hasPlayed && posterUrl && (
          <img
            src={posterUrl}
            alt={title}
            className="absolute left-0 right-0 top-0 w-full object-cover z-10 pointer-events-none"
            style={{ height: isMobile ? '100%' : '115%' }}
          />
        )}

        {/* Mobile Interaction Layer (touch gestures) - disabled while skip intro marking */}
        {isMobile && !skipIntroMarker.isMarking && (
          <div
            className="absolute inset-0 z-10"
            style={{ touchAction: 'manipulation' }}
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

        <AccountWatermark code={watermark} videoRef={videoRef} />

        {/* Error State */}
        <PlayerErrorState
          hasError={hasError}
          errorMessage={errorMessage}
          onSwitchToEmbed={onSwitchToEmbed}
          setHasError={setHasError}
          videoRef={videoRef}
          hlsRef={hlsRef}
          m3u8Url={m3u8Url}
          onRetry={exclusive ? retryExclusive : undefined}
        />

        {/* Resume Watch Progress Overlay */}
        <ResumePrompt 
          show={showResumePrompt} 
          savedTime={savedTime} 
          hasError={hasError} 
          onCancel={() => setShowResumePrompt(false)} 
          onConfirm={acceptResume} 
        />

        {/* Netflix-style Pause Screen (Dim background, Info on left) */}
        <TitleOverlay
          isPlaying={isPlaying}
          hasPlayed={hasPlayed}
          isMobile={isMobile}
          logoUrl={logoUrl}
          title={title}
          originalTitle={originalTitle}
          mediaType={mediaType}
          releaseYear={releaseYear}
          movieDuration={movieDuration}
          rating={rating}
          serverDisplayName={serverDisplayName}
          episodeNumber={episodeNumber}
          episodeName={episodeName}
          description={description}
        />

        {/* Mobile Center Controls Overlay (Seek Back, Play/Pause, Seek Forward) */}
        <PlayerMobileControls
          isMobile={isMobile}
          showControls={showControls}
          isFullscreen={isFullscreen}
          isPlayerRotated={isPlayerRotated}
          isPlaying={isPlaying}
          handleControlInteraction={handleControlInteraction}
          seekBackward10={seekBackward10}
          seekForward10={seekForward10}
          handlePlayPause={handlePlayPause}
        />

        {/* Controls Overlay */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 transition-opacity duration-300 z-20 flex flex-col justify-between pointer-events-none ${showControls ? 'opacity-100' : 'opacity-0'
            }`}
        >
          {/* Top Header with subtle overlay */}
          <PlayerOverlayHeader
            showControls={showControls}
            isFullscreen={isFullscreen}
            isMobile={isMobile}
            movieId={movieId}
            episodes={episodes}
            showEpisodePanel={showEpisodePanel}
            setShowEpisodePanel={setShowEpisodePanel}
            handleControlInteraction={handleControlInteraction}
          />

          {/* Bottom Control Bar */}
          <BottomControlBar
            isFullscreen={isFullscreen}
            isMobile={isMobile}
            showControls={showControls}
            currentTime={currentTime}
            duration={duration}
            bufferedEnd={bufferedEnd}
            hoverTime={hoverTime}
            preview={preview}
            hoverPosition={hoverPosition}
            onSeekStart={handleSeekStart}
            onSeek={handleSeek}
            onSeekEnd={handleSeekEnd}
            onMouseMove={handleTimelineMouseMove}
            onMouseLeave={handleTimelineMouseLeave}
            handleControlInteraction={handleControlInteraction}
            onPrevEpisode={onPrevEpisode}
            hasPrevEpisode={hasPrevEpisode}
            onNextEpisode={onNextEpisode}
            hasNextEpisode={hasNextEpisode}
            isPlaying={isPlaying}
            handlePlayPause={handlePlayPause}
            seekBackward10={seekBackward10}
            seekForward10={seekForward10}
            isMuted={isMuted}
            volume={volume}
            handleToggleMute={handleToggleMute}
            handleVolumeChange={handleVolumeChange}
            servers={servers}
            serverName={serverName}
            onServerSelect={onServerSelect}
            isServerDropdownOpen={isServerDropdownOpen}
            setIsServerDropdownOpen={setIsServerDropdownOpen}
            videoRef={videoRef}
            preservedTimeRef={preservedTimeRef}
            wasPlayingRef={wasPlayingRef}
            togglePip={togglePip}
            isSettingsOpen={isSettingsOpen}
            setIsSettingsOpen={setIsSettingsOpen}
            subtitleStatus={subtitleStatus}
            setSubtitleStatus={setSubtitleStatus}
            secondSubtitleStatus={secondSubtitleStatus}
            setSecondSubtitleStatus={setSecondSubtitleStatus}
            dbSubtitles={dbSubtitles}
            subtitleEpisode={subtitleEpisode}
            playbackRate={playbackRate}
            handleSpeedChange={handleSpeedChange}
            audio={audio}
            onAudioSelect={handleAudioSelect}
            quality={quality}
            onQualitySelect={handleQualitySelect}
            isBilingualSidebarOpen={isBilingualSidebarOpen}
            setIsBilingualSidebarOpen={setIsBilingualSidebarOpen}
            subtitleInputRef={subtitleInputRef}
            handleLocalSubtitleUpload={handleLocalSubtitleUpload}
            localSubtitleUrl={localSubtitleUrl}
            subColor={subColor}
            setSubColor={setSubColor}
            secondSubColor={secondSubColor}
            setSecondSubColor={setSecondSubColor}
            subBgOpacity={subBgOpacity}
            setSubBgOpacity={setSubBgOpacity}
            subEdge={subEdge}
            setSubEdge={setSubEdge}
            subSize={subSize}
            setSubSize={setSubSize}
            subPosition={subPosition}
            setSubPosition={setSubPosition}
            toggleFullscreen={toggleFullscreen}
            skipIntroMarker={skipIntroMarker}
            showContributeButton={isAuthenticated && !showSkipButton && !skipIntroMarker.isMarking}
          />
        </div>

        {/* Floating Action Buttons (Ad Skip & Auto Next) */}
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
            className="relative !bottom-0 !right-0 mb-2 pointer-events-auto"
          />

          {/* Skip Intro Overlay Button */}
          <SkipIntroButton
            isVisible={showSkipButton}
            label="Bỏ qua phần mở đầu"
            onAction={() => handleSkip(videoRef)}
            isMobile={isMobile}
            isFullscreen={isFullscreen}
            isPlaying={isPlaying}
            duration={3}
            className="relative !bottom-0 !right-0 mb-2 pointer-events-auto"
          />

          {/* Auto Next Episode Button (SkipIntroButton style) */}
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
            className="relative !bottom-0 !right-0 pointer-events-auto"
          />
        </div>

        {/* Skip Intro Contribution Modal */}
        <SkipIntroOverlay
          movieId={movieId}
          episodeNumber={episodeNumber}
          showSkipButton={showSkipButton}
          introEnd={skipIntro?.introEnd ?? 0}
          onSkip={() => handleSkip(videoRef)}
          isMobile={isMobile}
          isFullscreen={isFullscreen}
          isPlaying={isPlaying}
          currentTime={currentTime}
          user={isAuthenticated ? user : null}
          skipIntroMarker={skipIntroMarker}
          duration={duration}
          onSeek={(time) => {
            if (videoRef.current) {
              videoRef.current.currentTime = time;
              videoRef.current.play().catch(() => {});
            }
          }}
        />

        {/* Episode List Side Panel */}
        <EpisodePanel
          showEpisodePanel={showEpisodePanel}
          setShowEpisodePanel={setShowEpisodePanel}
          episodes={episodes}
          title={title}
          episodeId={episodeId}
          moviePosterUrl={moviePosterUrl}
          onEpisodeSelect={onEpisodeSelect}
          handleControlInteraction={handleControlInteraction}
        />
      {/* Mobile Settings Menu Overlay */}
      <MobileSettingsMenu
        isSettingsOpen={isSettingsOpen && isMobile}
        setIsSettingsOpen={setIsSettingsOpen}
        servers={servers || []}
        serverName={serverName}
        onServerSelect={(id) => {
          const video = videoRef.current;
          if (video && video.currentTime > 0) {
            preservedTimeRef.current = video.currentTime;
            wasPlayingRef.current = !video.paused;
          }
          if (onServerSelect) onServerSelect(id);
        }}
        playbackRate={playbackRate}
        handleSpeedChange={handleSpeedChange}
        subtitles={dbSubtitles}
        subtitleStatus={subtitleStatus}
        setSubtitleStatus={setSubtitleStatus}
        secondSubtitleStatus={secondSubtitleStatus}
        setSecondSubtitleStatus={setSecondSubtitleStatus}
        subtitleEpisode={subtitleEpisode}
        audio={audio}
        onAudioSelect={handleAudioSelect}
        quality={quality}
        onQualitySelect={handleQualitySelect}
        isIOS={isIOS}
        useNativeApplePlayer={useNativeApplePlayer}
        setUseNativeApplePlayer={setUseNativeApplePlayer}
        togglePip={togglePip}
        showContributeButton={isAuthenticated && !showSkipButton && !skipIntroMarker.isMarking}
        onContributeClick={() => skipIntroMarker.startMarking(currentTime)}
      />
    </div>
    {!isFullscreen && children}
  </div>
    {isMobile ? (
      isBilingualSidebarOpen && (
        <div className="bg-black/80 backdrop-blur-xl border-t border-white/5 w-full h-[60vh] flex-shrink-0 overflow-hidden">
          <BilingualTimelineSidebar
            key={episodeId}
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
        key={episodeId}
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
  </>
);
}


