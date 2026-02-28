'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/features/watch-together/components/ui/button';
import { Input } from '@/features/watch-together/components/ui/input';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/features/watch-together/components/ui/dialog';
import { Users, Play, ChevronDown, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';

interface PublicRoom {
    id: string;
    name: string;
    title?: string;
    ownerId: string;
    movieId: string;
    currentParticipants: number;
    maxParticipants: number;
    status: string;
    createdAt: string;
    owner?: {
        name: string;
        avatar?: string;
    };
    movie?: {
        id?: string;
        title?: string;
        poster?: string;
        posterUrl?: string;
        backdropUrl?: string;
    };
}

const getRelativeTimeVN = (dateString: string) => {
    try {
        const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto', style: 'short' });
        const date = new Date(dateString);
        const now = new Date();
        const diffInMs = date.getTime() - now.getTime();
        const diffInSecs = Math.round(diffInMs / 1000);
        const diffInMins = Math.round(diffInSecs / 60);
        const diffInHours = Math.round(diffInMins / 60);
        const diffInDays = Math.round(diffInHours / 24);

        if (Math.abs(diffInMins) < 1) return 'vừa xong';
        if (Math.abs(diffInMins) < 60) return rtf.format(diffInMins, 'minute');
        if (Math.abs(diffInHours) < 24) return rtf.format(diffInHours, 'hour');
        return rtf.format(diffInDays, 'day');
    } catch {
        return '';
    }
};

export const WatchTogetherLanding = () => {
    const router = useRouter();
    const [publicRooms, setPublicRooms] = useState<PublicRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [roomCode, setRoomCode] = useState('');
    const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);

    const { user, isLoading } = useAuth();

    useEffect(() => {
        fetchPublicRooms();
    }, []);

    const handleJoinByCode = () => {
        if (!user) {
            toast.error('Vui lòng đăng nhập để tham gia phòng');
            return;
        }
        if (!roomCode.trim()) {
            toast.error('Vui lòng nhập mã phòng');
            return;
        }
        router.push(`/watch-together/${roomCode.trim()}`);
    };

    const fetchPublicRooms = async () => {
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
            const baseUrl = apiUrl.includes('/api/v1') ? apiUrl : `${apiUrl}/api/v1`;

            const response = await fetch(`${baseUrl}/watch-together/rooms?limit=20`);
            if (response.ok) {
                const data = await response.json();
                setPublicRooms(data);
            } else {
                console.error('Failed to fetch rooms:', response.statusText);
            }
        } catch (error) {
            console.error('Error fetching public rooms:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateRoom = () => {
        toast.info('Chọn một bộ phim để tạo phòng!');
        router.push('/');
    };

    const scrollToRoomList = () => {
        document.getElementById('room-list')?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden font-sans selection:bg-[#e50914]/30 flex flex-col items-center">

            {/* Hero Section with Theater Background */}
            <div className="relative w-full min-h-screen flex flex-col items-center justify-center pt-24 md:pt-32 pb-10 overflow-hidden">
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                    <img
                        src="https://i.pinimg.com/736x/11/26/f3/1126f37253478801ad7638e8e8dbb6ff.jpg"
                        alt="Theater Background"
                        className="w-full h-full object-cover brightness-50"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black z-10" />

                    {/* Cinematic Top Spotlight (Multi-colored) */}
                    <div className="absolute top-0 left-0 w-full h-[70vh] z-10 pointer-events-none mix-blend-screen overflow-hidden">
                        {/* Cyan beam */}
                        <div className="absolute -top-[20%] left-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(6,182,212,0.45)_0%,transparent_70%)] animate-[pulse_5s_ease-in-out_infinite]" />
                        {/* Pink/Purple beam */}
                        <div className="absolute -top-[10%] left-[50%] -translate-x-1/2 w-[70%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(168,85,247,0.35)_0%,transparent_70%)] animate-[pulse_4s_ease-in-out_infinite_1s]" />
                        {/* Red beam */}
                        <div className="absolute -top-[20%] right-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(229,9,20,0.45)_0%,transparent_70%)] animate-[pulse_6s_ease-in-out_infinite_2s]" />
                    </div>

                    {/* Halftone Dot Shading Layer */}
                    <div
                        className="absolute inset-y-0 right-0 w-full md:w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                        style={{
                            backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                            backgroundSize: '4px 4px, 4px 4px',
                            backgroundPosition: '0 0, 2px 2px',
                            mixBlendMode: 'overlay',
                            opacity: 0.4,
                            maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                            WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                        }}
                    />
                </div>

                {/* Header Text */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="text-center z-20 mb-8 md:mb-12 w-full px-4 relative mt-auto"
                >


                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black mb-4 tracking-tighter uppercase leading-[0.9] text-white drop-shadow-2xl max-w-5xl mx-auto">
                        Xem Phim Cùng Nhau<br />
                        <span className="text-[#e50914] block mt-2 md:mt-1">Như Trong Rạp Chiếu</span>
                    </h1>
                    <p className="text-sm md:text-lg text-gray-300 max-w-xl mx-auto mb-8 font-light drop-shadow-md">
                        Tạo phòng xem phim, video call và chat trực tiếp cùng bạn bè.<br className="hidden sm:block" />
                        Trải nghiệm điện ảnh ngay tại nhà.
                    </p>

                    <div className="flex flex-col items-center gap-6 w-full">


                        {/* Join by ID Input */}
                        <div className="flex items-center gap-2 w-full max-w-md bg-black/40 p-1.5 rounded-full border border-white/20 focus-within:border-[#e50914]/70 transition-colors backdrop-blur-md shadow-2xl shadow-black">
                            <Input
                                placeholder="Nhập ID phòng để tham gia..."
                                className="border-none bg-transparent h-10 md:h-12 text-white placeholder:text-gray-400 focus-visible:ring-0 focus-visible:ring-offset-0 px-4 flex-1 text-sm md:text-base"
                                value={roomCode}
                                onChange={(e) => setRoomCode(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleJoinByCode()}
                            />
                            <Button
                                onClick={handleJoinByCode}
                                size="sm"
                                className="cursor-pointer rounded-full bg-[#e50914] hover:bg-[#f20c18] text-white font-bold h-9 md:h-11 px-8 transition-all shrink-0 shadow-[0_0_15px_rgba(229,9,20,0.4)]"
                            >
                                Vào
                            </Button>
                        </div>

                        {/* How To Use Button / Instructions */}
                        <Button
                            variant="ghost"
                            onClick={() => setIsInstructionsOpen(true)}
                            className="cursor-pointer relative z-50 text-gray-300 hover:text-white hover:bg-white/10 rounded-full text-sm md:text-base px-6"
                        >
                            <Info className="w-5 h-5 mr-2" />
                            Hướng dẫn tạo phòng
                        </Button>
                    </div>
                </motion.div>

                {/* Scroll Down Indicator */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1, duration: 1 }}
                    className="mt-auto mb-8 flex flex-col items-center cursor-pointer z-20 group relative"
                    onClick={scrollToRoomList}
                >
                    <span className="text-[10px] uppercase tracking-widest text-white/50 group-hover:text-[#e50914] transition-colors mb-2">Xem danh sách phòng</span>
                    <ChevronDown className="w-6 h-6 text-white/50 group-hover:text-[#e50914] animate-bounce" />
                </motion.div>

                {/* Bottom Fade */}
                <div className="absolute bottom-0 w-full h-[200px] bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none z-10" />
            </div>

            {/* Room List Section */}
            <div id="room-list" className="w-full max-w-7xl px-6 py-20 bg-black z-20 relative">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-white uppercase tracking-tight mb-2 flex items-center gap-3">
                            <span className="w-2 h-8 bg-[#e50914] rounded-full inline-block"></span>
                            Phòng Đang Chiếu
                        </h2>
                        <p className="text-gray-400 text-sm md:text-base ml-5">Khám phá các phòng xem chung đang mở và tham gia ngay!</p>
                    </div>
                    <div className="flex gap-2">
                        <button key={'Tất cả'} className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${'bg-white/10 hover:bg-white/20 text-white border border-white/10'}`}>
                            Tất cả
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {publicRooms.length > 0 ? (
                        publicRooms.map((room) => (
                            <RoomGridCard key={room.id} room={room} user={user} />
                        ))
                    ) : (
                        <div className="col-span-full py-20 flex flex-col items-center justify-center text-center opacity-50">
                            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                                <Play className="w-8 h-8 text-gray-400 ml-1" />
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">Chưa có phòng chiếu nào</h3>
                            <p className="text-gray-400 max-w-md mb-6">
                                Hiện tại không có phòng công khai nào đang hoạt động.
                                Hãy là người đầu tiên tạo phòng chiếu phim!
                            </p>

                        </div>
                    )}
                </div>
            </div>

            <Dialog open={isInstructionsOpen} onOpenChange={setIsInstructionsOpen}>
                <DialogContent className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-full max-w-[90%] sm:max-w-[500px] bg-[#141414] border border-white/10 text-white p-6 shadow-2xl rounded-2xl">
                    <DialogHeader className="text-left">
                        <DialogTitle className="text-xl font-bold text-white flex items-center justify-start gap-2">
                            <Info className="w-5 h-5 text-[#e50914]" />
                            Hướng dẫn lấy ID phòng Xem chung
                        </DialogTitle>
                        <DialogDescription className="text-gray-400 mt-2 text-left">
                            Trải nghiệm xem phim và trò chuyện cùng bạn bè chỉ với vài thao tác cơ bản.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-6 py-4 text-left">
                        <div className="flex items-start gap-4">
                            <div className="w-8 h-8 rounded-full bg-[#e50914]/20 text-[#e50914] flex items-center justify-center font-bold shrink-0 mt-0.5 ring-1 ring-[#e50914]/30">1</div>
                            <div>
                                <p className="font-semibold text-white text-base">Chọn phim yêu thích</p>
                                <p className="text-[13.5px] text-gray-400 mt-1 leading-relaxed">Truy cập vào trang chủ hoặc tìm kiếm một bộ phim bạn muốn tổ chức xem chung cùng nhóm bạn.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-8 h-8 rounded-full bg-[#e50914]/20 text-[#e50914] flex items-center justify-center font-bold shrink-0 mt-0.5 ring-1 ring-[#e50914]/30">2</div>
                            <div>
                                <p className="font-semibold text-white text-base">Tạo phòng xem chung</p>
                                <p className="text-[13.5px] text-gray-400 mt-1 leading-relaxed">Tại trang chiếu phim, hãy bấm vào icon <Users className="w-4 h-4 inline-block text-[#e50914] mx-1 mr-0.5" /> <strong>Xem Chung</strong> nằm ngay cạnh nút Thêm phim yêu thích.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-8 h-8 rounded-full bg-[#e50914]/20 text-[#e50914] flex items-center justify-center font-bold shrink-0 mt-0.5 ring-1 ring-[#e50914]/30">3</div>
                            <div>
                                <p className="font-semibold text-white text-base">Mời bạn bè tham gia</p>
                                <p className="text-[13.5px] text-gray-400 mt-1 leading-relaxed">Lấy <strong>ID Phòng</strong> hoặc <strong>Đường dẫn (Link)</strong> hiển thị trong phòng gửi cho bạn bè để cùng bắt đầu thưởng thức phim! <br/> <strong>(Nhớ đăng nhập mới xem chung được nha!)</strong></p>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};



const RoomGridCard = ({ room, user }: { room: PublicRoom; user: any }) => {
    const router = useRouter();

    return (
        <div
            onClick={() => {
                if (!user) {
                    toast.error('Vui lòng đăng nhập để tham gia phòng');
                    return;
                }
                router.push(`/watch-together/${room.id}`)
            }}
            className="group cursor-pointer flex flex-col gap-3"
        >
            {/* Thumbnail */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#111] border border-white/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#e50914]/50 group-hover:shadow-[0_4px_20px_rgba(229,9,20,0.15)]">
                <img
                    src={room.movie?.backdropUrl || room.movie?.posterUrl || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW92aWV8ZW58MHx8MHx8fDA%3D"}
                    alt={room.name}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 brightness-[0.4] group-hover:brightness-[0.6]"
                />

                {/* Halftone Dot Shading Layer */}
                <div
                    className="absolute inset-y-0 right-0 w-full md:w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                    style={{
                        backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                        backgroundSize: '4px 4px, 4px 4px',
                        backgroundPosition: '0 0, 2px 2px',
                        mixBlendMode: 'overlay',
                        opacity: 0.4,
                        maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                        WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                    }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />

                <div className="absolute top-2 left-2 z-20">
                    <div className="px-2 py-0.5 bg-white border-[1.5px] border-[#e50914] text-[#e50914] text-[11px] uppercase font-bold rounded-full flex items-center gap-1.5 shadow-md">
                        <span className="w-1.5 h-1.5 bg-[#e50914] rounded-full animate-pulse" />
                        LIVE
                    </div>
                </div>

                <div className="absolute bottom-2 right-2 z-20">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-black/60 backdrop-blur-md border border-white/10 text-white font-medium text-[11px] shadow-sm">
                        <Users className="w-3.5 h-3.5" />
                        <span>{room.currentParticipants}/{room.maxParticipants}</span>
                    </div>
                </div>
            </div>

            {/* Info Section */}
            <div className="flex gap-3 px-1 mt-2">
                <div className="relative w-10 h-10 ml-1 mb-1 shrink-0">
                    {/* Radiating Wave Animation */}
                    <div className="absolute inset-0 rounded-full border-2 border-[#e50914] animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite] opacity-75"></div>

                    {/* Avatar Container */}
                    <div className="relative w-full h-full rounded-full overflow-hidden ring-2 ring-[#e50914] ring-offset-2 ring-offset-[#111] bg-gray-800 shadow-inner z-10">
                        <img
                            src={room.owner?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${room.owner?.name || 'guest'}&backgroundColor=e50914`}
                            alt={room.owner?.name}
                            className="w-full h-full object-cover"
                        />
                    </div>
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                    <h3 className="text-white font-bold text-[15px] leading-tight group-hover:text-[#e50914] transition-colors line-clamp-2" title={room.title || room.name}>
                        {room.title || room.name}
                    </h3>
                    <div className="flex flex-col gap-0.5 mt-1">
                        <p className="text-gray-300 font-medium text-[12px] truncate" title={room.movie?.title || 'Phim Bí Ẩn'}>
                            {room.movie?.title || 'Phim Bí Ẩn'}
                        </p>
                        <p className="text-gray-500 text-[11px] truncate mt-0.5">
                            <span className="text-gray-300 font-medium">{room.owner?.name || 'Khách'}</span>
                            <span className="mx-1.5 text-gray-600">•</span>
                            {getRelativeTimeVN(room.createdAt)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
