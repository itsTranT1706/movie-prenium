import React from 'react';
import { Mic, Check, Pen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlayIcon, PauseIcon, SeekBackward10Icon, SeekForward10Icon,
  VolumeUpIcon, VolumeMuteIcon, FullscreenIcon, ExitFullscreenIcon,
  SettingsIcon, PrevEpisodeIcon, NextEpisodeIcon, PipIcon
} from '@/shared/components/icons';
import { PhePhimTooltip } from '@/shared/components/ui';
import { ProgressBar } from './progress-bar';
import type { PreviewTile } from '../../../lib/timeline-preview';
import type { AudioState } from '../../../lib/audio-tracks';
import type { QualityState } from '../../../lib/video-quality';
import { DesktopSettingsMenu } from './desktop-settings-menu';
import { formatServerName } from '@/shared/lib/utils';

export interface BottomControlBarProps {
  isFullscreen: boolean;
  isMobile: boolean;
  showControls: boolean;
  currentTime: number;
  duration: number;
  bufferedEnd: number;
  hoverTime: number | null;
  preview: PreviewTile[];
  hoverPosition: number;
  onSeekStart: (e: any) => void;
  onSeek: (e: any) => void;
  onSeekEnd: (e: any) => void;
  onMouseMove: (e: any) => void;
  onMouseLeave: () => void;
  handleControlInteraction: (e: React.SyntheticEvent | any) => void;
  
  onPrevEpisode?: () => void;
  hasPrevEpisode?: boolean;
  onNextEpisode?: () => void;
  hasNextEpisode?: boolean;
  
  isPlaying: boolean;
  handlePlayPause: () => void;
  seekBackward10: () => void;
  seekForward10: () => void;
  
  isMuted: boolean;
  volume: number;
  handleToggleMute: () => void;
  handleVolumeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  
  servers?: { id: string; name: string }[];
  serverName?: string;
  onServerSelect?: (id: string) => void;
  isServerDropdownOpen: boolean;
  setIsServerDropdownOpen: (open: boolean) => void;
  
  videoRef: React.RefObject<HTMLVideoElement | null>;
  preservedTimeRef: React.MutableRefObject<number>;
  wasPlayingRef: React.MutableRefObject<boolean>;
  
  togglePip: () => void;
  
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  subtitleStatus: string;
  setSubtitleStatus: (status: string) => void;
  secondSubtitleStatus: string;
  setSecondSubtitleStatus: (status: string) => void;
  dbSubtitles: any[];
  subtitleEpisode?: number;
  playbackRate: number;
  handleSpeedChange: (rate: number) => void;
  audio: AudioState;
  onAudioSelect: (index: number) => void;
  quality: QualityState;
  onQualitySelect: (choice: string) => void;
  isBilingualSidebarOpen: boolean;
  setIsBilingualSidebarOpen: (open: boolean) => void;
  subtitleInputRef: React.RefObject<HTMLInputElement | null>;
  handleLocalSubtitleUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  localSubtitleUrl: string | null;
  subColor: string;
  setSubColor: (c: string) => void;
  secondSubColor: string;
  setSecondSubColor: (c: string) => void;
  subBgOpacity: number;
  setSubBgOpacity: (o: number) => void;
  subEdge: string;
  setSubEdge: (e: string) => void;
  subSize: number;
  setSubSize: (s: number) => void;
  subPosition: number;
  setSubPosition: (p: number) => void;
  
  toggleFullscreen: () => void;
  skipIntroMarker?: any;
  showContributeButton?: boolean;
}

