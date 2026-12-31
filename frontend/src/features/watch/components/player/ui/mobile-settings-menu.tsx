import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Pen } from 'lucide-react';
import { PipIcon } from '@/shared/components/icons';
import type { AudioState } from '../../../lib/audio-tracks';
import { AUTO_QUALITY, qualityLabel, type QualityState } from '../../../lib/video-quality';
import type { SubtitleOption } from '../../../lib/subtitle-choice';
import { formatServerName } from '@/shared/lib/utils';

interface MobileSettingsMenuProps {
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  servers?: { id: string; name: string }[];
  serverName?: string;
  onServerSelect?: (id: string) => void;
  playbackRate?: number;
  /** Missing in a room, where everybody plays at the same speed. */
  handleSpeedChange?: (rate: number) => void;
  subtitles: SubtitleOption[];
  subtitleStatus: string;
  setSubtitleStatus: (status: string) => void;
  secondSubtitleStatus: string;
  setSecondSubtitleStatus: (status: string) => void;
  subtitleEpisode?: number;
  audio: AudioState;
  onAudioSelect: (index: number) => void;
  quality: QualityState;
  onQualitySelect: (choice: string) => void;
  isIOS?: boolean;
  useNativeApplePlayer?: boolean;
  setUseNativeApplePlayer?: (val: boolean) => void;
  togglePip?: () => void;
  showContributeButton?: boolean;
  onContributeClick?: () => void;
}

export const MobileSettingsMenu = ({
  isSettingsOpen,
  setIsSettingsOpen,
  servers = [],
  serverName,
  onServerSelect,
  playbackRate,
  handleSpeedChange,
  subtitles,
  subtitleStatus,
  setSubtitleStatus,
  secondSubtitleStatus,
  setSecondSubtitleStatus,
  subtitleEpisode,
  audio,
  onAudioSelect,
  quality,
  onQualitySelect,
  isIOS,
  useNativeApplePlayer,
  setUseNativeApplePlayer,
  togglePip,
  showContributeButton,
  onContributeClick,
}: MobileSettingsMenuProps) => {
  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            e.stopPropagation();
            setIsSettingsOpen(false);
          }}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            className={`bg-zinc-900 border border-white/10 rounded-2xl p-4 sm:p-6 w-full max-w-md max-h-full shadow-2xl flex flex-col gap-4 landscape:max-h-[90vh] overflow-y-auto ${servers.length > 0 ? 'landscape:flex-row landscape:max-w-3xl' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Column in Landscape, or Top in Portrait */}
            <div className="flex-1 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-white font-black text-sm uppercase tracking-wider">Cài đặt</h3>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Server Selection Section */}
              {servers.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    📺 Nguồn phát
                  </span>
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {servers.map((srv) => {
                      const isActive = serverName === srv.name;
                      return (
                        <button
                          key={srv.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onServerSelect?.(srv.id);
                            setIsSettingsOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-black shadow-lg'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">{formatServerName(srv.name)}</span>
                          {isActive && <Check size={10} strokeWidth={3} className="text-black shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column in Landscape, or Bottom in Portrait */}
            <div className={`flex-1 flex flex-col gap-4 justify-between ${servers.length > 0 ? 'landscape:border-l landscape:border-white/10 landscape:pl-6' : ''}`}>
              {subtitles.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    💬 Phụ đề{subtitleEpisode ? ` · Tập ${subtitleEpisode}` : ''}
                  </span>
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {[{ id: 'off', label: 'Tắt' }, ...subtitles].map((sub) => {
                      const isActive = sub.id === subtitleStatus;
                      return (
                        <button
                          key={sub.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSubtitleStatus(sub.id);
                            setIsSettingsOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-black shadow-lg'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          {isActive && <Check size={10} strokeWidth={3} className="text-black shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {subtitles.length > 1 && subtitleStatus !== 'off' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    💬 Phụ đề 2 (Song ngữ)
                  </span>
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {[{ id: 'off', label: 'Tắt' }, ...subtitles.filter((sub) => sub.id !== subtitleStatus)].map((sub) => {
                      const isActive = sub.id === secondSubtitleStatus;
                      return (
                        <button
                          key={sub.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSecondSubtitleStatus(sub.id);
                            setIsSettingsOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-black shadow-lg'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          {isActive && <Check size={10} strokeWidth={3} className="text-black shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {audio.tracks.length > 1 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    🔊 Âm thanh
                  </span>
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {audio.tracks.map((track, index) => {
                      const isActive = index === audio.current;
                      return (
                        <button
                          key={index}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAudioSelect(index);
                            setIsSettingsOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-black shadow-lg'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">{track.name}</span>
                          {isActive && <Check size={10} strokeWidth={3} className="text-black shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {quality.options.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    🎞️ Chất lượng
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[AUTO_QUALITY, ...quality.options].map((option) => (
                      <button
                        key={option}
                        onClick={(e) => {
                          e.stopPropagation();
                          onQualitySelect(option);
                          setIsSettingsOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg text-center text-[10px] font-black transition-all cursor-pointer ${
                          option === quality.chosen
                            ? 'bg-white text-black shadow-lg'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {qualityLabel(option, option === quality.chosen ? quality.playing : null)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Playback Speed Section */}
              {handleSpeedChange && <div className="flex flex-col gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                  ⏱️ Tốc độ phát
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => {
                    const isActive = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeedChange(rate);
                          setIsSettingsOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg text-center text-[10px] font-black transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white text-black shadow-lg'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {rate === 1.0 ? 'Chuẩn' : `${rate}x`}
                      </button>
                    );
                  })}
                </div>
              </div>}

              {/* Contribute Skip Intro */}
              {showContributeButton && (
                <div className="flex flex-col gap-3 border-t border-white/10 pt-3 landscape:border-t-0 landscape:pt-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsSettingsOpen(false);
                      onContributeClick?.();
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 active:bg-white/20 text-white py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer border border-white/10"
                  >
                    <Pen size={14} />
                    <span>Góp ý mở đầu</span>
                  </button>
                </div>
              )}

              {/* PiP Trigger Section */}
              {togglePip && <div className="flex flex-col gap-3 border-t border-white/10 pt-3 landscape:border-t-0 landscape:pt-0">
                {/* Native iOS Player Toggle */}
                {isIOS && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                      🍎 Trình phát Apple (Native)
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextVal = !useNativeApplePlayer;
                        setUseNativeApplePlayer?.(nextVal);
                        localStorage.setItem('phephim_use_native_apple_player', nextVal.toString());
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        useNativeApplePlayer ? 'bg-[#e50914]' : 'bg-white/10'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          useNativeApplePlayer ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePip();
                    setIsSettingsOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 active:bg-white/20 text-white py-2 rounded-xl text-[11px] font-black transition-all cursor-pointer border border-white/10"
                >
                  <PipIcon size={14} />
                  <span>Hình trong hình (PiP)</span>
                </button>
              </div>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
