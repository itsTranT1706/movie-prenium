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
            <DialogContent className="sm:max-w-md bg-[#1a1a1a] border-white/10">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-white">
                        <Lock className="w-5 h-5" />
                        Phòng riêng tư
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        {roomTitle ? `"${roomTitle}" là phòng riêng tư.` : 'Phòng này là riêng tư.'} Vui lòng nhập mật khẩu để tham gia.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="password" className="text-white">
                                Mật khẩu
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                disabled={isLoading}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError('');
                                }}
                                placeholder="Nhập mật khẩu phòng"
                                className="bg-white/5 border-white/10 text-white"
                                autoFocus
                            />
                            {error && <p className="text-sm text-red-500">{error}</p>}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isLoading}
                            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
                        >
                            Hủy
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Đang tham gia...
                                </>
                            ) : (
                                'Tham gia'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
