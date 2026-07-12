'use client';

import { useState, useEffect } from 'react';

interface UseDeviceDetectProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isMobile: boolean;
}

export function useDeviceDetect({ videoRef, isMobile }: UseDeviceDetectProps) {
  const [isIOS, setIsIOS] = useState(false);
  const [useNativeApplePlayer, setUseNativeApplePlayer] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('phephim_use_native_apple_player') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(ios);
  }, []);

  useEffect(() => {
    localStorage.setItem('phephim_use_native_apple_player', useNativeApplePlayer.toString());
  }, [useNativeApplePlayer]);

  useEffect(() => {
    if (isMobile) {
      const video = videoRef.current;
      if (video) {
        video.volume = 1;
        video.muted = false;
      }
    }
  }, [isMobile, videoRef]);

  return {
    isIOS,
    useNativeApplePlayer,
    setUseNativeApplePlayer,
  };
}
