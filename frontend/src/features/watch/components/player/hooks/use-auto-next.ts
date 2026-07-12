'use client';

import { useState, useEffect } from 'react';

interface UseAutoNextProps {
  currentTime: number;
  duration: number;
  hasNextEpisode: boolean;
}

export function useAutoNext({ currentTime, duration, hasNextEpisode }: UseAutoNextProps) {
  const [showAutoNext, setShowAutoNext] = useState(false);

  useEffect(() => {
    if (duration > 0 && hasNextEpisode) {
      const progress = (currentTime / duration) * 100;
      if (progress >= 94) {
        setShowAutoNext(true);
      } else if (progress < 91) {
        setShowAutoNext(false);
      }
    } else {
      setShowAutoNext(false);
    }
  }, [currentTime, duration, hasNextEpisode]);

  return { showAutoNext };
}
