import { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';

/**
 * Hook for synchronizing client clock with server clock
 * Uses ping-pong mechanism to measure round-trip time and calculate clock offset
 * 
 * @param socket - Socket.IO client instance
 * @returns Clock synchronization state and utilities
 */
export function useClockSync(socket: Socket | null) {
  const [clockOffset, setClockOffset] = useState(0);
  const [isSync, setIsSync] = useState(false);
  const [rtt, setRtt] = useState(0);

  const syncClock = useCallback(async () => {
    if (!socket) return;
    const PING_COUNT = 3;
    const PING_INTERVAL_MS = 150;
    const samples: { rtt: number; offset: number; serverTime: number }[] = [];

    const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

    for (let i = 0; i < PING_COUNT; i++) {
      const pingTime = Date.now();
      socket.emit('ping', { clientTime: pingTime });

      await new Promise<void>(resolve => {
        socket.once('pong', ({ serverTime }: { serverTime: number }) => {
          const now = Date.now();
          const rtt = now - pingTime;
          const offset = serverTime - now + (rtt / 2);
          samples.push({ rtt, offset, serverTime });
          resolve();
        });
      });

      if (i < PING_COUNT - 1) {
        await delay(PING_INTERVAL_MS);
      }
    }

    if (samples.length > 0) {
      const best = samples.reduce((a, b) => (a.rtt < b.rtt ? a : b));
      setRtt(best.rtt);
      setClockOffset(best.offset);
      setIsSync(true);

      console.log('[ClockSync] Synced (NTP 3-ping):', {
        rtt: best.rtt,
        offset: best.offset,
        serverTime: best.serverTime,
        clientTime: Date.now()
      });
    }
  }, [socket]);

  useEffect(() => {
    if (!socket) return;

    // Initial clock sync on connect
    syncClock();

    // Re-sync every 60 seconds to account for clock drift
    const interval = setInterval(syncClock, 60000);

    return () => {
      clearInterval(interval);
    };
  }, [socket, syncClock]);

  /**
   * Get current time corrected with measured clock offset
   * @returns Corrected timestamp in milliseconds
   */
  const getCorrectedTime = useCallback(() => {
    return Date.now() + clockOffset;
  }, [clockOffset]);

  return {
    clockOffset,
    isSync,
    rtt,
    getCorrectedTime,
    syncClock, // Expose for manual sync if needed
  };
}
