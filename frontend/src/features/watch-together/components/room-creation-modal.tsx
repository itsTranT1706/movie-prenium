'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Users, Lock, Globe, Eye, EyeOff, Clapperboard, Clock, Film, Popcorn } from 'lucide-react';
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
            const token = apiClient.getAccessToken();
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
            const baseUrl = apiUrl.includes('/api/v1') ? apiUrl : `${apiUrl}/api/v1`;

            const res = await fetch(`${baseUrl}/watch-together/rooms`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    movieId,
                    currentEpisode: episodeNumber,
                    serverIndex: serverIndex !== undefined ? serverIndex : 0,
                    title: title || `Xem ${movieTitle} cùng nhau`,
                    visibility,
                    password: visibility === 'PRIVATE' ? password : undefined,
                }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.message || 'Failed to create room');
            }

            const room = await res.json();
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
            <DialogContent className="sm:max-w-[440px] !p-0 bg-[#141414]/[0.98] backdrop-blur-2xl border border-[#2a2a2a] text-white shadow-[0_32px_80px_rgba(0,0,0,0.8)] overflow-hidden !rounded-2xl">

                {/* ═══════ HEADER ═══════ */}
                <div className="relative px-6 pt-6 pb-4 overflow-hidden">
                    {/* Netflix-style warm ambient */}
                    <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-36 bg-[#e50914]/[0.06] rounded-full blur-3xl pointer-events-none" />

                    <div className="relative flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-[#e50914]/10 border border-[#e50914]/20">
                            <Clapperboard className="h-5 w-5 text-[#e50914]" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight text-white">
                                Xem cùng bạn bè
                            </h2>
                            <p className="text-xs text-[#808080] mt-0.5">
                                Cùng xem phim này trong thời gian thực
                            </p>
                        </div>
                    </div>
                </div>

                {/* ═══════ MOVIE CONTEXT CARD ═══════ */}
                <div className="mx-6 mb-5 flex items-center gap-3.5 p-3 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a]">
                    {posterUrl ? (
                        <img
                            src={posterUrl}
                            alt={movieTitle}
                            className="w-11 h-[62px] rounded-lg object-cover flex-shrink-0 shadow-md ring-1 ring-[#333]"
                        />
                    ) : (
                        <div className="w-11 h-[62px] rounded-lg bg-[#222] flex-shrink-0 flex items-center justify-center">
                            <Film className="w-5 h-5 text-[#555]" />
                        </div>
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-white truncate leading-tight">
                            {movieTitle}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-[#808080]">
                            {durationText && (
                                <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {durationText}
                                </span>
                            )}
                            {episodeNumber && (
                                <>
                                    {durationText && <span className="text-[#333]">•</span>}
                                    <span>Tập {episodeNumber}</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* ═══════ BODY ═══════ */}
                <div className="px-6 space-y-5">

                    {/* Room Title */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-[#b3b3b3]">
                            Tên buổi xem
                        </label>
                        <input
                            type="text"
                            name="room_title_auto_off"
                            autoComplete="off"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={`Xem ${movieTitle.length > 24 ? movieTitle.slice(0, 24) + '...' : movieTitle} cùng hội bạn`}
                            className="w-full h-11 px-4 rounded-xl bg-[#1a1a1a] border border-[#333] text-[15px] text-white placeholder:text-[#555] outline-none transition-all duration-200 focus:border-[#e50914]/50 focus:bg-[#1e1e1e] focus:shadow-[0_0_0_3px_rgba(229,9,20,0.08)]"
                        />
                    </div>

                    {/* ═══════ VISIBILITY TOGGLE ═══════ */}
                    <div className="space-y-3">
                        <label className="text-sm font-medium text-[#b3b3b3]">
                            Ai có thể tham gia?
                        </label>

                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a]">
                            {/* Left side: icon + label */}
                            <div className="flex items-center gap-3">
                                <div className={`p-1.5 rounded-lg transition-all duration-300 ${isPrivate
                                    ? 'bg-amber-500/10 text-amber-400'
                                    : 'bg-emerald-500/10 text-emerald-400'
                                    }`}>
                                    {isPrivate
                                        ? <Lock className="h-4 w-4" />
                                        : <Globe className="h-4 w-4" />
                                    }
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white leading-tight">
                                        {isPrivate ? 'Riêng tư' : 'Công khai'}
                                    </p>
                                    <p className="text-[11px] text-[#666] mt-0.5">
                                        {isPrivate
                                            ? 'Chỉ người có mật khẩu mới vào được'
                                            : 'Mọi người đều có thể tham gia'}
                                    </p>
                                </div>
                            </div>

                            {/* Toggle switch */}
                            <button
                                type="button"
                                role="switch"
                                aria-checked={isPrivate}
                                onClick={handleToggle}
                                className={`
                                    relative flex-shrink-0 w-12 h-7 rounded-full p-[3px]
                                    transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                                    outline-none focus-visible:ring-2 focus-visible:ring-[#e50914]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]
                                    ${isPrivate
                                        ? 'bg-gradient-to-r from-amber-600 to-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                                        : 'bg-[#333]'
                                    }
                                `}
                            >
                                <div
                                    className={`
                                        w-[22px] h-[22px] rounded-full bg-white shadow-md
                                        transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                                        ${isPrivate ? 'translate-x-[18px]' : 'translate-x-0'}
                                    `}
                                />
                            </button>
                        </div>
                    </div>

                    {/* ═══════ PASSWORD (animated in/out) ═══════ */}
                    <div
                        className="transition-all duration-400 ease-out overflow-hidden"
                        style={{
                            maxHeight: isPrivate ? '140px' : '0px',
                            opacity: isPrivate ? 1 : 0,
                            marginTop: isPrivate ? undefined : '0px',
                        }}
                    >
                        <div className="space-y-2 pb-1">
                            <label className="text-sm font-medium text-[#b3b3b3]">
                                Mật khẩu riêng tư
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="room_pwd_auto_off"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Chỉ chia sẻ với bạn bè"
                                    className="w-full h-11 px-4 pr-10 rounded-xl bg-[#1a1a1a] border border-[#333] text-[15px] text-white placeholder:text-[#555] outline-none transition-all duration-200 focus:border-amber-500/40 focus:bg-[#1e1e1e] focus:shadow-[0_0_0_3px_rgba(245,158,11,0.08)]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#999] transition-colors"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ═══════ FOOTER ═══════ */}
                <div className="flex items-center justify-end gap-3 px-6 py-5 mt-3 border-t border-[#222]">
                    <button
                        onClick={() => setIsOpen(false)}
                        className="px-5 py-2.5 text-sm font-medium text-[#808080] hover:text-white rounded-xl hover:bg-[#222] active:scale-[0.97] transition-all duration-200"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleCreate}
                        disabled={isLoading}
                        className="
                            relative px-6 py-2.5 text-sm font-bold text-white rounded-xl overflow-hidden
                            bg-[#e50914] hover:bg-[#f6121d]
                            shadow-[0_4px_20px_rgba(229,9,20,0.3)]
                            hover:shadow-[0_4px_28px_rgba(229,9,20,0.4)]
                            hover:-translate-y-[1px]
                            active:translate-y-0 active:scale-[0.98]
                            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none
                            transition-all duration-200 group
                        "
                    >
                        <span className="relative z-10 flex items-center gap-2">
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Đang tạo...
                                </>
                            ) : (
                                <>
                                    <Popcorn className="h-4 w-4" />
                                    Bắt đầu xem cùng nhau
                                </>
                            )}
                        </span>
                        {/* Shimmer sweep */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.1] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out" />
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
