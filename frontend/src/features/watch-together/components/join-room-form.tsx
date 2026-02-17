'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Users, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export const JoinRoomForm = () => {
    const [roomId, setRoomId] = useState('');
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);

    const handleJoin = (e: React.FormEvent) => {
        e.preventDefault();
        if (!roomId.trim()) {
            toast.error('Vui lòng nhập ID phòng');
            return;
        }

        setIsLoading(true);
        // Simulate check or just push
        setTimeout(() => {
            router.push(`/watch-together/${roomId}`);
            setIsLoading(false);
        }, 500);
    };

    return (
        <form onSubmit={handleJoin} className="flex flex-col gap-4 w-full max-w-sm">
            <div className="flex gap-2">
                <Input
                    placeholder="Nhập ID phòng..."
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                />
                <Button type="submit" disabled={isLoading} className="bg-red-600 hover:bg-red-700 text-white">
                    {isLoading ? '...' : <ArrowRight className="w-4 h-4" />}
                </Button>
            </div>
            <p className="text-xs text-center text-gray-500">
                Hoặc tạo phòng mới từ trang chi tiết phim bất kỳ
            </p>
        </form>
    );
};
