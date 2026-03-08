'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Users, Lock, Globe, Eye, EyeOff, Clapperboard, Clock, Film, Popcorn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api';
import { useAuth } from '@/features/auth';

interface RoomCreationModalProps {
    movieId: string;
    movieTitle: string;
    posterUrl?: string;
    duration?: number;
    episodeNumber?: number;
    serverIndex?: number;
    trigger?: React.ReactNode;
}

export const RoomCreationModal: React.FC<RoomCreationModalProps> = ({
    movieId,
    movieTitle,
    posterUrl,
    duration,
    episodeNumber,
    serverIndex,
    trigger,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { user } = useAuth();

    const isPrivate = visibility === 'PRIVATE';

    React.useEffect(() => {
        if (isOpen && !title) {
            const userName = user?.name || 'bạn bè';
            setTitle(`Xem phim ${movieTitle} cùng ${userName}`);
        }
    }, [isOpen, user, movieTitle]);

    const handleCreate = async () => {
        try {
            setIsLoading(true);

            const result = await apiClient.createRoom({
                movieId,
                title: title || `Xem ${movieTitle} cùng nhau`,
                visibility,
                password: visibility === 'PRIVATE' ? password : undefined,
            });

            // BaseApiClient returns { success: false, error } on failure,
            // or the raw response from backend (room object with id) on success
            if (result.success === false) {
                throw new Error(result.error || 'Failed to create room');
            }

            const room = result.data || result; // data if wrapped, raw object otherwise
            toast.success('Phòng đã được tạo!');
            setIsOpen(false);
            window.location.href = `/watch-together/${room.id}`;
        } catch (error: any) {
            toast.error(error.message || 'Không thể tạo phòng');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggle = () => {
        setVisibility(prev => prev === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC');
        if (visibility === 'PRIVATE') setPassword('');
    };

    const durationText = duration ? `${Math.floor(duration / 60) > 0 ? `${Math.floor(duration / 60)}h ` : ''}${duration % 60} phút` : null;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || <Button variant="outline"><Users className="mr-2 h-4 w-4" /> Watch Together</Button>}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[850px] !p-0 bg-[#0a0a0a] border border-white/10 text-white shadow-[0_32px_80px_rgba(0,0,0,0.8)] overflow-hidden !rounded-2xl">
                <div className="flex flex-col md:flex-row min-h-[550px]">
                    {/* ═══════ LEFT SIDE: MOVIE POSTER ═══════ */}
                    <div className="hidden md:block w-[340px] relative overflow-hidden group">
                        {posterUrl ? (
                            <>
                                <img
                                    src={posterUrl}
                                    alt={movieTitle}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/20 to-[#0a0a0a]" />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent opacity-60" />
                                
                                <div className="absolute inset-x-0 bottom-8 px-8 z-10">
                                    <h4 className="text-2xl font-black tracking-tight text-white mb-2 leading-tight drop-shadow-lg">
                                        {movieTitle}
                                    </h4>
                                    <div className="flex items-center gap-3 text-xs text-zinc-300 font-medium whitespace-nowrap">
                                        {durationText && <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{durationText}</span>}
                                        {episodeNumber && <><span className="w-1 h-1 rounded-full bg-zinc-600" /><span>Tập {episodeNumber}</span></>}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center gap-4">
                                <Film className="w-16 h-16 text-zinc-700" />
                                <p className="text-zinc-500 font-medium">No Poster Available</p>
                            </div>
                        )}
                    </div>

                    {/* ═══════ RIGHT SIDE: FORM ═══════ */}
                    <div className="flex-1 flex flex-col relative z-10 bg-[#0a0a0a]">
                        {/* Shimmer/Ambient */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/[0.02] rounded-full blur-[100px] pointer-events-none" />

                        <div className="relative flex-1 flex flex-col p-8 md:p-10">
                            {/* Header */}
                            <div className="mb-10">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                                        <Users className="h-5 w-5 text-zinc-300" />
                                    </div>
                                    <h2 className="text-2xl font-bold tracking-tight text-white">
                                        Xem cùng bạn bè
                                    </h2>
                                </div>
                                <p className="text-zinc-500 text-sm">
                                    Phòng xem phim trực tuyến thời gian thực. Mời bạn bè và cùng thảo luận về bộ phim này!
                                </p>
                            </div>

                            {/* Body */}
                            <div className="flex-1 space-y-8">
                                {/* Room Title */}
                                <div className="space-y-3">
                                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">
                                        Tên buổi xem
                                    </label>
                                    <input
                                        type="text"
                                        name="room_title_auto_off"
                                        autoComplete="off"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="Nhập tên phòng của bạn..."
                                        className="w-full h-12 px-5 rounded-xl bg-[#141414] border border-white/10 text-[15px] text-white placeholder:text-zinc-600 outline-none transition-all duration-300 focus:border-white/30 focus:bg-[#1a1a1a] focus:ring-4 focus:ring-white/5"
                                    />
                                </div>

                                {/* Visibility Toggle */}
                                <div className="space-y-3">
                                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">
                                        Ai có thể tham gia?
                                    </label>

                                    <div className="flex items-center justify-between p-4 rounded-2xl bg-[#141414] border border-white/10 hover:border-white/20 transition-all group/toggle">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-2.5 rounded-xl transition-all duration-500 ${isPrivate
                                                ? 'bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20'
                                                : 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20'
                                                }`}>
                                                {isPrivate ? <Lock className="h-5 w-5" /> : <Globe className="h-5 w-5" />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-white tracking-wide">
                                                    {isPrivate ? 'Phòng riêng tư' : 'Phòng công khai'}
                                                </p>
                                                <p className="text-[12px] text-zinc-500 mt-0.5">
                                                    {isPrivate ? 'Chỉ người có mật khẩu mới có thể vào' : 'Mọi người đều tìm thấy và tham gia được'}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleToggle}
                                            className={`
                                                relative w-12 h-6 rounded-full transition-all duration-500 p-1
                                                ${isPrivate ? 'bg-amber-500' : 'bg-zinc-700'}
                                            `}
                                        >
                                            <div className={`w-4 h-4 rounded-full bg-white transition-all duration-500 shadow-md transform ${isPrivate ? 'translate-x-6' : 'translate-x-0'}`} />
                                        </button>
                                    </div>
                                </div>

                                {/* Password field */}
                                <AnimatePresence mode="wait">
                                    {isPrivate && (
                                        <motion.div
                                            key="password-field"
                                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                            animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="space-y-3">
                                                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">
                                                    Mật khẩu truy cập
                                                </label>
                                                <div className="relative group/pass">
                                                    <input
                                                        type={showPassword ? 'text' : 'password'}
                                                        value={password}
                                                        onChange={(e) => setPassword(e.target.value)}
                                                        placeholder="Mật khẩu của bạn..."
                                                        className="w-full h-12 px-5 pr-12 rounded-xl bg-[#141414] border border-white/10 text-white placeholder:text-zinc-600 outline-none transition-all duration-300 focus:border-amber-500/40 focus:bg-[#1a1a1a] focus:ring-4 focus:ring-amber-500/5"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword(!showPassword)}
                                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors"
                                                    >
                                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Footer */}
                            <div className="mt-12 flex items-center justify-end gap-4">
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="px-6 py-3 text-sm font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-widest"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    onClick={handleCreate}
                                    disabled={isLoading}
                                    className="
                                        relative px-8 py-3 text-sm font-black text-black bg-white rounded-xl
                                        hover:bg-zinc-200 active:scale-[0.98] transition-all
                                        shadow-[0_8px_30px_rgba(255,255,255,0.1)]
                                        disabled:opacity-40 disabled:cursor-not-allowed
                                        flex items-center gap-2 uppercase tracking-wide
                                    "
                                >
                                    {isLoading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                                            <span>Đang tạo...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Popcorn className="h-4 w-4" />
                                            <span>Bắt đầu xem ngay</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
