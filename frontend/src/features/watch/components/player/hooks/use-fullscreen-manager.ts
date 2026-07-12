import { useState, useCallback, useEffect } from 'react';

interface UseFullscreenManagerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isMobile: boolean;
  isIOS: boolean;
  useNativeApplePlayer: boolean;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

export function useFullscreenManager({
  containerRef,
  videoRef,
  isMobile,
  isIOS,
  useNativeApplePlayer,
  onFullscreenChange
}: UseFullscreenManagerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isForceLandscape, setIsForceLandscape] = useState(false);

  // Sync fullscreen state changes with parent component
  useEffect(() => {
    if (onFullscreenChange) {
      onFullscreenChange(isFullscreen);
    }
  }, [isFullscreen, onFullscreenChange]);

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
          setIsFullscreen(true);
          if (isMobile) {
            setIsForceLandscape(true);
          }
          const scrollY = window.scrollY;
          document.body.style.position = 'fixed';
          document.body.style.top = `-${scrollY}px`;
          document.body.style.width = '100%';
          document.body.style.height = '100dvh';
          document.body.style.overflow = 'hidden';
        } else if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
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
          setIsFullscreen(false);
          setIsForceLandscape(false);
          
          const scrollY = parseInt(document.body.style.top || '0', 10) * -1;
          document.body.style.position = '';
          document.body.style.top = '';
          document.body.style.width = '';
          document.body.style.height = '';
          document.body.style.overflow = '';
          window.scrollTo(0, scrollY);
        } else if (document.fullscreenElement || (document as any).webkitFullscreenElement) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            await (document as any).webkitExitFullscreen();
          }
        } else {
          setIsFullscreen(false);
          setIsForceLandscape(false);
        }
      } catch (err) {
        console.error('Exit fullscreen failed:', err);
      }
    }
  }, [isFullscreen, isIOS, isMobile, useNativeApplePlayer, containerRef, videoRef]);

  // Handle document fullscreen change events
  useEffect(() => {
    const handleFsChange = () => {
      const fsElement = document.fullscreenElement || (document as any).webkitFullscreenElement;
      const fs = !!fsElement;

      if (fs) {
        setIsFullscreen(true);
      } else {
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
      
      // @ts-ignore
      if (video.webkitPresentationMode === 'fullscreen') {
        if (useNativeApplePlayer) return;

        try {
          // @ts-ignore
          video.webkitExitFullscreen?.();
        } catch (err) {
          console.error('[HlsVideoPlayer] Error exiting native iOS fullscreen:', err);
        }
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
  }, [isMobile, useNativeApplePlayer, isFullscreen, isIOS, videoRef]);

  // Cleanup body overflow on unmount and handle iOS scroll lock
  useEffect(() => {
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

  return {
    isFullscreen,
    isForceLandscape,
    setIsFullscreen,
    toggleFullscreen
  };
}
