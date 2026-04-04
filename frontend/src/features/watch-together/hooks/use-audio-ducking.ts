import { useEffect, useRef } from 'react';
import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng';

interface UseAudioDuckingProps {
    agoraClient: IAgoraRTCClient | null;
    videoElement: HTMLVideoElement | null;
    isEnabled: boolean;
    duckingVolume?: number; // Volume multiplier during ducking (e.g., 0.2)
    restoreDelay?: number;  // Delay in ms before restoring volume after silence
    threshold?: number;     // Volume level (0-100) to trigger ducking
}

/**
 * useAudioDucking
 * 
 * Automatically reduces the video volume when other participants are speaking in the Agora room.
 */
export const useAudioDucking = ({
    agoraClient,
    videoElement,
    isEnabled,
    duckingVolume = 0.2,
    restoreDelay = 1500,
    threshold = 20
}: UseAudioDuckingProps) => {
    const originalVolumeRef = useRef<number>(1);
    const isDuckedRef = useRef<boolean>(false);
    const restoreTimerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!agoraClient || !videoElement || !isEnabled) return;

        // Enable volume indicator in Agora
        agoraClient.enableAudioVolumeIndicator();

        const handleVolumeIndicator = (volumes: { uid: string | number; level: number }[]) => {
            // Understand volumes from ALL users (including local user, which is often uid: 0)
            const activeSpeakers = volumes.filter(v => v.level > threshold);

            if (activeSpeakers.length > 0) {
                // Someone is speaking!
                if (!isDuckedRef.current) {
                    // Start ducking
                    console.log('[AudioDucking] Remote speech detected, ducking volume...');
                    originalVolumeRef.current = videoElement.volume;
                    videoElement.volume = originalVolumeRef.current * duckingVolume;
                    isDuckedRef.current = true;
                }

                // Reset restore timer if it's running
                if (restoreTimerRef.current) {
                    clearTimeout(restoreTimerRef.current);
                    restoreTimerRef.current = null;
                }
            } else if (isDuckedRef.current && !restoreTimerRef.current) {
                // No one is speaking anymore, but we are still ducked
                // Start a timer to restore volume
                restoreTimerRef.current = setTimeout(() => {
                    console.log('[AudioDucking] Silence detected, restoring volume...');
                    videoElement.volume = originalVolumeRef.current;
                    isDuckedRef.current = false;
                    restoreTimerRef.current = null;
                }, restoreDelay);
            }
        };

        agoraClient.on('volume-indicator', handleVolumeIndicator);

        return () => {
            agoraClient.off('volume-indicator', handleVolumeIndicator);
            if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
            // Restore volume on cleanup if ducked
            if (isDuckedRef.current) {
                videoElement.volume = originalVolumeRef.current;
            }
        };
    }, [agoraClient, videoElement, isEnabled, duckingVolume, restoreDelay, threshold]);
};
