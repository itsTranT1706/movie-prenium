'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Lock, Loader2 } from 'lucide-react';

interface PasswordModalProps {
    isOpen: boolean;
    isLoading?: boolean;
    onSubmit: (password: string) => void;
    onCancel: () => void;
    roomTitle?: string;
}

export const PasswordModal = ({ isOpen, isLoading, onSubmit, onCancel, roomTitle }: PasswordModalProps) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!password.trim()) {
            setError('Vui lòng nhập mật khẩu');
            return;
        }
        setError('');
        onSubmit(password);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
            <DialogContent className="sm:max-w-[450px] !p-0 bg-[#0a0a0a] border border-white/10 text-white shadow-[0_32px_80px_rgba(0,0,0,0.8)] overflow-hidden !rounded-2xl">
                <div className="relative p-8 md:p-10">
                    {/* Shimmer/Ambient */}
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/[0.02] rounded-full blur-[80px] pointer-events-none" />

                    <div className="relative z-10">
                        {/* Header */}
                        <div className="mb-8">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                                    <Lock className="h-5 w-5 text-zinc-300" />
                                </div>
                                <h2 className="text-xl font-bold tracking-tight text-white uppercase tracking-wider">
                                    Phòng riêng tư
                                </h2>
                            </div>
                            <p className="text-zinc-500 text-sm leading-relaxed">
                                {roomTitle ? (
                                    <>Phòng <span className="text-zinc-300 font-semibold">"{roomTitle}"</span> yêu cầu mật khẩu để tham gia.</>
                                ) : (
                                    'Vui lòng nhập mật khẩu để tham gia phòng này.'
                                )}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-8">
                            {/* Password input section */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">
                                    Mật khẩu truy cập
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    disabled={isLoading}
                                    autoFocus
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError('');
                                    }}
                                    placeholder="Mật khẩu của bạn..."
                                    className={`
                                        w-full h-12 px-5 rounded-xl bg-[#141414] border text-[15px] text-white placeholder:text-zinc-600 outline-none transition-all duration-300
                                        ${error ? 'border-red-500/50' : 'border-white/10 focus:border-white/30 focus:bg-[#1a1a1a] focus:ring-4 focus:ring-white/5'}
                                    `}
                                />
                                {error && (
                                    <p className="text-[12px] text-red-500/90 font-medium ml-1 animate-in fade-in slide-in-from-top-1">
                                        {error}
                                    </p>
                                )}
                            </div>

                            {/* Footer / Buttons */}
                            <div className="flex items-center justify-end gap-4 pt-2">
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    disabled={isLoading}
                                    className="px-6 py-3 text-sm font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-widest"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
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
                                            <span>Đang vào...</span>
                                        </>
                                    ) : (
                                        <span>Tham gia ngay</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
