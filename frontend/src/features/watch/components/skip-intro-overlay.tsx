'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipIntroButton } from './skip-intro-button';
import { Pen, Check, X, ChevronLeft, ChevronRight, Loader2, Play } from 'lucide-react';
import { formatTime } from '@/shared/lib/subtitle-utils';

interface SkipIntroOverlayProps {
  movieId: string;
  episodeNumber?: number;
  showSkipButton: boolean;
  introEnd: number;
  onSkip: () => void;
  isMobile: boolean;
  isFullscreen: boolean;
  isPlaying: boolean;
  currentTime: number;
  user: any;
  onSeek?: (time: number) => void;
  skipIntroMarker?: any;
  duration?: number;
}

export function SkipIntroOverlay({
  movieId,
  episodeNumber,
  showSkipButton,
  introEnd,
  onSkip,
  isMobile,
  isFullscreen,
  isPlaying,
  currentTime,
  user,
  onSeek,
  skipIntroMarker,
  duration,
}: SkipIntroOverlayProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    isMarking,
    markState,
    setMarkState,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
    startMarking,
    resetMarking,
  } = skipIntroMarker || {};

  const handleSubmit = async () => {
    if (endTime <= startTime || !user || !resetMarking) return;
    setIsSubmitting(true);
    try {
      const { skipIntroService } = await import('@/features/skip-intro/api');
      const { toast } = await import('sonner');
      const res = await skipIntroService.submit({
        movieId,
        episodeNumber,
        introStart: Math.floor(startTime),
        introEnd: Math.floor(endTime),
      });
      if (res.success) {
        toast.success('Đóng góp của bạn đã được ghi nhận. Cảm ơn bạn!');
        resetMarking();
      } else {
        toast.error(res.error || 'Gửi đóng góp thất bại.');
      }
    } catch {
      try {
        const { toast } = await import('sonner');
        toast.error('Gửi đóng góp thất bại. Vui lòng thử lại sau.');
      } catch {}
    }
    setIsSubmitting(false);
  };

  const formatDuration = (seconds: number) => {
    return formatTime(seconds);
  };

  const handleAdjust = (field: 'start' | 'end', delta: number) => {
    if (field === 'start' && setStartTime) {
      setStartTime((prev: number) => Math.max(0, Math.min(prev + delta, endTime - 1)));
    } else if (field === 'end' && setEndTime) {
      setEndTime((prev: number) => Math.max(startTime + 1, prev + delta));
    }
  };

  return (
    <>
      {/* Floating contribution modal */}

      {/* Floating contribution modal */}
      <AnimatePresence>
        {isMarking && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="absolute bottom-24 left-6 z-[100] w-80 md:w-[360px] max-w-[calc(100%-3rem)] bg-zinc-950/95 backdrop-blur-md border border-white/10 shadow-2xl rounded-xl p-4 pointer-events-auto"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-bold text-sm flex items-center gap-2">
                <Pen className="w-3.5 h-3.5 text-zinc-400" /> Góp ý mở đầu
              </h3>
              <button onClick={resetMarking} className="p-1 hover:bg-white/10 rounded-lg transition-colors cursor-pointer">
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>

            {(markState === 'marking_start' || markState === 'idle') && (
              <div className="flex flex-col gap-3">
                <p className="text-zinc-400 text-xs text-center leading-relaxed">
                  Tua đến <span className="text-white font-bold">đầu đoạn Intro</span> và nhấn nút bên dưới.
                </p>
                <button
                  onClick={() => {
                    setStartTime?.(Math.floor(currentTime));
                    setMarkState?.('marking_end');
                  }}
                  className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm shadow-[0_0_15px_rgba(255,255,255,0.15)] cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Đánh dấu MỞ ĐẦU ({formatDuration(currentTime)})
                </button>
              </div>
            )}

            {markState === 'marking_end' && (
              <div className="flex flex-col gap-3">
                <p className="text-zinc-400 text-xs text-center leading-relaxed">
                  Tua đến <span className="text-white font-bold">cuối đoạn Intro</span> và nhấn nút bên dưới.
                </p>
                <button
                  onClick={() => {
                    setEndTime?.(Math.floor(currentTime));
                    setMarkState?.('confirm');
                  }}
                  className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm shadow-[0_0_15px_rgba(255,255,255,0.15)] cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Đánh dấu KẾT THÚC ({formatDuration(currentTime)})
                </button>
              </div>
            )}

            {markState === 'confirm' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between bg-white/5 border border-white/5 rounded-lg p-3">
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-widest mb-1.5">Bắt đầu</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleAdjust('start', -1)} className="p-1 hover:bg-white/10 rounded transition-colors cursor-pointer"><ChevronLeft className="w-3.5 h-3.5 text-zinc-300" /></button>
                      <span className="text-white font-mono font-bold text-sm w-12 text-center">{formatDuration(startTime)}</span>
                      <button onClick={() => handleAdjust('start', 1)} className="p-1 hover:bg-white/10 rounded transition-colors cursor-pointer"><ChevronRight className="w-3.5 h-3.5 text-zinc-300" /></button>
                    </div>
                  </div>

                  <div className="flex flex-col items-center relative px-1">
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10 -translate-y-1/2 -z-10" />
                    <span className="text-[10px] text-zinc-300 bg-transparent border border-white/40 rounded px-1.5 py-0.5 whitespace-nowrap">{formatDuration(endTime - startTime)}</span>
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-widest mb-1.5">Kết thúc</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleAdjust('end', -1)} className="p-1 hover:bg-white/10 rounded transition-colors cursor-pointer"><ChevronLeft className="w-3.5 h-3.5 text-zinc-300" /></button>
                      <span className="text-white font-mono font-bold text-sm w-12 text-center">{formatDuration(endTime)}</span>
                      <button onClick={() => handleAdjust('end', 1)} className="p-1 hover:bg-white/10 rounded transition-colors cursor-pointer"><ChevronRight className="w-3.5 h-3.5 text-zinc-300" /></button>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => onSeek?.(startTime)} 
                  className="w-full bg-white/5 text-white hover:bg-white/10 font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 border border-white/20 text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" /> Xem trước
                </button>

                <div className="flex gap-2">
                  <button onClick={resetMarking} className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 font-medium py-2 rounded-lg transition-all text-xs cursor-pointer">
                    Hủy
                  </button>
                  <button onClick={handleSubmit} disabled={isSubmitting} className="flex-1 bg-white text-black font-bold py-2 rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-xs shadow-[0_0_15px_rgba(255,255,255,0.15)] cursor-pointer">
                    {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Gửi
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
