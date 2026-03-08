'use client';

import React, { useState, useEffect } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { Button } from './ui/button';
import { Video, VideoOff, Mic, MicOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

export const MediaControls = () => {
    const { toggleAudio, toggleVideo, localTracks, isVideoEnabled, isAudioEnabled } = useWatchTogether();

    const handleToggleVideo = async () => {
        if (!localTracks.videoTrack) {
            toast.error('Camera chưa sẵn sàng');
            return;
        }

        try {
            const newState = !isVideoEnabled;
            await toggleVideo(newState);
            toast.success(newState ? 'Đã bật camera' : 'Đã tắt camera');
        } catch (error) {
            console.error('Error toggling video:', error);
            toast.error('Không thể thay đổi trạng thái camera');
        }
    };

    const handleToggleAudio = async () => {
        if (!localTracks.audioTrack) {
            toast.error('Microphone chưa sẵn sàng');
            return;
        }

        try {
            const newState = !isAudioEnabled;
            await toggleAudio(newState);
            toast.success(newState ? 'Đã bật microphone' : 'Đã tắt microphone');
        } catch (error) {
            console.error('Error toggling audio:', error);
            toast.error('Không thể thay đổi trạng thái microphone');
        }
    };

    return (
        <div className="flex items-center p-1.5 bg-[#141414]/90 backdrop-blur-xl rounded-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] transition-all hover:border-white/20">
            {/* Camera Toggle */}
            <button
                onClick={handleToggleVideo}
                disabled={!localTracks.videoTrack}
                className={`
                    group relative h-11 w-11 flex items-center justify-center rounded-xl transition-all duration-300
                    ${isVideoEnabled 
                        ? 'text-white bg-white/5 hover:bg-white/10' 
                        : 'text-zinc-500 hover:text-white hover:bg-white/5'
                    }
                    disabled:opacity-20 disabled:cursor-not-allowed active:scale-90
                `}
                title={isVideoEnabled ? "Tắt camera" : "Bật camera"}
            >
                <motion.div
                    whileHover={{ 
                        rotate: [0, -10, 10, -10, 10, 0],
                        scale: 1.1,
                        transition: { duration: 0.4 } 
                    }}
                    className="flex items-center justify-center w-full h-full"
                >
                    {isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </motion.div>
                {!isVideoEnabled && (
                    <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-white/40 group-hover:bg-white/60 transition-colors" />
                )}
            </button>

            {/* Divider */}
            <div className="w-[1px] h-6 bg-white/10 mx-1.5" />

            {/* Audio Toggle */}
            <button
                onClick={handleToggleAudio}
                disabled={!localTracks.audioTrack}
                className={`
                    group relative h-11 w-11 flex items-center justify-center rounded-xl transition-all duration-300
                    ${isAudioEnabled 
                        ? 'text-white bg-white/5 hover:bg-white/10' 
                        : 'text-zinc-500 hover:text-white hover:bg-white/5'
                    }
                    disabled:opacity-20 disabled:cursor-not-allowed active:scale-90
                `}
                title={isAudioEnabled ? "Tắt mic" : "Bật mic"}
            >
                <motion.div
                    whileHover={{ 
                        rotate: [0, -10, 10, -10, 10, 0],
                        scale: 1.1,
                        transition: { duration: 0.4 } 
                    }}
                    className="flex items-center justify-center w-full h-full"
                >
                    {isAudioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </motion.div>
                {!isAudioEnabled && (
                    <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-white/40 group-hover:bg-white/60 transition-colors" />
                )}
            </button>
        </div>
    );
};
