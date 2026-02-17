'use client';

import React, { useState, useEffect } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { Button } from './ui/button';
import { Video, VideoOff, Mic, MicOff } from 'lucide-react';
import { toast } from 'sonner';

export const MediaControls = () => {
    const { toggleAudio, toggleVideo, localTracks } = useWatchTogether();
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);

    // Sync state with actual track state
    useEffect(() => {
        if (localTracks.videoTrack) {
            setIsVideoEnabled(localTracks.videoTrack.enabled);
        }
    }, [localTracks.videoTrack]);

    useEffect(() => {
        if (localTracks.audioTrack) {
            setIsAudioEnabled(localTracks.audioTrack.enabled);
        }
    }, [localTracks.audioTrack]);

    const handleToggleVideo = async () => {
        if (!localTracks.videoTrack) {
            toast.error('Camera chưa sẵn sàng');
            return;
        }

        try {
            const newState = !isVideoEnabled;
            await toggleVideo(newState);
            setIsVideoEnabled(newState);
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
            setIsAudioEnabled(newState);
            toast.success(newState ? 'Đã bật microphone' : 'Đã tắt microphone');
        } catch (error) {
            console.error('Error toggling audio:', error);
            toast.error('Không thể thay đổi trạng thái microphone');
        }
    };

    return (
        <div className="flex items-center gap-2 p-2 bg-black/60 rounded-full backdrop-blur-md border border-white/10 shadow-lg transition-all hover:bg-black/70">
            <Button
                size="icon"
                variant={isVideoEnabled ? "default" : "destructive"}
                onClick={handleToggleVideo}
                className={`h-12 w-12 rounded-full transition-all duration-300 ${isVideoEnabled
                        ? 'bg-gray-700 hover:bg-gray-600 text-white'
                        : 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                    } active:scale-90 hover:scale-105`}
                title={isVideoEnabled ? "Tắt camera" : "Bật camera"}
                disabled={!localTracks.videoTrack}
            >
                {isVideoEnabled ? (
                    <Video className="h-5 w-5" />
                ) : (
                    <VideoOff className="h-5 w-5" />
                )}
            </Button>
            <Button
                size="icon"
                variant={isAudioEnabled ? "default" : "destructive"}
                onClick={handleToggleAudio}
                className={`h-12 w-12 rounded-full transition-all duration-300 ${isAudioEnabled
                        ? 'bg-gray-700 hover:bg-gray-600 text-white'
                        : 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                    } active:scale-90 hover:scale-105`}
                title={isAudioEnabled ? "Tắt mic" : "Bật mic"}
                disabled={!localTracks.audioTrack}
            >
                {isAudioEnabled ? (
                    <Mic className="h-5 w-5" />
                ) : (
                    <MicOff className="h-5 w-5" />
                )}
            </Button>
        </div>
    );
};
