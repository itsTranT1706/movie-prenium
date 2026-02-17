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

  useEffect(() => {
    if (!videoElement || !timelineState) return;

    const syncInterval = setInterval(() => {
      // Safety: check if video element is still in the DOM
      if (!videoElement.parentElement) {
        console.log('[TimelineSync] Video element detached from DOM, skipping sync');
        return;
      }

      // Skip sync if video is seeking
      if (videoElement.seeking) return;

      // Skip if video not ready
      if (videoElement.readyState < 1) return;

      // Calculate expected video time based on timeline state
      const now = getCorrectedTime();
      const elapsed = (now - timelineState.serverTime) / 1000;

      const expectedTime = timelineState.state === 'playing'
        ? timelineState.videoTime + (elapsed * timelineState.playbackRate)
        : timelineState.videoTime;

      // Calculate drift
      const currentDrift = videoElement.currentTime - expectedTime;
      driftRef.current = currentDrift;

      // Log sync state periodically (10% of the time)
      if (Math.random() < 0.1) {
        console.log('[TimelineSync] State:', {
          currentTime: videoElement.currentTime.toFixed(3),
          expectedTime: expectedTime.toFixed(3),
          drift: currentDrift.toFixed(3),
          timelineState: timelineState.state,
          paused: videoElement.paused,
          isOwner: isOwnerOrModerator,
          readyState: videoElement.readyState
        });
      }

      // Apply DRIFT CORRECTION (position sync) — for everyone
      const absDrift = Math.abs(currentDrift);

      if (absDrift > 1.0) {
        const timeSinceLastSync = Date.now() - lastSyncRef.current;
        if (timeSinceLastSync > 2000) {
          console.log(`[TimelineSync] Hard seek: drift=${currentDrift.toFixed(3)}s`);
          try {
            videoElement.currentTime = expectedTime;
          } catch (e) {
            console.warn('[TimelineSync] Failed to set currentTime:', e);
            return;
          }
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
          lastSyncRef.current = Date.now();
        }
      } else if (currentDrift > 0.2) {
        if (videoElement.playbackRate !== 0.95) {
          videoElement.playbackRate = 0.95;
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
          lastSyncRef.current = Date.now();
        }
      } else if (currentDrift < -0.2) {
        if (videoElement.playbackRate !== 1.05) {
          videoElement.playbackRate = 1.05;
          if (!isSyncingRef.current) {
            isSyncingRef.current = true;
            setIsSyncing(true);
          }
          lastSyncRef.current = Date.now();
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

      // PLAY/PAUSE STATE SYNC — only for VIEWERS
      // Owner controls playback directly via Artplayer UI;
      // forcing play/pause here fights with their actions and causes $parent null errors
      if (!isOwnerOrModerator) {
        try {
          if (timelineState.state === 'playing' && videoElement.paused) {
            console.log('[TimelineSync] [Viewer] Playing video');
            videoElement.play().catch((error) => {
              console.error('[TimelineSync] Play error:', error);
            });
          } else if (timelineState.state === 'paused' && !videoElement.paused) {
            console.log('[TimelineSync] [Viewer] Pausing video');
            videoElement.pause();
          }
        } catch (e) {
          console.warn('[TimelineSync] Play/pause control error:', e);
        }
      }
    }, 500);

    return () => clearInterval(syncInterval);
  }, [videoElement, timelineState, getCorrectedTime, isOwnerOrModerator]);

  const getDrift = useCallback(() => driftRef.current, []);

  return {
    drift: driftRef,
    getDrift,
    isSyncing,
  };
}
