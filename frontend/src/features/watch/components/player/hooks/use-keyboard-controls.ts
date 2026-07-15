import { useEffect } from 'react';

interface UseKeyboardControlsProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  handlePlayPause: () => void;
  toggleFullscreen: () => void;
  handleToggleMute: () => void;
  setVolume: (volume: number) => void;
  setIsMuted: (isMuted: boolean) => void;
  triggerControlsTimeout: () => void;
}

export const useKeyboardControls = ({
  videoRef,
  handlePlayPause,
  toggleFullscreen,
  handleToggleMute,
  setVolume,
  setIsMuted,
  triggerControlsTimeout
}: UseKeyboardControlsProps) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      console.log('[Keyboard]', e.code);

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
          console.log('[Keyboard] Calling toggleFullscreen');
          toggleFullscreen();
          break;
        case 'KeyM':
          e.preventDefault();
          console.log('[Keyboard] Calling handleToggleMute');
          handleToggleMute();
          break;
      }
    };

	    window.addEventListener('keydown', handleKeyDown, { capture: true });
	    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [handlePlayPause, toggleFullscreen, handleToggleMute, triggerControlsTimeout, setVolume, setIsMuted, videoRef]);
};
