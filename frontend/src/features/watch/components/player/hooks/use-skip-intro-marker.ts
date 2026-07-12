import { useState, useCallback } from 'react';

export type MarkState = 'idle' | 'marking_start' | 'marking_end' | 'confirm';

export function useSkipIntroMarker({ videoRef }: { videoRef: React.RefObject<HTMLVideoElement | null> }) {
  const [isMarking, setIsMarking] = useState(false);
  const [markState, setMarkState] = useState<MarkState>('idle');
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  
  // Dragging state
  const [draggingMarker, setDraggingMarker] = useState<'start' | 'end' | null>(null);

  const startMarking = useCallback((currentTime: number) => {
    setIsMarking(true);
    setMarkState('marking_start');
    setStartTime(Math.floor(Math.max(currentTime - 30, 0)));
    setEndTime(Math.floor(currentTime));
  }, []);

  const resetMarking = useCallback(() => {
    setIsMarking(false);
    setMarkState('idle');
    setStartTime(0);
    setEndTime(0);
    setDraggingMarker(null);
  }, []);

  const handleMarkerDrag = useCallback((type: 'start' | 'end', time: number, duration: number) => {
    const roundedTime = Math.floor(Math.max(0, Math.min(time, duration)));
    
    if (type === 'start') {
      const newStart = Math.min(roundedTime, endTime - 1);
      setStartTime(newStart);
      if (videoRef.current) videoRef.current.currentTime = newStart;
    } else {
      const newEnd = Math.max(roundedTime, startTime + 1);
      setEndTime(newEnd);
      if (videoRef.current) videoRef.current.currentTime = newEnd;
    }
  }, [startTime, endTime, videoRef]);

  return {
    isMarking,
    markState,
    setMarkState,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
    startMarking,
    resetMarking,
    draggingMarker,
    setDraggingMarker,
    handleMarkerDrag,
  };
}
