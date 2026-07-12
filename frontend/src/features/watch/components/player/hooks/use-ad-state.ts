'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface UseAdStateProps {
  currentTime: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useAdState({ currentTime, videoRef }: UseAdStateProps) {
  const currentAdOffsetRef = useRef(0);
  const adSegmentsRef = useRef<{start: number, end: number, duration: number}[]>([]);
  const currentFragIsAdRef = useRef(false);
  const currentFragAdEndTimeRef = useRef<number | null>(null);
  const adMovieTypeRef = useRef<'hashed' | 'segment' | 'none' | 'unknown'>('unknown');
  const adPtsOffsetRef = useRef(0);

  const [isAdActive, setIsAdActive] = useState(false);
  const [currentAdEnd, setCurrentAdEnd] = useState<number | null>(null);
  const [adOffset, setAdOffset] = useState(0);

  const getMovieTime = useCallback((videoTime: number) => {
    let offset = 0;
    for (const ad of adSegmentsRef.current) {
      if (videoTime >= ad.start) {
        if (videoTime < ad.end) {
          offset += (videoTime - ad.start);
        } else {
          offset += ad.duration;
        }
      }
    }
    return Math.max(0, videoTime - offset);
  }, []);

  const handleCueClick = useCallback((cueStart: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = cueStart + currentAdOffsetRef.current;
    }
  }, [videoRef]);

  useEffect(() => {
    const inAd = currentFragIsAdRef.current;
    if (inAd) {
      setIsAdActive(true);
      setCurrentAdEnd(currentFragAdEndTimeRef.current);
    } else {
      setIsAdActive(false);
      setCurrentAdEnd(null);
    }

    const movieTime = getMovieTime(currentTime);
    const offset = currentTime - movieTime;
    currentAdOffsetRef.current = offset;
    setAdOffset(offset);
  }, [currentTime, getMovieTime]);

  return {
    currentAdOffsetRef,
    adSegmentsRef,
    currentFragIsAdRef,
    currentFragAdEndTimeRef,
    adMovieTypeRef,
    adPtsOffsetRef,
    isAdActive,
    setIsAdActive,
    setCurrentAdEnd,
    currentAdEnd,
    adOffset,
    getMovieTime,
    handleCueClick,
  };
}
