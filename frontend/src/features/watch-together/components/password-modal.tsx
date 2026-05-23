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
            <DialogContent className="sm:max-w-[450px] p-8 md:p-10" hideCloseButton>
                <div className="relative z-10">
                    {/* Header */}
                    <div className="mb-10">
                        <div className="flex items-center gap-3 mb-3">
                            <Lock className="h-6 w-6 text-zinc-300" />
                            <DialogTitle className="text-2xl">
                                Phòng riêng tư
                            </DialogTitle>
                        </div>
                        <DialogDescription className="text-base">
                            {roomTitle ? (
                                <>Phòng <span className="text-zinc-100 font-semibold">"{roomTitle}"</span> yêu cầu mật khẩu để tham gia.</>
                            ) : (
                                'Vui lòng nhập mật khẩu để tham gia phòng này.'
                            )}
                        </DialogDescription>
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
                                    w-full h-14 px-5 rounded-none bg-white/5 border text-[15px] text-white placeholder:text-zinc-600 outline-none transition-all duration-300
                                    ${error ? 'border-red-500/50' : 'border-white/10 focus:border-white/30 focus:bg-white/10 focus:ring-4 focus:ring-white/5'}
                                `}
                            />
                            {error && (
                                <p className="text-[12px] text-red-500/90 font-medium ml-1 animate-in fade-in slide-in-from-top-1">
                                    {error}
                                </p>
                            )}
                        </div>

                        {/* Footer / Buttons */}
                        <div className="flex items-center justify-end gap-4">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={onCancel}
                                disabled={isLoading}
                                className="px-6 h-12 font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-widest"
                            >
                                Hủy
                            </Button>
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="
                                    px-10 h-12 text-sm font-black text-black bg-white rounded-none
                                    hover:bg-zinc-200 active:scale-[0.98] transition-all
                                    disabled:opacity-40 disabled:cursor-not-allowed
                                    flex items-center gap-2 uppercase tracking-wide
                                "
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Đang vào...</span>
                                    </>
                                ) : (
                                    <span>Tham gia ngay</span>
                                )}
                            </Button>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
};
