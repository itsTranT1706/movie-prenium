'use client';

import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/features/watch-together/components/ui/dialog';
import { Button } from '@/features/watch-together/components/ui/button';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface ExitRoomDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    isOwner: boolean;
    movie: any;
    onEndForAll: () => void;
    onLeaveOnly: () => void;
}

export function ExitRoomDialog({ open, onOpenChange, isOwner, movie, onEndForAll, onLeaveOnly }: ExitRoomDialogProps) {
    const [isExiting, setIsExiting] = useState(false);

    const handleEndForAll = async () => {
        setIsExiting(true);
        await onEndForAll();
    };

    const handleLeaveOnly = async () => {
        setIsExiting(true);
        await onLeaveOnly();
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-sm p-8" hideCloseButton>
                <DialogHeader className="text-left mb-10">
                    <DialogTitle className="text-2xl">
                        {isOwner ? 'Thoát phòng' : 'Rời khỏi phòng'}
                    </DialogTitle>
                    <DialogDescription>
                        {isOwner
                            ? 'Bạn là chủ phòng. Bạn muốn chỉ mình mình rời đi hay kết thúc buổi xem chung cho tất cả mọi người?'
                            : 'Bạn có chắc chắn muốn rời khỏi phòng xem chung này và quay lại trang chi tiết phim?'}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3">
                    {isOwner ? (
                        <>
                            <Button
                                variant="default"
                                loading={isExiting}
                                onClick={handleEndForAll}
                                className="w-full h-12 bg-white text-black font-bold rounded-none hover:bg-zinc-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                                <LogOut className="w-4 h-4" />
                                Kết thúc cho tất cả
                            </Button>

                            <Button
                                variant="outline"
                                loading={isExiting}
                                onClick={handleLeaveOnly}
                                className="w-full h-12 bg-white/5 hover:bg-white/10 text-white font-bold rounded-none border border-white/10 transition-all active:scale-[0.98]"
                            >
                                Chỉ rời phòng
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="default"
                            loading={isExiting}
                            onClick={handleLeaveOnly}
                            className="w-full h-12 bg-white text-black font-bold rounded-none hover:bg-zinc-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Rời phòng ngay
                        </Button>
                    )}

                    {!isExiting && (
                        <button
                            onClick={() => onOpenChange(false)}
                            className="w-full py-3 text-white/40 hover:text-white text-xs font-medium transition-colors mt-1"
                        >
                            Hủy
                        </button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}