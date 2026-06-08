'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, Info, Sliders, FlaskConical, MonitorPlay, ImageOff } from 'lucide-react';
import * as PhePhimIcons from '@/shared/components/icons';
import * as PhePhimDemoIcons from '@/shared/components/icons/phephim-icons-demo';
import { PhePhimTooltip, MovieCard } from '@/shared/components/ui';

type IconName = keyof typeof PhePhimIcons;
type DemoIconName = keyof typeof PhePhimDemoIcons;

const TOOLTIPS: Record<string, string> = {
  PlayIcon: 'Phat video',
  PauseIcon: 'Tam dung video',
  SeekBackward10Icon: 'Tua lai 10 giay',
  SeekForward10Icon: 'Tua di 10 giay',
  VolumeUpIcon: 'Am luong (Bat)',
  VolumeMuteIcon: 'Am luong (Tat tieng)',
  FullscreenIcon: 'Xem toan man hinh',
  ExitFullscreenIcon: 'Thoat toan man hinh',
  WatchTogetherIcon: 'Xem chung cung ban be',
  SettingsIcon: 'Cai dat trinh phat',
  PipIcon: 'Xem anh trong anh (PiP)',
  PrevEpisodeIcon: 'Tap phim truoc',
  NextEpisodeIcon: 'Tap phim tiep theo',
  EpisodeListIcon: 'Danh sach cac tap phim',
  SearchFilterIcon: 'Tim kiem bo loc',
  ScheduleIcon: 'Lich chieu phim moi',
  TopicIcon: 'Chu de thao luan',
  CommentIcon: 'Binh luan thao luan',
  VolumeSlider: 'Dieu chinh am luong',
  SubtitleIcon: 'Bat/tat phu de cho video',
  QualityBadgeIcon: 'Huy hieu chat luong HD / 4K',
  TheaterModeIcon: 'Che do rap chieu phim (ambient)',
  SleepTimerIcon: 'Hen gio tat phim tu dong',
  PlaybackSpeedIcon: 'Dieu chinh toc do phat',
  ChaptersIcon: 'Danh sach moc chuong / phan canh',
  HomeIcon: 'Trang chu',
  NotificationIcon: 'Thong bao',
};

