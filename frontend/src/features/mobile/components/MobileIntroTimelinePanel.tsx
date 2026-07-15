'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/features/auth';

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

interface MobileIntroTimelinePanelProps {
    isOpen: boolean;
    onClose: () => void;
    movieId: string;
    episodeNumber?: number;
    playerActionsRef: React.MutableRefObject<any>;
}

export function MobileIntroTimelinePanel({
    isOpen,
    onClose,
    movieId,
    episodeNumber,
    playerActionsRef,
}: MobileIntroTimelinePanelProps) {
    const { isAuthenticated } = useAuth();
    const [startTime, setStartTime] = useState(0);
    const [endTime, setEndTime] = useState(30);
    const [duration, setDuration] = useState(300);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const trackRef = useRef<HTMLDivElement>(null);
    const draggingRef = useRef<'start' | 'end' | null>(null);
    const rafRef = useRef<number>(0);

    // Initialize from current player position when panel opens
    useEffect(() => {
        if (!isOpen) return;
        const playerDuration = playerActionsRef.current?.getDuration?.() ?? 0;
        const currentTime = playerActionsRef.current?.getCurrentTime?.() ?? 0;
        if (playerDuration > 0) setDuration(playerDuration);
        const safeStart = Math.max(0, currentTime - 30);
        const safeEnd = Math.min(currentTime, playerDuration || 300);
        setStartTime(Math.floor(safeStart));
        setEndTime(Math.floor(Math.max(safeEnd, safeStart + 5)));
    }, [isOpen, playerActionsRef]);

    // Sync duration continuously
    useEffect(() => {
        if (!isOpen) return;
        const interval = setInterval(() => {
            const d = playerActionsRef.current?.getDuration?.() ?? 0;
            if (d > 0) setDuration(d);
        }, 1000);
        return () => clearInterval(interval);
    }, [isOpen, playerActionsRef]);

    const timeToPercent = useCallback((t: number) => {
        if (!duration) return 0;
        return Math.min(100, Math.max(0, (t / duration) * 100));
    }, [duration]);

    const touchToTime = useCallback((clientX: number): number => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (!rect || !duration) return 0;
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        return ratio * duration;
    }, [duration]);

    const onHandleTouchStart = (e: React.TouchEvent, type: 'start' | 'end') => {
        e.stopPropagation();
        draggingRef.current = type;
    };

    const onTrackTouchMove = useCallback((e: React.TouchEvent) => {
        if (!draggingRef.current) return;
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
            const touch = e.touches[0];
            const time = touchToTime(touch.clientX);
            if (draggingRef.current === 'start') {
                const clamped = Math.min(time, endTime - 2);
                setStartTime(Math.floor(Math.max(0, clamped)));
                playerActionsRef.current?.seekTo?.(Math.max(0, clamped));
            } else {
                const clamped = Math.max(time, startTime + 2);
                setEndTime(Math.floor(Math.min(duration, clamped)));
                playerActionsRef.current?.seekTo?.(Math.min(duration, clamped));
            }
        });
    }, [touchToTime, startTime, endTime, duration, playerActionsRef]);

    const onTrackTouchEnd = () => {
        draggingRef.current = null;
    };

    const handleSubmit = async () => {
        if (!isAuthenticated) {
            const { toast } = await import('sonner');
            toast.error('Vui lòng đăng nhập để góp ý!');
            return;
        }
        if (endTime <= startTime) return;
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
                toast.success('Cảm ơn bạn đã góp ý! Chúng tôi sẽ xem xét sớm nhất.');
                onClose();
            } else {
                toast.error(res.error || 'Gửi góp ý thất bại.');
            }
        } catch {
            const { toast } = await import('sonner');
            toast.error('Gửi góp ý thất bại. Vui lòng thử lại.');
        }
        setIsSubmitting(false);
    };

    const startPct = timeToPercent(startTime);
    const endPct = timeToPercent(endTime);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                >
                    <div className="mx-4 mb-5 bg-zinc-950 border border-white/15 rounded-2xl p-5 select-none">

                        {/* Header */}
                        <div className="flex items-center justify-between mb-5">
                            <span className="text-white text-sm font-black uppercase tracking-widest">
                                Góp ý đoạn mở đầu
                            </span>
                            <button onClick={onClose} className="p-1.5 text-zinc-500 hover:text-white transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Time labels row */}
                        <div className="flex justify-between items-start mb-5 px-1">
                            {/* Start */}
                            <div className="flex flex-col gap-1.5">
                                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Bắt đầu</span>
                                <span className="text-white font-mono font-bold text-base">{formatTime(startTime)}</span>
                            </div>

                            {/* Center: seek buttons + intro duration */}
                            <div className="flex flex-col items-center gap-2">
                                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Intro</span>
                                <div className="flex items-center gap-2.5">
                                    {/* Seek back 5s */}
                                    <button
                                        onClick={() => {
                                            const t = Math.max(0, (playerActionsRef.current?.getCurrentTime?.() ?? startTime) - 5);
                                            playerActionsRef.current?.seekTo?.(t);
                                        }}
                                        className="w-12 h-12 flex items-center justify-center rounded-xl bg-white/10 border border-white/15 text-white active:bg-white/25 transition-colors"
                                    >
                                        <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                                            <path d="M11.99 5V1l-5 5 5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6h-2c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/>
                                            <text x="7" y="16" fontSize="6" fontWeight="bold" fill="currentColor">5</text>
                                        </svg>
                                    </button>

                                    <span className="text-zinc-200 font-mono text-sm font-bold border border-white/25 rounded-xl px-3 py-1.5 min-w-[52px] text-center">
                                        {formatTime(endTime - startTime)}
                                    </span>

                                    {/* Seek forward 5s */}
                                    <button
                                        onClick={() => {
                                            const t = Math.min(duration, (playerActionsRef.current?.getCurrentTime?.() ?? endTime) + 5);
                                            playerActionsRef.current?.seekTo?.(t);
                                        }}
                                        className="w-12 h-12 flex items-center justify-center rounded-xl bg-white/10 border border-white/15 text-white active:bg-white/25 transition-colors"
                                    >
                                        <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
                                            <path d="M12.01 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/>
                                            <text x="7" y="16" fontSize="6" fontWeight="bold" fill="currentColor">5</text>
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* End */}
                            <div className="flex flex-col items-end gap-1.5">
                                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Kết thúc</span>
                                <span className="text-white font-mono font-bold text-base">{formatTime(endTime)}</span>
                            </div>
                        </div>

                        {/* Timeline Track */}
                        <div
                            ref={trackRef}
                            className="relative h-14 flex items-center touch-none"
                            onTouchMove={onTrackTouchMove}
                            onTouchEnd={onTrackTouchEnd}
                            onTouchCancel={onTrackTouchEnd}
                        >
                            {/* Base track */}
                            <div className="absolute inset-x-0 h-3 bg-white/10 rounded-full" />

                            {/* Active range highlight */}
                            <div
                                className="absolute h-3 rounded-full"
                                style={{
                                    left: `${startPct}%`,
                                    width: `${endPct - startPct}%`,
                                    background: 'linear-gradient(90deg, #6366f1, #ec4899, #f59e0b)',
                                }}
                            />

                            {/* Tick marks */}
                            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-1 pointer-events-none">
                                {Array.from({ length: 21 }).map((_, i) => (
                                    <div key={i} className="w-px h-2.5 bg-white/15 rounded-full" />
                                ))}
                            </div>

                            {/* Start Handle */}
                            <div
                                className="absolute z-20 flex flex-col items-center cursor-grab active:cursor-grabbing"
                                style={{ left: `${startPct}%`, transform: 'translateX(-50%)' }}
                                onTouchStart={(e) => onHandleTouchStart(e, 'start')}
                            >
                                <div className="w-7 h-7 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.65)] border-2 border-white flex items-center justify-center">
                                    <div className="w-2 h-2 rounded-full bg-black" />
                                </div>
                                <div className="w-0.5 h-3 bg-white/50 -mt-0.5" />
                            </div>

                            {/* End Handle */}
                            <div
                                className="absolute z-20 flex flex-col items-center cursor-grab active:cursor-grabbing"
                                style={{ left: `${endPct}%`, transform: 'translateX(-50%)' }}
                                onTouchStart={(e) => onHandleTouchStart(e, 'end')}
                            >
                                <div className="w-7 h-7 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.65)] border-2 border-white flex items-center justify-center">
                                    <div className="w-2 h-2 rounded-full bg-black" />
                                </div>
                                <div className="w-0.5 h-3 bg-white/50 -mt-0.5" />
                            </div>
                        </div>

                        {/* Duration hint */}
                        <div className="flex justify-between text-[10px] text-zinc-600 font-mono px-1 -mt-1 mb-5">
                            <span>0:00</span>
                            <span>{formatTime(duration)}</span>
                        </div>

                        {/* Preview button */}
                        <button
                            onClick={() => playerActionsRef.current?.seekTo?.(startTime)}
                            className="w-full mb-3 py-3.5 rounded-xl bg-white/5 border border-white/15 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all active:bg-white/10"
                        >
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                            Xem trước từ {formatTime(startTime)}
                        </button>

                        {/* Action buttons */}
                        <div className="flex gap-3">
                            <button
                                onClick={onClose}
                                className="flex-1 py-3.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 text-sm font-bold transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={isSubmitting || endTime <= startTime}
                                className="flex-1 py-3.5 rounded-xl bg-white text-black text-sm font-black transition-all disabled:opacity-40 flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Check className="w-4 h-4" />
                                )}
                                Gửi góp ý
                            </button>
                        </div>

                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
