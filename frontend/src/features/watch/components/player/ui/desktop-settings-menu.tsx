import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AudioLines, MonitorPlay, ChevronRight, ChevronLeft, Subtitles, Gauge, Check, Settings, Upload, Pen } from 'lucide-react';
import type { AudioState } from '../../../lib/audio-tracks';
import { AUTO_QUALITY, qualityLabel, type QualityState } from '../../../lib/video-quality';
import { DEFAULT_SUBTITLE_STYLE, SUBTITLE_COLORS } from '../../../lib/subtitle-style';
import { SettingsSelect } from './settings-select';

interface SubtitleTrack {
  id: string;
  language?: string;
  label?: string;
  isDefault?: boolean;
}

interface DesktopSettingsMenuProps {
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  subtitleStatus: string;
  setSubtitleStatus: (status: string) => void;
  secondSubtitleStatus: string;
  setSecondSubtitleStatus: (status: string) => void;
  dbSubtitles: SubtitleTrack[];
  /** False where subtitles cannot be shown at the right moment. */
  showSubtitles?: boolean;
  /** Set for a series: the listed subtitles belong to this episode only. */
  subtitleEpisode?: number;
  playbackRate?: number;
  /** Missing in a room, where everybody plays at the same speed. */
  handleSpeedChange?: (rate: number) => void;
  audio: AudioState;
  onAudioSelect: (index: number) => void;
  quality: QualityState;
  onQualitySelect: (choice: string) => void;
  isBilingualSidebarOpen?: boolean;
  setIsBilingualSidebarOpen?: (open: boolean) => void;
  subtitleInputRef: React.RefObject<HTMLInputElement | null>;
  handleLocalSubtitleUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  localSubtitleUrl: string | null;
  subColor: string;
  setSubColor: (color: string) => void;
  secondSubColor: string;
  setSecondSubColor: (color: string) => void;
  subBgOpacity: number;
  setSubBgOpacity: (opacity: number) => void;
  subEdge: string;
  setSubEdge: (edge: string) => void;
  subSize: number;
  setSubSize: (size: number) => void;
  subPosition: number;
  setSubPosition: (pos: number) => void;
  showContributeButton?: boolean;
  onContributeClick?: () => void;
}

