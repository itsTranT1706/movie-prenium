import { useState, useEffect, useRef, useCallback } from 'react';

export interface TimelineState {
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

// Global Constants for Synchronization
const HARD_SEEK_DRIFT_THRESHOLD_S = 1.5;
const RATE_ADJUST_DRIFT_THRESHOLD_S = 0.25;
const BUFFER_STABILIZATION_MS = 8000;
const SYNC_INTERVAL_MS = 500; // Increased frequency (2 Hz) for tight synchronization
const POST_SEEK_GRACE_PERIOD_MS = 2000; // Grace period after a hard seek to allow buffer alignment

/**
 * Computes the server-authoritative expected playback position.
 */
export function computeExpectedTime(state: TimelineState, correctedTime: number): number {
  const elapsed = (correctedTime - state.serverTime) / 1000;
  return state.state === 'playing'
    ? state.videoTime + (elapsed * state.playbackRate)
    : state.videoTime;
}

/**
 * Hook for synchronizing video playback using authoritative timeline approach.
 * Implements drift correction using playback rate adjustment and hard seeks.
 */
export function useTimelineSync(
  videoElement: HTMLVideoElement | null,
  timelineState: TimelineState | null,
  getCorrectedTime: () => number,
  isOwnerOrModerator: boolean = false,
  clockOffsetMs: number = 0 // RTT estimate
) {
  const driftRef = useRef(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const isSyncingRef = useRef(false);
  const lastSyncRef = useRef<number>(0);

  const isStallingRef = useRef(false);
  const lastStallRecoveryRef = useRef<number>(0);
  const mountedRef = useRef(true);

  // Track component mount lifecycle to prevent memory leaks in async callbacks
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Use a ref for timelineState so the interval doesn't need to restart
  const stateRef = useRef(timelineState);
  useEffect(() => {
    stateRef.current = timelineState;
  }, [timelineState]);

  // Listen to video element stalling and buffering events to protect viewer sync
  useEffect(() => {
    if (!videoElement) return;

    const onWaiting = () => {
      console.log('[TimelineSync] Video is stalling/buffering...');
      isStallingRef.current = true;
    };

    const onPlaying = () => {
      if (isStallingRef.current) {
        console.log('[TimelineSync] Video recovered from stall.');
        isStallingRef.current = false;
        lastStallRecoveryRef.current = Date.now();
      }
    };

    const onCanPlay = () => {
      if (isStallingRef.current) {
        console.log('[TimelineSync] Video can play (recovered).');
        isStallingRef.current = false;
        lastStallRecoveryRef.current = Date.now();
      }
    };

    videoElement.addEventListener('waiting', onWaiting);
    videoElement.addEventListener('playing', onPlaying);
    videoElement.addEventListener('canplay', onCanPlay);

    return () => {
      videoElement.removeEventListener('waiting', onWaiting);
      videoElement.removeEventListener('playing', onPlaying);
      videoElement.removeEventListener('canplay', onCanPlay);
    };
  }, [videoElement]);

  /**
   * Unified, flattened synchronization engine.
   * Handles immediate reaction to host commands and periodic drift correction ticks.
   * Owner/moderator: skip play/pause alignment, rate adjustment & periodic drift
   * correction, but still allow initial hard-seek (e.g. on reload) so the video
   * jumps to the server-authoritative position.
   */
  const syncVideoWithState = useCallback((currentState: TimelineState) => {
    if (!videoElement) return;

    // 1. Play/Pause State Alignment (Luôn thực hiện dù đang buffer)
    const isPausedState = currentState.state === 'paused';
    if (isPausedState && !isOwnerOrModerator && !videoElement.paused) {
      videoElement.pause();
    }
    if (!isPausedState && !isOwnerOrModerator && videoElement.paused) {
      videoElement.play().catch(() => {});
    }

    // 2. Guard clauses for timeline adjustments - Không seek/đổi tốc độ nếu đang buffer hoặc seeking
    if (videoElement.seeking || isStallingRef.current || videoElement.readyState < 3) {
      return; 
    }

    const timeSinceLastSync = Date.now() - lastSyncRef.current;
    if (timeSinceLastSync < POST_SEEK_GRACE_PERIOD_MS) return;

    const now = getCorrectedTime();
    const expectedTime = computeExpectedTime(currentState, now);
    const currentDrift = videoElement.currentTime - expectedTime;
    driftRef.current = currentDrift;
    const absDrift = Math.abs(currentDrift);

    // Adaptive Tolerance: Tính ngưỡng seek dựa trên RTT (clockOffsetMs)
    // Tối thiểu 1.5s, tối đa 5s
    const adaptiveHardSeekThreshold = Math.min(5, Math.max(HARD_SEEK_DRIFT_THRESHOLD_S, (clockOffsetMs / 1000) * 2 + 1));

    // 3. Hard Seek Alignment (also applies to owner on initial load/reload)
    const isStabilizing = !isPausedState && (Date.now() - lastStallRecoveryRef.current < BUFFER_STABILIZATION_MS);
    const needsHardSeek = absDrift > adaptiveHardSeekThreshold && !isStabilizing;

    if (needsHardSeek) {
      console.log(`[TimelineSync] Seek (Adaptive Threshold ${adaptiveHardSeekThreshold.toFixed(1)}s): ${videoElement.currentTime.toFixed(1)}s -> ${expectedTime.toFixed(1)}s`);
      videoElement.currentTime = expectedTime;
      lastSyncRef.current = Date.now();

      if (isPausedState) {
        requestAnimationFrame(() => {
          if (stateRef.current?.state === 'paused' && !videoElement.paused) {
            videoElement.pause();
          }
        });
      }
      return; 
    }

    // 4. Smooth Playback Rate Adjustments (Viewers only, during playing state)
    if (isOwnerOrModerator || isPausedState) return;

    let targetRate = 1.0;
    if (currentDrift > RATE_ADJUST_DRIFT_THRESHOLD_S) targetRate = 0.95;
    if (currentDrift < -RATE_ADJUST_DRIFT_THRESHOLD_S) targetRate = 1.05;

    if (videoElement.playbackRate !== targetRate) {
      videoElement.playbackRate = targetRate;
      isSyncingRef.current = targetRate !== 1.0;
      if (mountedRef.current) setIsSyncing(isSyncingRef.current);
    }
  }, [videoElement, getCorrectedTime, isOwnerOrModerator]);

  // Luồng 1: Kích hoạt TỨC THỜI khi Host gửi lệnh mới (Play/Pause/Seek) — owner included
  useEffect(() => {
    if (!timelineState) return;
    syncVideoWithState(timelineState);
  }, [timelineState, syncVideoWithState]);

  // Luồng 2: Kích hoạt ĐỊNH KỲ 500ms để giữ nhịp phát mượt mà — owner excluded
  useEffect(() => {
    if (!videoElement || isOwnerOrModerator) return;

    const syncInterval = setInterval(() => {
      const currentState = stateRef.current;
      if (!currentState) return;
      syncVideoWithState(currentState);
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(syncInterval);
  }, [videoElement, syncVideoWithState, isOwnerOrModerator]);

  const getDrift = useCallback(() => driftRef.current, []);

  return {
    getDrift,
    isSyncing,
  };
}