export default function IconsDevPage() {
  const [iconSize, setIconSize] = useState<number>(36);
  const [strokeWidth, setStrokeWidth] = useState<number>(2);
  const [activeColor, setActiveColor] = useState<string>('#ffffff');
  const [bgType, setBgType] = useState<'dark' | 'black' | 'cinema'>('dark');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const colors = [
    { name: 'Pure White', value: '#ffffff' },
    { name: 'PhePhim Red', value: '#e50914' },
    { name: 'Prime Blue', value: '#1a98ff' },
    { name: 'Cinema Gold', value: '#ffad1f' },
    { name: 'Muted Gray', value: '#9ca3af' },
  ];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getIconTag = (name: string) =>
    `<${name} size={${iconSize}} strokeWidth={${strokeWidth}} />`;

  const bgClass =
    bgType === 'black'
      ? 'bg-[#050505] text-[#eaeaea]'
      : bgType === 'cinema'
      ? 'bg-gradient-to-b from-[#140202] to-[#070101] text-[#eaeaea]'
      : 'bg-[#0f0f12] text-[#eaeaea]';

  const renderIconCard = (key: string, variant: 'prod' | 'demo') => {
    const IconComponent = (
      variant === 'prod'
        ? (PhePhimIcons as Record<string, React.ComponentType<any>>)[key]
        : (PhePhimDemoIcons as Record<string, React.ComponentType<any>>)[key]
    );
    if (!IconComponent) return null;
    const tag = getIconTag(key);
    const isCopied = copiedId === key;
    const tooltip = TOOLTIPS[key] ?? 'Thanh phan giao dien';
    const subtitle = variant === 'prod' ? 'PhePhim UI' : 'Demo Preview';

    return (
      <motion.div
        key={`${variant}-${key}`}
        whileHover={{ y: -4 }}
        className={`group relative rounded-2xl p-6 transition-all duration-300 flex flex-col items-center justify-between min-h-[170px] border ${
          variant === 'demo'
            ? 'bg-amber-500/[0.02] hover:bg-amber-500/[0.05] border-amber-500/10 hover:border-amber-500/30'
            : 'bg-white/[0.01] hover:bg-white/[0.03] border-white/5 hover:border-white/10'
        }`}
      >
        <button
          onClick={() => handleCopy(tag, key)}
          className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          title="Copy import tag"
        >
          {isCopied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="flex-1 flex items-center justify-center p-4">
          <PhePhimTooltip text={tooltip}>
            <IconComponent
              size={iconSize}
              strokeWidth={strokeWidth}
              style={{ color: activeColor }}
              className="transition-all duration-300"
            />
          </PhePhimTooltip>
        </div>

        <div className="w-full text-center mt-3">
          <div className="text-xs font-semibold text-white tracking-wide font-mono select-all">
            {key}
          </div>
          <div
            className={`text-[10px] mt-1 select-none font-bold uppercase tracking-widest ${
              variant === 'demo' ? 'text-amber-400/80' : 'text-gray-500'
            }`}
          >
            {subtitle}
          </div>
        </div>

        <AnimatePresence>
          {isCopied && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute inset-0 bg-black/90 rounded-2xl flex flex-col items-center justify-center gap-1.5 p-4 border border-emerald-500/30"
            >
              <Check className="w-6 h-6 text-emerald-400 animate-bounce" />
              <span className="text-xs font-semibold text-white">Copied JSX Tag!</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 font-sans ${bgClass}`}>
      {bgType === 'cinema' && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-950/20 via-transparent to-transparent pointer-events-none" />
      )}

      <header className="relative border-b border-white/5 backdrop-blur-md bg-black/20 sticky top-0 z-50 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(229,9,20,0.5)]">
            PP
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
              PhePhim Platform Icons
            </h1>
            <p className="text-xs text-gray-400">Cinematic Design System Core V1</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm bg-white/5 rounded-full px-4 py-1.5 border border-white/10 text-gray-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Lucide Compatible Spec
          </span>
          <span className="text-gray-600">|</span>
          <span>viewBox: 24x24</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <section className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-6 h-fit sticky top-28 backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-white/5">
            <Sliders className="w-4 h-4 text-red-500" />
            <h2 className="font-semibold text-white">Icon Adjustments</h2>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Size</span>
              <span className="text-red-400 font-mono font-medium">{iconSize}px</span>
            </div>
            <input
              type="range"
              min="16"
              max="96"
              value={iconSize}
              onChange={(e) => setIconSize(Number(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Stroke Weight</span>
              <span className="text-red-400 font-mono font-medium">{strokeWidth}px</span>
            </div>
            <input
              type="range"
              min="1"
              max="4"
              step="0.5"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
          </div>

          <div className="space-y-3 mb-6">
            <label className="text-sm text-gray-400">Icon Color</label>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((color) => (
                <button
                  key={color.value}
                  onClick={() => setActiveColor(color.value)}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                  className={`w-7 h-7 rounded-full border-2 transition-all duration-300 ${
                    activeColor === color.value
                      ? 'border-white scale-110 shadow-lg'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm text-gray-400">Preview Backdrop</label>
            <div className="grid grid-cols-3 gap-2">
              {(['dark', 'black', 'cinema'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setBgType(type)}
                  className={`px-3 py-2 text-xs rounded-lg border font-medium capitalize transition-all ${
                    bgType === type
                      ? 'bg-white/10 border-red-500 text-white shadow-md'
                      : 'bg-white/[0.02] border-white/5 text-gray-400 hover:bg-white/5'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Main */}
        <section className="lg:col-span-3 space-y-10">
          {/* Banner */}
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-gray-300">
              <span className="font-semibold text-white">Interactive Preview:</span> Click any
              icon card to copy its JSX tag. Production icons are imported from{' '}
              <code className="text-amber-300/90">@/shared/components/icons</code>.
            </div>
          </div>

          {/* ============== PRODUCTION ICONS ============== */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-5 bg-red-500 rounded-full" />
                <h2 className="text-base font-bold text-white tracking-wide">
                  Production Icons
                </h2>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest">
                  Live
                </span>
              </div>
              <span className="text-xs text-gray-500 font-mono">
                {Object.keys(PhePhimIcons).length} icons
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {Object.keys(PhePhimIcons).map((key) => renderIconCard(key, 'prod'))}
            </div>
          </div>

          {/* ============== DEMO ICONS ============== */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-5 bg-amber-500 rounded-full" />
                <h2 className="text-base font-bold text-white tracking-wide">Demo Icons</h2>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest">
                  Preview Only
                </span>
              </div>
              <span className="text-xs text-gray-500 font-mono">
                {Object.keys(PhePhimDemoIcons).length} icons
              </span>
            </div>

            <div className="bg-amber-500/[0.04] border border-amber-500/15 rounded-xl p-4 flex items-start gap-3 mb-4">
              <FlaskConical className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-sm text-gray-300">
                <span className="font-semibold text-amber-200">Experimental Sandbox:</span> These
                icons live in{' '}
                <code className="text-amber-300/90">
                  @/shared/components/icons/phephim-icons-demo.tsx
                </code>{' '}
                and are <span className="font-bold text-amber-200">NOT</span> exported from the
                public icons barrel — they cannot leak into production code.
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {Object.keys(PhePhimDemoIcons).map((key) => renderIconCard(key, 'demo'))}
            </div>
          </div>

          {/* ============== MOVIE CARD FALLBACK SYSTEM PREVIEW ============== */}
          <div className="pt-10 border-t border-white/5">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-5 bg-indigo-500 rounded-full" />
                <h2 className="text-base font-bold text-white tracking-wide">
                  Cinematic Fallback System
                </h2>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest">
                  Active
                </span>
              </div>
            </div>

            <div className="bg-indigo-500/[0.04] border border-indigo-500/15 rounded-xl p-4 flex items-start gap-3 mb-8">
              <MonitorPlay className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div className="text-sm text-gray-300">
                <span className="font-semibold text-indigo-200">Multi-Variant Support:</span> Hệ thống hiện đã hỗ trợ giao diện fallback tối giản cho cả ảnh dọc (Poster) và ảnh ngang (Backdrop).
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
              {/* Vertical Fallback (Poster) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">Vertical (Poster 2:3)</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-500">layout="poster"</span>
                </div>
                
                <div className="max-w-[200px]">
                  <MovieCard 
                    movie={{
                      id: 'fallback-v',
                      title: 'Vertical Fallback Demo',
                      posterUrl: '', // Trigger fallback
                      year: 2024
                    }}
                    layout="poster"
                    enablePreview={false}
                  />
                </div>
                <p className="text-[11px] text-gray-500 italic">Dùng cho danh sách phim, kết quả tìm kiếm...</p>
              </div>

              {/* Horizontal Fallback (Backdrop) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">Horizontal (Backdrop 16:10)</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-500">layout="backdrop"</span>
                </div>
                
                <div className="w-full max-w-[320px]">
                  <MovieCard 
                    movie={{
                      id: 'fallback-h',
                      title: 'Horizontal Fallback Demo',
                      backdropUrl: '', // Trigger fallback
                      originalTitle: 'Cinematic Backdrop'
                    }}
                    layout="backdrop"
                    enablePreview={false}
                  />
                </div>
                <p className="text-[11px] text-gray-500 italic">Dùng cho đề xuất nổi bật, banner mobile...</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
