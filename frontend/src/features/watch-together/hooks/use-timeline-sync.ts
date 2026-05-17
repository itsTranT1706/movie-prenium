import { useState, useEffect, useRef, useCallback } from 'react';

export interface TimelineState {
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

/**
 * Hook for synchronizing video playback using authoritative timeline approach.
 * Implements drift correction using playback rate adjustment.
 *
 * KEY DESIGN:
 * - For VIEWERS: syncs both position (drift correction) AND play/pause state
 * - For OWNERS: syncs position only — owner controls play/pause via Artplayer UI
 *
 * The play/pause sync is skipped for owners because:
 * 1. Owner's pause action fires `sendPlaybackControl({ action: 'PAUSE' })`
 * 2. But `timelineState` still says 'playing' until the server echoes back
 * 3. The sync loop would immediately call `.play()` — fighting the user's action
 * 4. This triggers Artplayer's internal event system on a stale DOM → $parent null error
 */
export function useTimelineSync(
  videoElement: HTMLVideoElement | null,
  timelineState: TimelineState | null,
  getCorrectedTime: () => number,
  isOwnerOrModerator: boolean = false
) {
  const driftRef = useRef(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const isSyncingRef = useRef(false);
  const lastSyncRef = useRef<number>(0);

  // Use a ref for timelineState so the interval doesn't need to restart
  const stateRef = useRef(timelineState);
  useEffect(() => {
    stateRef.current = timelineState;
  }, [timelineState]);

  // Handle immediate sync whenever timelineState changes (for viewers only)
  useEffect(() => {
    if (!videoElement || !timelineState || isOwnerOrModerator) return;

    // FIX: When paused, expectedTime is exactly videoTime (no elapsed time added!)
    const now = getCorrectedTime();
    const elapsed = (now - timelineState.serverTime) / 1000;
    const expectedTime = timelineState.state === 'playing'
      ? timelineState.videoTime + (elapsed * timelineState.playbackRate)
      : timelineState.videoTime; // <-- critical: paused = frozen at videoTime

    const drift = Math.abs(videoElement.currentTime - expectedTime);

    // ALWAYS enforce play/pause state on any timelineState change
    if (timelineState.state === 'paused') {
        // Ensure viewer is paused
        if (!videoElement.paused) {
            videoElement.pause();
        }
        // Seek to correct position if needed
        if (drift > 1.0) {
            const timeSinceLastHardSync = Date.now() - lastSyncRef.current;
            if (timeSinceLastHardSync > 500) {
                console.log(`[TimelineSync] Paused seek: ${videoElement.currentTime.toFixed(1)}s -> ${expectedTime.toFixed(1)}s`);
                videoElement.currentTime = expectedTime;
                lastSyncRef.current = Date.now();
                // Re-pause after seek since setting currentTime can trigger play in some browsers
                requestAnimationFrame(() => {
                    if (stateRef.current?.state === 'paused' && !videoElement.paused) {
                        videoElement.pause();
                    }
                });
            }
        }
    } else if (timelineState.state === 'playing') {
        // Seek if big jump (likely a SEEK action)
        if (drift > 2.0) {
            const timeSinceLastHardSync = Date.now() - lastSyncRef.current;
            if (timeSinceLastHardSync > 500) {
                console.log(`[TimelineSync] Playing seek: ${videoElement.currentTime.toFixed(1)}s -> ${expectedTime.toFixed(1)}s`);
                videoElement.currentTime = expectedTime;
                lastSyncRef.current = Date.now();
            }
        }
        if (videoElement.paused) {
            videoElement.play().catch(() => {});
        }
    }
  }, [timelineState, videoElement, getCorrectedTime, isOwnerOrModerator]);

  useEffect(() => {
    if (!videoElement) return;

    const syncInterval = setInterval(() => {
      const currentState = stateRef.current;
      if (!currentState) return;

      if (!videoElement.parentElement) return;
      if (videoElement.seeking) return;
      if (videoElement.readyState < 1) return;

      const now = getCorrectedTime();
      const elapsed = (now - currentState.serverTime) / 1000;
      const expectedTime = currentState.state === 'playing'
        ? currentState.videoTime + (elapsed * currentState.playbackRate)
        : currentState.videoTime;

      const currentDrift = videoElement.currentTime - expectedTime;
      driftRef.current = currentDrift;
      const absDrift = Math.abs(currentDrift);

      if (absDrift > 1.5) {
        const timeSinceLastSync = Date.now() - lastSyncRef.current;
        if (timeSinceLastSync > 2000) {
          console.log(`[TimelineSync] Interval hard seek: drift=${currentDrift.toFixed(3)}s`);
          try {
            videoElement.currentTime = expectedTime;
            lastSyncRef.current = Date.now();
          } catch (e) {}
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
        }
      } else if (currentDrift > 0.25) {
        if (videoElement.playbackRate !== 0.95) {
          videoElement.playbackRate = 0.95;
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
        }
      } else if (currentDrift < -0.25) {
        if (videoElement.playbackRate !== 1.05) {
          videoElement.playbackRate = 1.05;
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
        }
      } else {
        if (videoElement.playbackRate !== 1.0) {
          videoElement.playbackRate = 1.0;
        }
        if (isSyncingRef.current && Date.now() - lastSyncRef.current > 2000) {
          isSyncingRef.current = false;
          setIsSyncing(false);
        }
      }

      if (!isOwnerOrModerator) {
        try {
          if (currentState.state === 'playing' && videoElement.paused) {
            videoElement.play().catch(() => {});
          } else if (currentState.state === 'paused' && !videoElement.paused) {
            videoElement.pause();
          }
        } catch (e) {}
      }
    }, 1000);

    return () => clearInterval(syncInterval);
  }, [videoElement, getCorrectedTime, isOwnerOrModerator]);

  const getDrift = useCallback(() => driftRef.current, []);

  return {
    drift: driftRef,
    getDrift,
    isSyncing,
  };
}
