'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface UseControlsVisibilityProps {
  isPlaying: boolean;
}

export function useControlsVisibility({ isPlaying }: UseControlsVisibilityProps) {
  const [showControls, setShowControls] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const isSettingsOpenRef = useRef<boolean>(false);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { isSettingsOpenRef.current = isSettingsOpen; }, [isSettingsOpen]);

  const triggerControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlayingRef.current && !isSettingsOpenRef.current) {
        setShowControls(false);
      }
    }, 3500);
  }, []);

  const handleControlInteraction = useCallback((e: React.TouchEvent | React.MouseEvent | any) => {
    e.stopPropagation();
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = setTimeout(() => {
        if (isPlayingRef.current && !isSettingsOpenRef.current) {
          setShowControls(false);
        }
      }, 3500);
    }
  }, []);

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
  }, []);

  return {
    showControls,
    setShowControls,
    isSettingsOpen,
    setIsSettingsOpen,
    triggerControlsTimeout,
    handleControlInteraction,
  };
}
