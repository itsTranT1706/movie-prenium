'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/features/watch-together/components/ui/button';
import { Input } from '@/features/watch-together/components/ui/input';
import { Users, Play, ChevronDown } from 'lucide-react';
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
    };
    movie?: {
        id?: string;
        title?: string;
        poster?: string;
        posterUrl?: string;
        backdropUrl?: string;
    };
}

const PLACEHOLDER_ROOMS: PublicRoom[] = [
    {
        id: 'demo-1', name: 'Interstellar', ownerId: 'demo', movieId: '157336', currentParticipants: 0, maxParticipants: 0, status: 'SUGGESTED', createdAt: new Date().toISOString(),
        owner: { name: 'System' },
        movie: { title: 'Interstellar', posterUrl: 'https://media.themoviedb.org/t/p/w220_and_h330_face/if4TI9LbqNIrzkoOgWjX5PZYDYe.jpg' }
    },
    {
        id: 'demo-2', name: 'Inception', ownerId: 'demo', movieId: '27205', currentParticipants: 0, maxParticipants: 0, status: 'SUGGESTED', createdAt: new Date().toISOString(),
        owner: { name: 'System' },
        movie: { title: 'Inception', posterUrl: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg' }
    },
    {
        id: 'demo-3', name: 'Oppenheimer', ownerId: 'demo', movieId: '872585', currentParticipants: 0, maxParticipants: 0, status: 'SUGGESTED', createdAt: new Date().toISOString(),
        owner: { name: 'System' },
        movie: { title: 'Oppenheimer', posterUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' }
    },
    {
        id: 'demo-4', name: 'Dune: Part Two', ownerId: 'demo', movieId: '693134', currentParticipants: 0, maxParticipants: 0, status: 'SUGGESTED', createdAt: new Date().toISOString(),
        owner: { name: 'System' },
        movie: { title: 'Dune: Part Two', posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg' }
    },
    {
        id: 'demo-5', name: 'Avatar: The Way of Water', ownerId: 'demo', movieId: '76600', currentParticipants: 0, maxParticipants: 0, status: 'SUGGESTED', createdAt: new Date().toISOString(),
        owner: { name: 'System' },
        movie: { title: 'Avatar: The Way of Water', posterUrl: 'https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg' }
    },
];

export const WatchTogetherLanding = () => {
    const router = useRouter();
    const [publicRooms, setPublicRooms] = useState<PublicRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [roomCode, setRoomCode] = useState('');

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
        <div className="min-h-screen bg-black text-white overflow-x-hidden font-sans selection:bg-[#ff5500]/30 flex flex-col items-center">

            {/* Hero Section */}
            <div className="relative w-full min-h-screen flex flex-col items-center justify-center pt-24 md:pt-32 pb-10">
                {/* Background Glows (Subtle) */}
                <div className="absolute top-[-10%] left-0 right-0 h-[500px] bg-gradient-to-b from-[#ff5500]/5 to-transparent pointer-events-none" />

                {/* Header Text */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="text-center z-20 mb-8 md:mb-12 w-full px-4"
                >


                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black mb-4 tracking-tighter uppercase leading-[0.9] text-white drop-shadow-2xl max-w-5xl mx-auto">
                        Xem Phim Cùng Nhau<br />
                        <span className="text-[#ff5500] block mt-1 md:mt-0">Như Trong Rạp Chiếu</span>
                    </h1>
                    <p className="text-sm md:text-base text-gray-400 max-w-xl mx-auto mb-8 font-light">
                        Tạo phòng xem phim, video call và chat trực tiếp cùng bạn bè.<br className="hidden sm:block" />
                        Trải nghiệm điện ảnh ngay tại nhà.
                    </p>

                    <div className="flex flex-col items-center gap-6 w-full">


                        {/* Join by ID Input */}
                        <div className="flex items-center gap-2 w-full max-w-md bg-white/5 p-1.5 rounded-full border border-white/10 focus-within:border-[#ff5500]/50 transition-colors backdrop-blur-sm shadow-lg shadow-black/50">
                            <Input
                                placeholder="Nhập ID phòng để tham gia..."
                                className="border-none bg-transparent h-10 md:h-12 text-white placeholder:text-gray-500 focus-visible:ring-0 focus-visible:ring-offset-0 px-4 flex-1 text-sm md:text-base"
                                value={roomCode}
                                onChange={(e) => setRoomCode(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleJoinByCode()}
                            />
                            <Button
                                onClick={handleJoinByCode}
                                size="sm"
                                className="rounded-full bg-[#1a1a1a] hover:bg-[#ff5500] text-gray-300 hover:text-black font-bold h-9 md:h-11 px-6 transition-all shrink-0"
                            >
                                Vào
                            </Button>
                        </div>
                    </div>
                </motion.div>

                {/* 3D Carousel */}
                <div className="w-full relative flex-1 flex flex-col items-center justify-center perspective-[1000px] z-10">

                    {loading ? (
                        <div className="text-[#ff5500] animate-pulse">Loading experience...</div>
                    ) : (
                        <CurvedCarousel rooms={publicRooms.length > 0 ? publicRooms.slice(0, 5) : PLACEHOLDER_ROOMS} isPlaceholder={publicRooms.length === 0} user={user} />
                    )}

                    {/* Floor Guidelines (Arc Lines) */}
                    <div className="absolute bottom-[20%] w-[120%] h-[300px] border-t border-[#ff5500]/20 rounded-[50%] opacity-50 pointer-events-none transform translate-y-10" />
                    <div className="absolute bottom-[25%] w-[100%] h-[250px] border-t border-[#ff5500]/10 rounded-[50%] opacity-30 pointer-events-none transform translate-y-10" />

                    <div className="absolute bottom-[18%] text-[#ff5500]/40 text-[10px] tracking-[0.4em] font-medium uppercase">
                        Screen
                    </div>
                </div>

                {/* Scroll Down Indicator */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1, duration: 1 }}
                    className="mt-16 mb-8 flex flex-col items-center cursor-pointer z-20 group relative"
                    onClick={scrollToRoomList}
                >
                    <span className="text-[10px] uppercase tracking-widest text-[#555] group-hover:text-[#ff5500] transition-colors mb-2">Xem tất cả phòng</span>
                    <ChevronDown className="w-5 h-5 text-[#333] group-hover:text-[#ff5500] animate-bounce" />
                </motion.div>

                {/* Bottom Fade */}
                <div className="absolute bottom-0 w-full h-[150px] bg-gradient-to-t from-black to-transparent pointer-events-none z-0" />
            </div>

            {/* Room List Section */}
            <div id="room-list" className="w-full max-w-7xl px-6 py-20 bg-black z-20">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-xl font-bold text-white uppercase tracking-wide mb-1">Phòng Đang Chiếu</h2>
                        <p className="text-gray-500 text-sm">Tham gia ngay để xem phim cùng mọi người</p>
                    </div>
                    <div className="flex gap-2">
                        <button key={'Tất cả'} className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${'bg-[#ff5500] text-black'}`}>
                            {'Tất cả'}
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
        </div>
    );
};

// 3D Curved Carousel Component - Refined
const CurvedCarousel = ({ rooms, isPlaceholder = false, user }: { rooms: PublicRoom[]; isPlaceholder?: boolean; user: any }) => {
    // Force 5 items to keep the perfect arc balanced. Fill with placeholders if less.
    const displayRooms = [...rooms];
    // If we have fewer rooms, we could duplicate or show placeholders, but for now let's just center what we have.
    // Ideally odd number looks best.

    const centerIndex = Math.floor(displayRooms.length / 2);
    const router = useRouter();

    return (
        <div className="relative flex items-center justify-center transform-style-3d h-[400px]">
            {displayRooms.map((room, index) => {
                const offset = index - centerIndex;

                // Steeper curve calculations similar to reference
                // Reference shows a very tight arc
                const rotateY = offset * 25; // 25 deg per item
                const translateZ = Math.abs(offset) * -120; // Push sides back
                const translateX = offset * 140; // Spacing
                const zIndex = 50 - Math.abs(offset);
                const opacity = 1 - Math.abs(offset) * 0.2;
                const scale = 1 - Math.abs(offset) * 0.1;

                return (
                    <motion.div
                        key={room.id}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{
                            rotateY: rotateY,
                            z: translateZ,
                            x: translateX,
                            scale: scale,
                            opacity: opacity
                        }}
                        transition={{ duration: 0.8, type: 'spring', stiffness: 100 }}
                        className="absolute w-[240px] h-[360px] rounded-xl overflow-hidden shadow-2xl cursor-pointer group bg-gray-900 border border-white/5"
                        style={{
                            zIndex,
                            transformStyle: 'preserve-3d',
                            // The reference has a box-reflect style reflection
                            WebkitBoxReflect: 'below 0px linear-gradient(to bottom, rgba(0,0,0,0) 60%, rgba(0,0,0,0.4))'
                        }}
                        onClick={() => {
                            if (!user) {
                                toast.error('Vui lòng đăng nhập để tham gia phòng');
                                return;
                            }
                            if (isPlaceholder) {
                                toast.info('Tính năng tạo phòng nhanh đang cập nhật');
                            } else {
                                router.push(`/watch-together/${room.id}`);
                            }
                        }}
                        whileHover={{
                            scale: scale * 1.1,
                            zIndex: 100,
                            border: '1px solid #ff5500',
                            filter: 'brightness(1.2)'
                        }}
                    >
                        {/* Poster */}
                        <div className="absolute inset-0">
                            <img
                                src={room.movie?.poster || room.movie?.posterUrl || room.movie?.backdropUrl || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW92aWV8ZW58MHx8MHx8fDA%3D"}
                                alt={room.name}
                                className="w-full h-full object-cover"
                            />
                            {/* Inner vignette */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                        </div>

                        {/* Live Badge - Pill Shape */}
                        <div className="absolute top-4 left-4">
                            <div className="px-2.5 py-1 bg-[#ff5500] rounded-full flex items-center gap-1.5 shadow-lg shadow-[#ff5500]/20">
                                <span className="w-1.5 h-1.5 bg-black rounded-full animate-pulse" />
                                <span className="text-black text-[10px] font-bold tracking-wider">LIVE</span>
                            </div>
                        </div>

                        {/* Title - Clean Typography */}
                        <div className="absolute bottom-6 left-4 right-4 text-center">
                            <h3 className="text-white font-bold text-xl leading-tight mb-2 drop-shadow-md line-clamp-2" style={{ fontFamily: 'serif' }}>
                                {room.movie?.title || room.name}
                            </h3>
                            {/* Participants pill */}
                            <div className="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded bg-black/40 backdrop-blur-sm border border-white/10 text-[10px] text-gray-300">
                                <Users className="w-3 h-3" />
                                <span>{room.currentParticipants}/{room.maxParticipants}</span>
                            </div>
                        </div>
                    </motion.div>
                );
            })}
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
            className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-[#111] cursor-pointer border border-white/5 hover:border-[#ff5500]/50 transition-all duration-300 hover:-translate-y-1"
        >
            <img
                src={room.movie?.poster || room.movie?.posterUrl || room.movie?.backdropUrl || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW92aWV8ZW58MHx8MHx8fDA%3D"}
                alt={room.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

            <div className="absolute top-3 left-3">
                <div className="px-2 py-0.5 bg-[#ff5500] text-black text-[10px] font-bold rounded flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-black rounded-full animate-pulse" /> LIVE
                </div>
            </div>

            <div className="absolute bottom-0 p-4 w-full">
                <h3 className="text-white font-bold text-lg mb-1 group-hover:text-[#ff5500] transition-colors line-clamp-1">{room.movie?.title || room.name}</h3>
                <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{room.owner?.name}</span>
                    <div className="flex items-center gap-1 text-[#ff5500]">
                        <Users className="w-3 h-3" /> {room.currentParticipants}
                    </div>
                </div>
            </div>
        </div>
    );
}
