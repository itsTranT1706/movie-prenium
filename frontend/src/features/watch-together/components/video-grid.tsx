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
                containerRef.current.style.borderColor = '#2b2d31';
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
                    // Normalize and amplify for visual effect
                    // Cap max visual impact at level 0.6 (60% volume)
                    const visualIntensity = Math.min(level * 2.5, 1);

                    // Dynamic Green Glow
                    const borderColor = `rgba(34, 197, 94, ${0.4 + visualIntensity * 0.6})`; // Base opacity 0.4 -> 1
                    const shadowSpread = 10 + (visualIntensity * 20); // 10px -> 30px spread
                    const shadowOpacity = 0.2 + (visualIntensity * 0.4); // 0.2 -> 0.6 opacity

                    containerRef.current.style.borderColor = borderColor;
                    containerRef.current.style.boxShadow = `0 0 ${shadowSpread}px rgba(34, 197, 94, ${shadowOpacity})`;

                    // Subtle scale bounce on loud sounds
                    // const scale = 1 + (visualIntensity * 0.02); // 1.0 -> 1.02
                    // containerRef.current.style.transform = `scale(${scale})`; // Optional: might be too distracting
                } else {
                    // Idle state (transition back smoothly via CSS)
                    containerRef.current.style.borderColor = '#2b2d31';
                    containerRef.current.style.boxShadow = 'none';
                    // containerRef.current.style.transform = 'scale(1)';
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
            hasPlayedRef.current = false;
        };
    }, [videoTrack, audioTrack, userName, isLocal]);

    return (
        <div
            ref={containerRef}
            className="relative w-full h-full bg-[#111214] overflow-hidden rounded-xl border border-[#2b2d31] shadow-md group transition-colors duration-100 ease-linear"
            // CSS transition for smooth decay when speaking stops
            style={{ transition: 'border-color 0.1s, box-shadow 0.1s' }}
        >
            <div ref={videoRef} className="w-full h-full object-cover"></div>

            {/* Name Tag */}
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded text-[11px] font-semibold text-white flex items-center gap-1.5 shadow-sm border border-white/5 transition-all">
                {isLocal ? <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]" /> : null}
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
                {!audioTrack && (
                    <div className="bg-black/70 p-1 rounded-full backdrop-blur-md animate-in fade-in zoom-in duration-300 border border-white/10">
                        <MicOff className="w-3 h-3 text-red-500" />
                    </div>
                )}
            </div>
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
        <div className="h-full w-full flex items-center justify-center p-0 gap-3 overflow-x-auto overflow-y-hidden scrollbar-none">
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
                    <div key={participant.id} className="aspect-video h-[110px] min-w-[180px] relative transition-transform hover:scale-[1.02] cursor-pointer">
                        {videoTrack ? (
                            <VideoPlayer
                                videoTrack={videoTrack}
                                audioTrack={audioTrack}
                                uid={(participant as any).agoraUid?.toString() || participant.id}
                                userName={participant.user?.name || 'Unknown'}
                                isLocal={isLocal}
                                avatarUrl={participant.user?.avatar}
                                networkScore={isLocal ? networkQualities[participant.userId] : undefined}
                            />
                        ) : (
                            // Placeholder State (Camera Off)
                            <div className={`w-full h-full flex flex-col items-center justify-center rounded-xl border border-[#1e1f22] relative overflow-hidden group transition-all duration-300
                                ${isLocal ? 'bg-[#111214]' : 'bg-[#111214]'} hover:border-[#35373c]`}>

                                {/* Avatar Glow */}
                                <div className="absolute w-16 h-16 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-all duration-500" />

                                <div className="relative z-10 w-10 h-10 rounded-full bg-[#1e1f22] flex items-center justify-center border-2 border-[#2b2d31] shadow-lg group-hover:scale-110 transition-transform duration-300 overflow-hidden">
                                    {participant.user?.avatar ? (
                                        <img src={participant.user.avatar} alt={participant.user.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-5 h-5 text-gray-400" />
                                    )}
                                </div>

                                {/* Name Tag */}
                                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] font-semibold text-white flex items-center gap-1.5 border border-white/5">
                                    {isLocal ? <div className="w-1.5 h-1.5 rounded-full bg-green-500/50" /> : null}
                                    {participant.user?.name || 'Unknown'}
                                </div>

                                {/* Status Icons */}
                                <div className="absolute top-2 right-2 flex gap-1">
                                    {isLocal && networkQualities[participant.userId] !== undefined && (
                                        <div className="bg-black/60 p-1 rounded-full backdrop-blur-sm border border-white/10">
                                            {networkQualities[participant.userId] === 0 || networkQualities[participant.userId] >= 5 ? (
                                                <WifiOff className="w-3 h-3 text-red-500 opacity-80" />
                                            ) : networkQualities[participant.userId] >= 3 ? (
                                                <WifiLow className="w-3 h-3 text-yellow-500 opacity-80" />
                                            ) : (
                                                <Wifi className="w-3 h-3 text-green-500 opacity-80" />
                                            )}
                                        </div>
                                    )}
                                    <div className="bg-black/60 p-1.5 rounded-full backdrop-blur-sm border border-red-500/20" title="Camera Off">
                                        <div className="w-2 h-2 rounded-full bg-red-500" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
});

VideoGrid.displayName = 'VideoGrid';
