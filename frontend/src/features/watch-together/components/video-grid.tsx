'use client';

import React, { useEffect, useRef } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { User, Mic, MicOff, Wifi, WifiLow, WifiOff } from 'lucide-react';
import { useAuth } from '@/features/auth';

/**
 * VideoPlayer — Optimized with direct DOM manipulation for audio visualization
 * to avoid React re-renders on volume updates (60fps animation).
 */
const VideoPlayer = React.memo(({ videoTrack, audioTrack, uid, userName, isLocal, avatarUrl, networkScore }: {
    videoTrack: any;
    audioTrack: any;
    uid: string;
    userName: string;
    isLocal?: boolean;
    avatarUrl?: string;
    networkScore?: number;
}) => {
    const videoRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const hasPlayedRef = useRef(false);
    const animationFrameRef = useRef<number | null>(null);

    // Audio Visualization Loop (Direct DOM Update)
    useEffect(() => {
        if (!audioTrack || !containerRef.current) {
            // Reset style if no audio track
            if (containerRef.current) {
                containerRef.current.style.borderColor = 'transparent';
                containerRef.current.style.boxShadow = 'none';
                containerRef.current.style.transform = 'scale(1)';
            }
            return;
        }

        const visualize = () => {
            if (!containerRef.current) return;

            try {
                // Agora SDK: getVolumeLevel returns 0 to 1
                const level = audioTrack.getVolumeLevel();

                // Threshold to avoid noise (0.01 = 1%)
                 if (level > 0.01) {
                    // Solid green border, no glow
                    containerRef.current.style.borderColor = '#22c55e';
                    containerRef.current.style.boxShadow = 'none';
                } else {
                    // Idle state (transition back smoothly via CSS)
                    containerRef.current.style.borderColor = 'transparent';
                    containerRef.current.style.boxShadow = 'none';
                }
            } catch (e) {
                // Ignore audio errors
            }

            animationFrameRef.current = requestAnimationFrame(visualize);
        };

        visualize();

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [audioTrack]);

    useEffect(() => {
        if (hasPlayedRef.current) return;

        if (videoRef.current && videoTrack) {
            try {
                videoTrack.play(videoRef.current);
                hasPlayedRef.current = true;
            } catch (error) {
                console.error(`Error playing video track for ${userName}:`, error);
            }
        }
        if (audioTrack && !isLocal) {
            try {
                audioTrack.play();
            } catch (error) {
                console.error(`Error playing audio track for ${userName}:`, error);
            }
        }

        return () => {
            if (videoTrack) {
                try {
                    videoTrack.stop();
                } catch (error) {
                    console.error(`Error stopping video track for ${userName}:`, error);
                }
            }
            hasPlayedRef.current = false;
        };
    }, [videoTrack, audioTrack, userName, isLocal]);

    return (
        <div
            ref={containerRef}
            className="relative w-full h-full bg-[#111214] overflow-hidden rounded-xl border-2 border-transparent shadow-md group transition-colors duration-100 ease-linear"
            // CSS transition for smooth decay when speaking stops
            style={{ transition: 'border-color 0.1s, box-shadow 0.1s' }}
        >
            {videoTrack ? (
                <div ref={videoRef} className="w-full h-full object-cover"></div>
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden">
                    {/* Avatar Glow */}
                    <div className="absolute w-16 h-16 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-all duration-500" />

                    <div className="relative z-10 w-12 h-12 rounded-full bg-[#1e1f22] flex items-center justify-center border-2 border-[#2b2d31] shadow-lg overflow-hidden shrink-0">
                        {avatarUrl ? (
                            <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-5 h-5 text-gray-400" />
                        )}
                    </div>
                </div>
            )}

            {/* Name Tag */}
            <div className="absolute bottom-2 left-2 bg-transparent px-2 py-0.5 rounded text-[11px] font-semibold text-white/60 group-hover:text-white flex items-center gap-1.5 shadow-sm border border-white/20 group-hover:border-white transition-all">
                {userName} {isLocal && '(You)'}
            </div>

            {/* Status Icons */}
            <div className="absolute top-2 right-2 flex gap-1 z-10 transition-opacity duration-300">
                {isLocal && networkScore !== undefined && (
                    <div className="bg-black/70 p-1 rounded-full backdrop-blur-md animate-in fade-in zoom-in duration-300 border border-white/10" title={`Chất lượng mạng: ${networkScore === 0 ? 'Không xác định' : networkScore <= 2 ? 'Tốt' : networkScore <= 4 ? 'Kém' : 'Mất kết nối'}`}>
                        {networkScore === 0 || networkScore >= 5 ? (
                            <WifiOff className="w-3 h-3 text-red-500 opacity-90" />
                        ) : networkScore >= 3 ? (
                            <WifiLow className="w-3 h-3 text-yellow-500 opacity-90" />
                        ) : (
                            <Wifi className="w-3 h-3 text-green-500 opacity-90" />
                        )}
                    </div>
                )}
            </div>

            {!audioTrack && (
                <div className="absolute bottom-2 right-2 z-10 animate-in fade-in zoom-in duration-300">
                    <MicOff className="w-4 h-4 text-red-500" />
                </div>
            )}
        </div>
    );
});

VideoPlayer.displayName = 'VideoPlayer';

/**
 * VideoGrid
 */
export const VideoGrid = React.memo(() => {
    const { localTracks, remoteUsers, participants, networkQualities, isVideoEnabled, isAudioEnabled } = useWatchTogether();
    const { user } = useAuth();

    return (
        <div className="h-[110px] w-full flex items-center justify-center p-0 gap-3 overflow-x-auto overflow-y-hidden scrollbar-none">
            {participants.map((participant) => {
                const isLocal = user?.id === participant.userId;

                let videoTrack: any = null;
                let audioTrack: any = null;

                if (isLocal) {
                    videoTrack = isVideoEnabled ? localTracks.videoTrack : null;
                    audioTrack = isAudioEnabled ? localTracks.audioTrack : null;
                } else {
                    const remoteUser = remoteUsers.find(ru => ru.uid === (participant as any).agoraUid);
                    videoTrack = remoteUser?.videoTrack;
                    audioTrack = remoteUser?.audioTrack;
                }

                return (
                    <div key={participant.id} className="aspect-video h-[110px] min-w-[180px] shrink-0 relative cursor-pointer">
                        <VideoPlayer
                            videoTrack={videoTrack}
                            audioTrack={audioTrack}
                            uid={(participant as any).agoraUid?.toString() || participant.id}
                            userName={participant.user?.name || 'Unknown'}
                            isLocal={isLocal}
                            avatarUrl={participant.user?.avatar}
                            networkScore={isLocal ? networkQualities[participant.userId] : undefined}
                        />
                    </div>
                );
            })}
        </div>
    );
});

VideoGrid.displayName = 'VideoGrid';
