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

  const syncClock = useCallback(() => {
    if (!socket) return;

    const pingTime = Date.now();
    
    socket.emit('ping', { clientTime: pingTime });
    
    const handlePong = ({ serverTime }: { serverTime: number }) => {
      const now = Date.now();
      const roundTripTime = now - pingTime;
      const offset = serverTime - now + (roundTripTime / 2);
      
      setRtt(roundTripTime);
      setClockOffset(offset);
      setIsSync(true);
      
      console.log('[ClockSync] Synced:', {
        rtt: roundTripTime,
        offset,
        serverTime,
        clientTime: now
      });
    };

    socket.once('pong', handlePong);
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
