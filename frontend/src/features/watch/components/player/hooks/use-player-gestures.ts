import { useState, useRef, useCallback, useEffect } from 'react';

interface UsePlayerGesturesProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isMobile: boolean;
  isPlaying: boolean;
  isSettingsOpen: boolean;
  setShowControls: React.Dispatch<React.SetStateAction<boolean>>;
  setPlaybackRate: (rate: number) => void;
  toggleFullscreen: () => void;
  triggerControlsTimeout: () => void;
}

export const usePlayerGestures = ({
  videoRef,
  isMobile,
  isPlaying,
  isSettingsOpen,
  setShowControls,
  setPlaybackRate,
  toggleFullscreen,
  triggerControlsTimeout
}: UsePlayerGesturesProps) => {
  const [doubleTapFeedback, setDoubleTapFeedback] = useState<{ show: boolean; side: 'left' | 'right'; x: number; y: number } | null>(null);
  const [longPressFeedback, setLongPressFeedback] = useState<{ show: boolean; x: number; y: number } | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  const touchStartRef = useRef<{ x: number; y: number; clientX: number; clientY: number; time: number } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const singleTapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef<boolean>(false);

  const isPlayingRef = useRef<boolean>(isPlaying);
  const isSettingsOpenRef = useRef<boolean>(isSettingsOpen);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isSettingsOpenRef.current = isSettingsOpen;
  }, [isSettingsOpen]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    touchStartRef.current = {
      x,
      y,
      clientX: touch.clientX,
      clientY: touch.clientY,
      time: Date.now()
    };

    isLongPressRef.current = false;
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }

    longPressTimeoutRef.current = setTimeout(() => {
      if (touchStartRef.current && videoRef.current && isMobile) {
        isLongPressRef.current = true;
        const video = videoRef.current;
        video.playbackRate = 3;
        setPlaybackRate(3);

        setLongPressFeedback({
          show: true,
          x: touchStartRef.current.x,
          y: touchStartRef.current.y
        });

        setTimeout(() => setLongPressFeedback(null), 800);
      }
    }, 500);
  }, [isMobile, videoRef, setPlaybackRate]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;

    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }

    if (!touchStartRef.current) return;
    const start = touchStartRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.changedTouches[0];
    
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const deltaX = touch.clientX - start.clientX!;
    const deltaY = touch.clientY - start.clientY!;
    const duration = Date.now() - start.time;

    touchStartRef.current = null;

    if (isLongPressRef.current) {
      e.preventDefault();
      isLongPressRef.current = false;
      if (videoRef.current) {
        videoRef.current.playbackRate = 1;
      }
      setPlaybackRate(1);
      return;
    }

    const MAX_TAP_DURATION = 350;
    const MAX_TAP_MOVEMENT = 25;
    if (Math.abs(deltaX) < MAX_TAP_MOVEMENT && Math.abs(deltaY) < MAX_TAP_MOVEMENT && duration < MAX_TAP_DURATION) {
      e.preventDefault();
      const now = Date.now();
      const lastTap = lastTapRef.current;

      if (lastTap && (now - lastTap.time) < 300) {
        if (singleTapTimeoutRef.current) {
          clearTimeout(singleTapTimeoutRef.current);
          singleTapTimeoutRef.current = null;
        }

        toggleFullscreen();
        lastTapRef.current = null;
      } else {
        lastTapRef.current = { time: now, x, y };

        // Single tap on mobile: show controls and refresh auto-hide timer
        triggerControlsTimeout();
      }
    }
  }, [isMobile, toggleFullscreen, setPlaybackRate, videoRef, triggerControlsTimeout]);

  return {
    doubleTapFeedback,
    longPressFeedback,
    hoverTime,
    setHoverTime,
    hoverPosition,
    setHoverPosition,
    handleTouchStart,
    handleTouchEnd
  };
};