const ColorRow = ({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) => (
  <div>
    <div className="text-[10px] text-zinc-500 mb-1.5 font-semibold tracking-wide">{label}</div>
    <div className="flex gap-2">
      {SUBTITLE_COLORS.map((color) => (
        <button
          key={color}
          aria-label={`${label} ${color}`}
          aria-pressed={value === color}
          onClick={(e) => {
            e.stopPropagation();
            onChange(color);
          }}
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
            value === color ? 'border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]' : 'border-white/20'
          }`}
          style={{ backgroundColor: color }}
        >
          {value === color && <Check size={14} className="text-black" />}
        </button>
      ))}
    </div>
  </div>
);

export const DesktopSettingsMenu = ({
  isSettingsOpen,
  setIsSettingsOpen,
  subtitleStatus,
  setSubtitleStatus,
  secondSubtitleStatus,
  setSecondSubtitleStatus,
  dbSubtitles,
  showSubtitles = true,
  subtitleEpisode,
  playbackRate = 1,
  handleSpeedChange,
  audio,
  onAudioSelect,
  quality,
  onQualitySelect,
  isBilingualSidebarOpen,
  setIsBilingualSidebarOpen,
  subtitleInputRef,
  handleLocalSubtitleUpload,
  localSubtitleUrl,
  subColor,
  setSubColor,
  secondSubColor,
  setSecondSubColor,
  subBgOpacity,
  setSubBgOpacity,
  subEdge,
  setSubEdge,
  subSize,
  setSubSize,
  subPosition,
  setSubPosition,
  showContributeButton,
  onContributeClick,
}: DesktopSettingsMenuProps) => {
  const [settingsView, setSettingsView] = useState<'main' | 'audio' | 'quality' | 'speed' | 'subtitle' | 'subtitle-style'>('main');

  // Reset to main view when menu opens
  useEffect(() => {
    if (isSettingsOpen) {
      setSettingsView('main');
    }
  }, [isSettingsOpen]);

  if (!isSettingsOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 5 }}
        className={`absolute bottom-full mb-2 right-0 bg-zinc-950/50 border border-white/10 rounded-xl p-2 shadow-2xl z-30 ${
          settingsView === 'subtitle' || settingsView === 'subtitle-style' ? 'w-[420px]' : 'w-[300px]'
        } backdrop-blur-md flex flex-col overflow-hidden transition-all duration-300`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <AnimatePresence mode="wait">
          {settingsView === 'main' ? (
            <motion.div
              key="main"
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -10, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col"
            >
              {showSubtitles && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSettingsView('subtitle');
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <div className="flex items-center gap-3">
                    <Subtitles size={16} />
                    <span>Phụ đề</span>
                  </div>
                  <div className="flex items-center gap-1 text-zinc-400">
                    <span>
                      {subtitleStatus === 'off'
                        ? 'Tắt'
                        : subtitleStatus === 'local'
                        ? 'Sub tải lên'
                        : dbSubtitles.find((s) => s.id === subtitleStatus)?.label ||
                          dbSubtitles.find((s) => s.id === subtitleStatus)?.language ||
                          'Tắt'}
                    </span>
                    <ChevronRight size={16} />
                  </div>
                </button>
              )}

              {audio.tracks.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSettingsView('audio');
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <div className="flex items-center gap-3 shrink-0">
                    <AudioLines size={16} className="text-zinc-400" />
                    <span>Âm thanh</span>
                  </div>
                  <div className="flex min-w-0 items-center gap-1 text-zinc-400">
                    <span className="truncate">{audio.tracks[audio.current]?.name}</span>
                    <ChevronRight size={16} className="shrink-0" />
                  </div>
                </button>
              )}

              {quality.options.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSettingsView('quality');
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <div className="flex items-center gap-3">
                    <MonitorPlay size={16} className="text-zinc-400" />
                    <span>Chất lượng</span>
                  </div>
                  <div className="flex items-center gap-1 text-zinc-400">
                    <span>{qualityLabel(quality.chosen, quality.playing)}</span>
                    <ChevronRight size={16} />
                  </div>
                </button>
              )}

              {handleSpeedChange && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSettingsView('speed');
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <div className="flex items-center gap-3">
                    <Gauge size={16} className="text-zinc-400" />
                    <span>Tốc độ phát</span>
                  </div>
                  <div className="flex items-center gap-1 text-zinc-400">
                    <span>{playbackRate === 1.0 ? 'Chuẩn' : `${playbackRate}x`}</span>
                    <ChevronRight size={16} />
                  </div>
                </button>
              )}

              {showContributeButton && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsSettingsOpen(false); // Close settings panel
                    onContributeClick?.();
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <div className="flex items-center gap-3">
                    <Pen size={16} className="text-zinc-400" />
                    <span>Góp ý Intro</span>
                  </div>
                  <ChevronRight size={16} className="text-zinc-400" />
                </button>
              )}
            </motion.div>
          ) : settingsView === 'audio' ? (
            <motion.div
              key="audio"
              initial={{ x: 10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 10, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col pb-2"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsView('main');
                }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/10 text-left rounded-t-xl text-sm font-black transition-all cursor-pointer text-white hover:bg-white/5"
              >
                <ChevronLeft size={18} strokeWidth={3} />
                <span>Âm thanh</span>
              </button>
              <div className="flex max-h-[240px] flex-col overflow-y-auto custom-scrollbar" role="radiogroup" aria-label="Âm thanh">
                {audio.tracks.map((track, index) => (
                  <button
                    key={index}
                    role="radio"
                    aria-checked={index === audio.current}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAudioSelect(index);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer hover:bg-white/10 ${
                      index === audio.current ? 'text-white' : 'text-zinc-300'
                    }`}
                  >
                    <span className="truncate">{track.name}</span>
                    {index === audio.current && <Check size={16} className="shrink-0" />}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : settingsView === 'quality' ? (
            <motion.div
              key="quality"
              initial={{ x: 10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 10, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col pb-2"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsView('main');
                }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/10 text-left rounded-t-xl text-sm font-black transition-all cursor-pointer text-white hover:bg-white/5"
              >
                <ChevronLeft size={18} strokeWidth={3} />
                <span>Chất lượng</span>
              </button>
              <div className="flex max-h-[240px] flex-col overflow-y-auto custom-scrollbar" role="radiogroup" aria-label="Chất lượng">
                {[AUTO_QUALITY, ...quality.options].map((option) => (
                  <button
                    key={option}
                    role="radio"
                    aria-checked={option === quality.chosen}
                    onClick={(e) => {
                      e.stopPropagation();
                      onQualitySelect(option);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left rounded-xl text-xs font-bold transition-all cursor-pointer hover:bg-white/10 ${
                      option === quality.chosen ? 'text-white' : 'text-zinc-300'
                    }`}
                  >
                    <span>{qualityLabel(option, option === quality.chosen ? quality.playing : null)}</span>
                    {option === quality.chosen && <Check size={16} className="shrink-0" />}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : settingsView === 'speed' && handleSpeedChange ? (
            <motion.div
              key="speed"
              initial={{ x: 10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 10, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col pb-2"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsView('main');
                }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/10 text-left rounded-t-xl text-sm font-black transition-all cursor-pointer text-white hover:bg-white/5"
              >
                <ChevronLeft size={18} strokeWidth={3} />
                <span>Tốc độ phát</span>
              </button>

              {/* Current Speed Text */}
              <div className="text-center font-bold text-lg text-white mb-4">
                {playbackRate.toFixed(2)}x
              </div>

              {/* Slider Row */}
              <div className="flex items-center gap-4 px-4 mb-6">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSpeedChange(Math.max(0.25, playbackRate - 0.05));
                  }}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-2xl shrink-0 transition-colors cursor-pointer"
                >
                  -
                </button>

                <input
                  type="range"
                  min="0.25"
                  max="3"
                  step="0.05"
                  value={playbackRate}
                  onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none transition-all focus:outline-none focus:ring-0"
                  onClick={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                />

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSpeedChange(Math.min(3.0, playbackRate + 0.05));
                  }}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xl shrink-0 transition-colors cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Quick Pills */}
              <div className="flex items-start justify-center gap-2 px-2">
                {[1.0, 1.25, 1.5, 2.0, 3.0].map((rate) => (
                  <div key={rate} className="flex flex-col items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeedChange(rate);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                        playbackRate === rate
                          ? 'bg-white/20 text-white'
                          : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                      } flex items-center gap-1 cursor-pointer`}
                    >
                      {rate === 3.0 && (
                        <span className="bg-red-600 text-white text-[8px] px-1 rounded font-black">
                          P
                        </span>
                      )}
                      {rate.toString().replace('.', ',')}
                    </button>
                    {rate === 1.0 && (
                      <span className="text-[10px] text-zinc-400 font-medium">Chuẩn</span>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          ) : settingsView === 'subtitle' || settingsView === 'subtitle-style' ? (
            <motion.div
              key="subtitle-container"
              initial={{ x: 10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 10, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col pb-2"
            >
              <div className="flex items-center justify-between px-4 py-3 mb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSettingsView('main');
                    }}
                    className="flex items-center gap-1 text-sm font-black text-white hover:text-yellow-400 transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={18} strokeWidth={3} /> Phụ đề{subtitleEpisode ? ` · Tập ${subtitleEpisode}` : ''}
                  </button>
                </div>
                <div className="flex items-center gap-1 bg-transparent rounded-full p-1 border border-white/50">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (subtitleStatus === 'off') setSubtitleStatus(dbSubtitles[0]?.id || 'local');
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                      subtitleStatus !== 'off' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'
                    }`}
                  >
                    Bật
                  </button>
                  {setIsBilingualSidebarOpen && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsBilingualSidebarOpen(!isBilingualSidebarOpen);
                        setIsSettingsOpen(false);
                      }}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                        isBilingualSidebarOpen ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'
                      }`}
                    >
                      Timeline
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSubtitleStatus('off');
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                      subtitleStatus === 'off' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/20'
                    }`}
                  >
                    Tắt
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSettingsView(settingsView === 'subtitle' ? 'subtitle-style' : 'subtitle');
                    }}
                    className={`w-6 h-6 ml-1 flex items-center justify-center rounded-full transition-colors cursor-pointer border ${
                      settingsView === 'subtitle-style'
                        ? 'bg-transparent border-white text-white'
                        : 'border-transparent text-white hover:border-white/50'
                    }`}
                  >
                    <Settings size={12} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 p-4 max-h-[350px] overflow-y-auto custom-scrollbar">
                {settingsView === 'subtitle' ? (
                  <>
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">
                        Phụ đề 1
                      </div>
                      <div className="bg-transparent rounded-xl border border-white/50 p-1 flex flex-col gap-0.5">
                        <input
                          type="file"
                          ref={subtitleInputRef}
                          accept=".vtt,.srt"
                          className="hidden"
                          onChange={handleLocalSubtitleUpload}
                        />
                        {dbSubtitles.map((sub) => (
                          <button
                            key={sub.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSubtitleStatus(sub.id);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              subtitleStatus === sub.id
                                ? 'bg-white/20 text-white shadow-sm'
                                : 'text-white hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            <span>{sub.label || sub.language}</span>
                            {subtitleStatus === sub.id && <Check size={14} strokeWidth={3} />}
                          </button>
                        ))}
                        {localSubtitleUrl && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSubtitleStatus('local');
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              subtitleStatus === 'local'
                                ? 'bg-white/20 text-white shadow-sm'
                                : 'text-white hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            <span>Tệp tải lên</span>
                            {subtitleStatus === 'local' && <Check size={14} strokeWidth={3} />}
                          </button>
                        )}
                        {dbSubtitles.length === 0 && !localSubtitleUrl && (
                          <div className="w-full text-center py-4 text-xs text-zinc-500 font-bold">
                            {subtitleEpisode ? `Tập ${subtitleEpisode} chưa có phụ đề` : 'Chưa có phụ đề'}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          subtitleInputRef.current?.click();
                        }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-2 text-center rounded-lg text-xs font-bold transition-all cursor-pointer bg-transparent border border-white/50 text-white hover:bg-white/20"
                      >
                        <Upload size={14} /> Tải Sub lên
                      </button>
                    </div>
                    <div className="flex-1 flex flex-col gap-2 border-l border-white/10 pl-4">
                      <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">
                        Phụ đề 2 (Song ngữ)
                      </div>
                      <div className="bg-transparent rounded-xl border border-white/50 p-1 flex flex-col gap-0.5">
                        {dbSubtitles.length > 0 && [{ id: 'off', label: 'Tắt', language: '' }, ...dbSubtitles].map((sub) => {
                          const isActive = secondSubtitleStatus === sub.id;
                          return (
                            <button
                              key={sub.id}
                              // Needs a first subtitle, in another language.
                              disabled={subtitleStatus === 'off' || sub.id === subtitleStatus}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSecondSubtitleStatus(sub.id);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-bold text-white transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                isActive ? 'bg-white/20 shadow-sm' : 'enabled:hover:bg-white/10 border border-transparent'
                              }`}
                            >
                              <span>{sub.label || sub.language}</span>
                              {isActive && <Check size={14} strokeWidth={3} />}
                            </button>
                          );
                        })}
                        {dbSubtitles.length === 0 && (
                          <div className="w-full text-center py-4 text-xs text-zinc-500 font-bold">
                            {subtitleEpisode ? `Tập ${subtitleEpisode} chưa có phụ đề` : 'Chưa có phụ đề'}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full flex flex-col gap-4">
                    <ColorRow label="Màu chữ" value={subColor} onChange={setSubColor} />
                    {secondSubtitleStatus !== 'off' && (
                      <ColorRow label="Màu dòng 2" value={secondSubColor} onChange={setSecondSubColor} />
                    )}

                    <div className="flex gap-4">
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">
                            Nền
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {[
                            { l: 'Mờ', v: 65 },
                            { l: 'Đậm', v: 95 },
                            { l: 'Tắt', v: 0 },
                          ].map((bg) => (
                            <button
                              key={bg.v}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSubBgOpacity(bg.v);
                              }}
                              className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                                subBgOpacity === bg.v
                                  ? 'bg-white text-black border-white'
                                  : 'bg-transparent border-white/50 text-white hover:bg-white/10'
                              }`}
                            >
                              {bg.l}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="text-[10px] text-zinc-500 mb-1 font-semibold tracking-wide">
                          Viền
                        </div>
                        <SettingsSelect
                          value={subEdge}
                          onChange={setSubEdge}
                          options={[
                            { value: 'shadow', label: 'Đổ bóng' },
                            { value: 'stroke', label: 'Viền cứng' },
                            { value: 'none', label: 'Không' },
                          ]}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">
                          Cỡ chữ chính
                        </div>
                        <div className="text-[10px] font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">
                          {Math.round((subSize / DEFAULT_SUBTITLE_STYLE.subSize) * 100)}%
                        </div>
                      </div>
                      <input
                        type="range"
                        min="20"
                        max="76"
                        step="1"
                        value={subSize}
                        onChange={(e) => setSubSize(parseInt(e.target.value))}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <div className="text-[10px] text-zinc-500 font-semibold tracking-wide">
                          Vị trí dòng
                        </div>
                        <div className="text-[10px] font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">
                          {subPosition}%
                        </div>
                      </div>
                      <input
                        type="range"
                        min="-20"
                        max="80"
                        step="1"
                        value={subPosition}
                        onChange={(e) => setSubPosition(parseInt(e.target.value))}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
};