export const BottomControlBar = ({
  isFullscreen, isMobile, showControls,
  currentTime, duration, bufferedEnd, hoverTime, preview, hoverPosition,
  onSeekStart, onSeek, onSeekEnd, onMouseMove, onMouseLeave, handleControlInteraction,
  onPrevEpisode, hasPrevEpisode, onNextEpisode, hasNextEpisode,
  isPlaying, handlePlayPause, seekBackward10, seekForward10,
  isMuted, volume, handleToggleMute, handleVolumeChange,
  servers, serverName, onServerSelect, isServerDropdownOpen, setIsServerDropdownOpen,
  videoRef, preservedTimeRef, wasPlayingRef, togglePip,
  isSettingsOpen, setIsSettingsOpen,
  subtitleStatus, setSubtitleStatus, secondSubtitleStatus, setSecondSubtitleStatus, dbSubtitles, subtitleEpisode, playbackRate, handleSpeedChange, audio, onAudioSelect, quality, onQualitySelect,
  isBilingualSidebarOpen, setIsBilingualSidebarOpen, subtitleInputRef, handleLocalSubtitleUpload,
  localSubtitleUrl, subColor, setSubColor, secondSubColor, setSecondSubColor,
  subBgOpacity, setSubBgOpacity, subEdge, setSubEdge, subSize, setSubSize,
  subPosition, setSubPosition, toggleFullscreen, skipIntroMarker, showContributeButton
}: BottomControlBarProps) => {
  return (
    <div
      className={`flex flex-col gap-3 w-full mt-auto px-4 pb-4 ${(!isFullscreen && !isMobile) ? 'mb-0' : ''
        } ${showControls ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ paddingBottom: isFullscreen ? 'calc(16px + env(safe-area-inset-bottom))' : '16px' }}
      onTouchStart={handleControlInteraction}
      onTouchEnd={handleControlInteraction}
      onClick={handleControlInteraction}
      onDoubleClick={handleControlInteraction}
    >
      {/* Progress Bar & Time */}
      <ProgressBar
        currentTime={currentTime}
        duration={duration}
        bufferedEnd={bufferedEnd}
        hoverTime={hoverTime}
        preview={preview}
        hoverPosition={hoverPosition}
        isMobile={isMobile}
        onSeekStart={onSeekStart}
        onSeek={onSeek}
        onSeekEnd={onSeekEnd}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        skipIntroMarker={skipIntroMarker}
      />

      {/* Buttons Row */}
      <div className="flex items-center justify-between w-full">
        <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'}`}>
          {/* Previous Episode */}
          {onPrevEpisode && hasPrevEpisode && (
            <PhePhimTooltip text="Tập trước" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={onPrevEpisode}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                <PrevEpisodeIcon size={isMobile ? 24 : 32} strokeWidth={2} />
              </button>
            </PhePhimTooltip>
          )}

          {/* Play / Pause - Desktop Only */}
          {!isMobile && (
            <PhePhimTooltip text={isPlaying ? "Tạm dừng" : "Phát phim"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={handlePlayPause}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                {isPlaying ? <PauseIcon size={48} strokeWidth={1.5} /> : <PlayIcon size={48} strokeWidth={1.5} />}
              </button>
            </PhePhimTooltip>
          )}

          {/* Next Episode */}
          {onNextEpisode && hasNextEpisode && (
            <PhePhimTooltip text="Tập tiếp theo" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={onNextEpisode}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                <NextEpisodeIcon size={isMobile ? 24 : 32} strokeWidth={2} />
              </button>
            </PhePhimTooltip>
          )}

          {/* Seek Backward 10s - Desktop Only */}
          {!isMobile && (
            <PhePhimTooltip text="Lùi 10 giây" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={seekBackward10}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                <SeekBackward10Icon size={32} strokeWidth={2} />
              </button>
            </PhePhimTooltip>
          )}

          {/* Seek Forward 10s - Desktop Only */}
          {!isMobile && (
            <PhePhimTooltip text="Tới 10 giây" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={seekForward10}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                <SeekForward10Icon size={32} strokeWidth={2} />
              </button>
            </PhePhimTooltip>
          )}

          {/* Volume Control - Only show on desktop, always hidden on mobile */}
          {!isMobile && (
            <div className="flex items-center gap-2">
              <PhePhimTooltip text={isMuted || volume === 0 ? "Bật âm thanh" : "Tắt tiếng"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                <button
                  onClick={handleToggleMute}
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  {isMuted || volume === 0 ? <VolumeMuteIcon size={32} strokeWidth={2} /> : <VolumeUpIcon size={32} strokeWidth={2} />}
                </button>
              </PhePhimTooltip>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white transition-all outline-none"
                style={{
                  background: `linear-gradient(to right, white 0%, white ${isMuted ? 0 : volume * 100
                    }%, rgba(255, 255, 255, 0.2) ${isMuted ? 0 : volume * 100
                    }%, rgba(255, 255, 255, 0.2) 100%)`,
                }}
              />
            </div>
          )}
        </div>

        <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'} relative`}>
          {/* Server Selection - Desktop Only */}
          {servers && servers.length > 0 && onServerSelect && !isMobile && (
            <div className="relative">
              <PhePhimTooltip text="Đổi Server" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsServerDropdownOpen(!isServerDropdownOpen);
                  }}
                  className={`text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center justify-center p-1 ${isServerDropdownOpen ? 'text-white bg-white/10 rounded-full' : ''}`}
                >
                  <Mic size={32} strokeWidth={2} />
                </button>
              </PhePhimTooltip>

              <AnimatePresence>
                {isServerDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 5 }}
                    className="absolute bottom-full mb-2 right-0 bg-black/40 border border-white/10 rounded-xl p-3 shadow-2xl z-30 min-w-[150px] max-h-[200px] overflow-y-auto backdrop-blur-xl flex flex-col gap-1.5 custom-scrollbar"
                    onClick={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                  >
                    {servers.map((srv) => {
                      const isActive = serverName === srv.id;
                      return (
                        <button
                          key={srv.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            const video = videoRef.current;
                            if (video && video.currentTime > 0) {
                              preservedTimeRef.current = video.currentTime;
                              wasPlayingRef.current = !video.paused;
                            }
                            onServerSelect(srv.id);
                            setIsServerDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2 py-1.5 text-left rounded text-[10px] font-bold transition-all cursor-pointer ${isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                          <span>{formatServerName(srv.name)}</span>
                          {isActive && <Check size={14} strokeWidth={3} className="text-yellow-500" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Picture-in-Picture - Desktop Only */}
          {!isMobile && (
            <PhePhimTooltip text="Hình trong hình (PiP)" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={togglePip}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <PipIcon size={32} strokeWidth={2} />
              </button>
            </PhePhimTooltip>
          )}

          {/* Settings Trigger & Dropdown Group */}
          <div className="relative">
            <PhePhimTooltip text="Cài đặt" widthClass="w-max whitespace-nowrap" disabled={isMobile}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSettingsOpen(!isSettingsOpen);
                }}
                className={`text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center justify-center p-1 gap-1 ${isSettingsOpen ? 'text-white bg-white/10 rounded-full' : ''}`}
              >
                <SettingsIcon size={isMobile ? 24 : 32} strokeWidth={2} />
                {!isMobile && <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Auto</span>}
              </button>
            </PhePhimTooltip>

            {/* Settings Dropdown (Desktop Only) */}
            {!isMobile && (
              <DesktopSettingsMenu
                isSettingsOpen={isSettingsOpen}
                setIsSettingsOpen={setIsSettingsOpen}
                subtitleStatus={subtitleStatus}
                setSubtitleStatus={setSubtitleStatus}
                secondSubtitleStatus={secondSubtitleStatus}
                setSecondSubtitleStatus={setSecondSubtitleStatus}
                dbSubtitles={dbSubtitles}
                subtitleEpisode={subtitleEpisode}
                playbackRate={playbackRate}
                handleSpeedChange={handleSpeedChange}
                audio={audio}
                onAudioSelect={onAudioSelect}
                quality={quality}
                onQualitySelect={onQualitySelect}
                isBilingualSidebarOpen={isBilingualSidebarOpen}
                setIsBilingualSidebarOpen={setIsBilingualSidebarOpen}
                subtitleInputRef={subtitleInputRef}
                handleLocalSubtitleUpload={handleLocalSubtitleUpload}
                localSubtitleUrl={localSubtitleUrl}
                subColor={subColor}
                setSubColor={setSubColor}
                secondSubColor={secondSubColor}
                setSecondSubColor={setSecondSubColor}
                subBgOpacity={subBgOpacity}
                setSubBgOpacity={setSubBgOpacity}
                subEdge={subEdge}
                setSubEdge={setSubEdge}
                subSize={subSize}
                setSubSize={setSubSize}
                subPosition={subPosition}
                setSubPosition={setSubPosition}
                showContributeButton={showContributeButton}
                onContributeClick={() => {
                  if (skipIntroMarker) skipIntroMarker.startMarking(currentTime);
                }}
              />
            )}
          </div>

          {/* Fullscreen */}
          <PhePhimTooltip text={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"} widthClass="w-max whitespace-nowrap" disabled={isMobile}>
            <button
              onClick={toggleFullscreen}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? <ExitFullscreenIcon size={isMobile ? 24 : 32} strokeWidth={2} /> : <FullscreenIcon size={isMobile ? 24 : 32} strokeWidth={2} />}
            </button>
          </PhePhimTooltip>
        </div>
      </div>
    </div>
  );
};
