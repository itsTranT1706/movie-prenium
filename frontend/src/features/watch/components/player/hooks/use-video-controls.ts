import { useCallback, useRef } from 'react';

interface UseVideoControlsProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isPlaying: boolean;
  duration: number;
  isMuted: boolean;
  setCurrentTime: (time: number) => void;
  setBufferedEnd: (time: number) => void;
  setHoverTime: (time: number | null) => void;
  setHoverPosition: (pos: number) => void;
  setVolume: (vol: number) => void;
  setIsMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  triggerControlsTimeout: () => void;
}

export function useVideoControls({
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
}: UseVideoControlsProps) {
  const wasPlayingDuringSeekRef = useRef<boolean>(false);

  const handlePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(err => console.warn('Play blocked:', err));
    }
  }, [isPlaying, videoRef]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(err => console.warn('Playback error:', err));
    }
    triggerControlsTimeout();
  }, [isPlaying, triggerControlsTimeout, videoRef]);

  const handleSeekStart = useCallback(() => {
    if (videoRef.current && !videoRef.current.paused) {
      wasPlayingDuringSeekRef.current = true;
      videoRef.current.pause();
    }
  }, [videoRef]);

  const handleSeekEnd = useCallback(() => {
    if (videoRef.current && wasPlayingDuringSeekRef.current) {
      const video = videoRef.current;
      const onSeeked = () => {
        video.play().catch(e => console.warn(e));
        video.removeEventListener('seeked', onSeeked);
      };
      video.addEventListener('seeked', onSeeked);
      wasPlayingDuringSeekRef.current = false;
    }
  }, [videoRef]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = parseFloat(e.target.value);
    video.currentTime = time;
    setCurrentTime(time);
    triggerControlsTimeout();
  }, [triggerControlsTimeout, setCurrentTime, videoRef]);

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
  }, [setBufferedEnd, videoRef]);

  const handleTimelineMouseMove = useCallback((e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.currentTarget as HTMLInputElement;
    const rect = input.getBoundingClientRect();
    const thumbHalfWidth = 8;
    const trackWidth = rect.width - thumbHalfWidth * 2;
    const x = Math.max(0, Math.min(e.clientX - rect.left - thumbHalfWidth, trackWidth));
    const percentage = x / trackWidth;
    
    setHoverPosition(Math.max(0, Math.min(100, (e.clientX - rect.left) / rect.width * 100)));
    if (duration > 0) {
      setHoverTime(percentage * duration);
    }
  }, [duration, setHoverPosition, setHoverTime]);

  const handleTimelineMouseLeave = useCallback(() => {
    setHoverTime(null);
  }, [setHoverTime]);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = parseFloat(e.target.value);
    video.volume = val;
    setVolume(val);
    setIsMuted(val === 0);
    triggerControlsTimeout();
  }, [triggerControlsTimeout, setVolume, setIsMuted, videoRef]);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMute = !isMuted;
    video.muted = nextMute;
    setIsMuted(nextMute);
    triggerControlsTimeout();
  }, [isMuted, triggerControlsTimeout, setIsMuted, videoRef]);

  const handleSpeedChange = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }, [setPlaybackRate, videoRef]);

  const seekBackward10 = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
      triggerControlsTimeout();
    }
  }, [triggerControlsTimeout, videoRef]);

  const seekForward10 = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
      triggerControlsTimeout();
    }
  }, [triggerControlsTimeout, videoRef]);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.disablePictureInPicture) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch (e) {
      console.error('PiP error:', e);
    }
  }, [videoRef]);

  return {
    handlePlayPause,
    togglePlay,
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
  };
}
