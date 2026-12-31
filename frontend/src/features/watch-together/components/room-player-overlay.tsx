'use client';

import { useEffect, useState } from 'react';
import { useSubtitleState } from '@/features/watch/components/player/hooks/use-subtitle-state';
import { DesktopSettingsMenu } from '@/features/watch/components/player/ui/desktop-settings-menu';
import { MobileSettingsMenu } from '@/features/watch/components/player/ui/mobile-settings-menu';
import { SubtitleDisplay } from '@/features/watch/components/player/ui/subtitle-display';
import type { AudioState } from '@/features/watch/lib/audio-tracks';
import type { SubtitleOption } from '@/features/watch/lib/subtitle-choice';
import type { QualityState } from '@/features/watch/lib/video-quality';

interface RoomPlayerOverlayProps {
    video: HTMLVideoElement;
    /** Names the episode and server, so a subtitle file the viewer opened stays with it. */
    episodeId: string;
    /** Undefined for a server whose timing the subtitles do not follow. */
    subtitles?: SubtitleOption[];
    subtitleEpisode?: number;
    audio: AudioState;
    onAudioSelect: (index: number) => void;
    quality: QualityState;
    onQualitySelect: (choice: string) => void;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    isMobile: boolean;
}

/** Subtitles and settings over the room's video. Everyone has their own: nothing here is sent to the room. */
export function RoomPlayerOverlay({
    video, episodeId, subtitles, subtitleEpisode, audio, onAudioSelect, quality, onQualitySelect, isOpen, setIsOpen, isMobile,
}: RoomPlayerOverlayProps) {
    const [time, setTime] = useState(0);
    useEffect(() => {
        const update = () => setTime(video.currentTime);
        video.addEventListener('timeupdate', update);
        video.addEventListener('seeked', update);
        return () => {
            video.removeEventListener('timeupdate', update);
            video.removeEventListener('seeked', update);
        };
    }, [video]);

    const { currentSubtitleText, secondSubtitleText, isLoadingSubtitle, ...subtitle } = useSubtitleState({
        episodeId,
        movieTime: time,
        isAdActive: false,
        dbSubtitles: subtitles,
        setIsSettingsOpen: setIsOpen,
    });
    const choices = { audio, onAudioSelect, quality, onQualitySelect, subtitleEpisode, isSettingsOpen: isOpen, setIsSettingsOpen: setIsOpen };

    return (
        <>
            {/* Behind the player's controls, which also hold the preview frames, and lifted above the timeline while they show. */}
            {subtitles && <div className="absolute inset-0 z-30 pointer-events-none transition-transform duration-300 [.art-control-show_&]:-translate-y-14">
                <SubtitleDisplay
                    subtitleStatus={subtitle.subtitleStatus}
                    isLoadingSubtitle={isLoadingSubtitle}
                    subPosition={subtitle.subPosition}
                    currentSubtitleText={currentSubtitleText}
                    secondSubtitleText={secondSubtitleText}
                    subColor={subtitle.subColor}
                    secondSubColor={subtitle.secondSubColor}
                    subBgOpacity={subtitle.subBgOpacity}
                    subSize={subtitle.subSize}
                    subEdge={subtitle.subEdge}
                />
            </div>}
            <div className="room-ui absolute inset-0 z-[120] pointer-events-none">
            {isMobile ? (
                <div className="contents pointer-events-auto">
                    <MobileSettingsMenu
                        {...choices}
                        subtitles={subtitles ?? []}
                        subtitleStatus={subtitle.subtitleStatus}
                        setSubtitleStatus={subtitle.setSubtitleStatus}
                        secondSubtitleStatus={subtitle.secondSubtitleStatus}
                        setSecondSubtitleStatus={subtitle.setSecondSubtitleStatus}
                    />
                </div>
            ) : isOpen && (
                <>
                    <div className="absolute inset-0 pointer-events-auto" onClick={() => setIsOpen(false)} />
                    <div className="absolute right-4 bottom-14 pointer-events-auto">
                        <DesktopSettingsMenu {...choices} {...subtitle} dbSubtitles={subtitles ?? []} showSubtitles={!!subtitles} />
                    </div>
                </>
            )}
            </div>
        </>
    );
}
