import { useState, useEffect, useCallback } from 'react';
import { skipIntroService } from '@/features/skip-intro/api';

interface SkipIntroData {
  introStart: number;
  introEnd: number;
}

export function useSkipIntro(movieId: string, episodeNumber?: number) {
  const [skipIntro, setSkipIntro] = useState<SkipIntroData | null>(null);
  const [showSkipButton, setShowSkipButton] = useState(false);

  useEffect(() => {
    setSkipIntro(null);
    setShowSkipButton(false);

    if (!movieId) return;

    const fetch = async () => {
      try {
        const res = await skipIntroService.getSkipIntro(movieId, episodeNumber);
        if (res.success && res.data) {
          setSkipIntro(res.data);
        }
      } catch {}
    };
    fetch();
  }, [movieId, episodeNumber]);

  const checkTime = useCallback((currentTime: number) => {
    if (!skipIntro) return;
    setShowSkipButton(currentTime >= skipIntro.introStart && currentTime < skipIntro.introEnd);
  }, [skipIntro]);

  const handleSkip = useCallback((videoRef: React.RefObject<HTMLVideoElement | null>) => {
    if (!skipIntro || !videoRef.current) return;
    videoRef.current.currentTime = skipIntro.introEnd;
    setShowSkipButton(false);
  }, [skipIntro]);

  return {
    skipIntro,
    showSkipButton,
    checkTime,
    handleSkip,
  };
}
