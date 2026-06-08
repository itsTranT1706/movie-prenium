'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/features/watch-together/components/ui/button';
import { Input } from '@/features/watch-together/components/ui/input';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/features/watch-together/components/ui/dialog';
import { Users, Play, ChevronDown, Info, Trash2, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api';
import { useAuth } from '@/features/auth';
import { useLoading } from '@/shared/contexts';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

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
    const { showLoading, hideLoading } = useLoading();
    const [activeTab, setActiveTab] = useState<'explore' | 'my-rooms'>('explore');
    const [roomCode, setRoomCode] = useState('');
    const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<string | null>(null);

    const { user } = useAuth();
    const queryClient = useQueryClient();

    // Query for Explore Rooms (Public Rooms)
    const { data: publicRooms = [], isLoading: loadingPublicRooms } = useQuery<PublicRoom[]>({
        queryKey: ['watch-together', 'public-rooms'],
        queryFn: async () => {
            const result = await apiClient.get<PublicRoom[]>('/watch-together/rooms?limit=20');
            if (result.success) {
                return result.data || [];
            }
            throw new Error(result.error || 'Failed to fetch public rooms');
        },
        enabled: activeTab === 'explore',
    });

    // Query for User's Owned Rooms
    const { data: myRooms = [], isLoading: loadingMyRooms } = useQuery<PublicRoom[]>({
        queryKey: ['watch-together', 'my-rooms'],
        queryFn: async () => {
            const result = await apiClient.getMyRooms(20);
            if (result.success) {
                return result.data || [];
            }
            if (result.error?.includes('Unauthorized') || result.error?.includes('Session expired')) {
                toast.error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
            }
            throw new Error(result.error || 'Failed to fetch my rooms');
        },
        enabled: activeTab === 'my-rooms' && !!user,
    });

    const loading = activeTab === 'explore' ? loadingPublicRooms : loadingMyRooms;

    const handleJoinByCode = async () => {
        if (!user) {
            toast.error('Vui lòng đăng nhập để tham gia phòng');
            return;
        }
        if (!roomCode.trim() || roomCode.length < 6) {
            toast.error('Vui lòng nhập đầy đủ mã phòng (6 ký tự)');
            return;
        }

        try {
            showLoading('fade');
            const result = await apiClient.getRoomByCode(roomCode.trim());
            
            if (result.success && result.data) {
                router.push(`/watch-together/${roomCode.trim()}`);
                // Do not hide loading here to keep it visible during page transition
            } else {
                hideLoading();
                toast.error('Phòng không tồn tại hoặc đã bị giải tán. Vui lòng kiểm tra lại mã!');
            }
        } catch (error) {
            hideLoading();
            console.error('Error verifying room code:', error);
            toast.error('Có lỗi xảy ra khi kiểm tra mã phòng. Vui lòng thử lại sau.');
        }
    };

    // Mutation for Disbanding (Deleting) Rooms
    const deleteRoomMutation = useMutation({
        mutationFn: (roomId: string) => apiClient.deleteRoom(roomId),
        onSuccess: (result) => {
            if (result.success) {
                toast.success('Giải tán phòng thành công');
                queryClient.invalidateQueries({ queryKey: ['watch-together'] });
                setIsDeleteModalOpen(false);
            } else {
                toast.error(result.error || 'Không thể giải tán phòng');
            }
        },
        onError: (error) => {
            console.error('Error deleting room:', error);
            toast.error('Có lỗi xảy ra khi xóa phòng');
        },
        onSettled: () => {
            setRoomToDelete(null);
        }
    });

    const handleDeleteRoom = async (roomId: string) => {
        deleteRoomMutation.mutate(roomId);
    };

    const isDeleting = deleteRoomMutation.isPending ? roomToDelete : null;

    const confirmDelete = (roomId: string) => {
        setRoomToDelete(roomId);
        setIsDeleteModalOpen(true);
    };

    const scrollToRoomList = () => {
        document.getElementById('room-list')?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden font-sans selection:bg-[#e50914]/30 flex flex-col items-center">

            {/* Hero Section with Theater Background */}
            <div className="relative w-full min-h-[90vh] flex flex-col items-center justify-center pt-24 md:pt-32 pb-12 overflow-hidden">
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                    <img
                        src="https://i.pinimg.com/736x/11/26/f3/1126f37253478801ad7638e8e8dbb6ff.jpg"
                        alt="Theater Background"
                        className="w-full h-full object-cover brightness-[0.3]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black z-10" />

                    {/* Cinematic Top Spotlight */}
                    <div className="absolute top-0 left-0 w-full h-full z-10 pointer-events-none mix-blend-screen overflow-hidden">
                        <div className="absolute -top-[20%] left-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(6,182,212,0.15)_0%,transparent_70%)] animate-[pulse_8s_ease-in-out_infinite]" />
                        <div className="absolute -top-[10%] left-[50%] -translate-x-1/2 w-[70%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(168,85,247,0.1)_0%,transparent_70%)] animate-[pulse_6s_ease-in-out_infinite_1s]" />
                        <div className="absolute -top-[20%] right-[10%] w-[60%] h-[100%] bg-[radial-gradient(ellipse_50%_100%_at_top,rgba(229,9,20,0.15)_0%,transparent_70%)] animate-[pulse_10s_ease-in-out_infinite_2s]" />
                    </div>

                    <div
                        className="absolute inset-y-0 right-0 w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                        style={{
                            backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                            backgroundSize: '4px 4px, 4px 4px',
                            backgroundPosition: '0 0, 2px 2px',
                            opacity: 0.2,
                            maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                        }}
                    />
                </div>

                {/* Header Text */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="text-center z-20 mb-8 w-full px-4 relative mt-auto flex flex-col items-center"
                >
                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black mb-6 tracking-[-0.03em] uppercase leading-[0.95] text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.7)] max-w-5xl mx-auto flex flex-col items-center">
                        <span>Xem Phim Cùng Nhau</span>
                        <span className="text-[#e50914] mt-1.5 brightness-110 drop-shadow-[0_0_15px_rgba(229,9,20,0.4)]">Như Trong Rạp Chiếu</span>
                    </h1>
                    
                    <p className="text-base md:text-xl text-white max-w-xl mx-auto mb-3 font-medium drop-shadow-md">
                        Tạo phòng xem phim, video call và chat trực tiếp cùng bạn bè.
                    </p>
                    <p className="text-xs md:text-sm text-white/70 max-w-2xl mx-auto mb-10 font-normal">
                        Sẵn sàng để thưởng thức? Nhập mã phòng để bắt đầu hoặc xem hướng dẫn bên dưới.
                    </p>

                    <div className="flex flex-col items-center gap-10 w-full">
                        {/* Netflix-Style PIN Input Group */}
                        <div className="flex flex-col items-center gap-8 w-full max-w-4xl px-4">
                            <div className="flex gap-2 sm:gap-4 justify-center">
                                {[0, 1, 2, 3, 4, 5].map((index) => (
                                    <div key={index} className="relative group">
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            maxLength={1}
                                            autoComplete="off"
                                            className="w-12 h-14 sm:w-16 sm:h-20 md:w-20 md:h-24 bg-transparent border-2 border-white/20 group-hover:border-white/40 focus:border-white text-center text-2xl sm:text-3xl md:text-5xl font-bold text-white transition-all outline-none"
                                            value={roomCode[index] || ''}
                                            id={`otp-${index}`}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/[^0-9]/g, '');
                                                if (!val) return;
                                                
                                                const newCode = roomCode.split('');
                                                newCode[index] = val.slice(-1);
                                                const combined = newCode.join('');
                                                setRoomCode(combined);
                                                
                                                // Focus next
                                                if (index < 5) {
                                                    document.getElementById(`otp-${index + 1}`)?.focus();
                                                }
                                            }}
                                            onPaste={(e) => {
                                                e.preventDefault();
                                                const pastedData = e.clipboardData.getData('text');
                                                const digitsOnly = pastedData.replace(/[^0-9]/g, '').slice(0, 6);
                                                if (digitsOnly.length > 0) {
                                                    setRoomCode(digitsOnly);
                                                    // Focus the last input box filled, or the 6th input box
                                                    const focusIndex = Math.min(digitsOnly.length - 1, 5);
                                                    setTimeout(() => {
                                                        const focusInput = document.getElementById(`otp-${focusIndex}`);
                                                        if (focusInput) {
                                                            focusInput.focus();
                                                        }
                                                    }, 0);
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Backspace' && !roomCode[index] && index > 0) {
                                                    document.getElementById(`otp-${index - 1}`)?.focus();
                                                    const newCode = roomCode.split('');
                                                    newCode[index - 1] = '';
                                                    setRoomCode(newCode.join(''));
                                                } else if (e.key === 'Backspace' && roomCode[index]) {
                                                    const newCode = roomCode.split('');
                                                    newCode[index] = '';
                                                    setRoomCode(newCode.join(''));
                                                } else if (e.key === 'Enter') {
                                                    handleJoinByCode();
                                                }
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                            
                            <Button
                                onClick={handleJoinByCode}
                                className="cursor-pointer bg-white hover:bg-[#e6e6e6] text-black font-extrabold h-14 md:h-16 px-12 text-lg md:text-xl transition-all shadow-2xl rounded-[4px] flex items-center justify-center gap-4 uppercase tracking-wider group/btn"
                            >
                                <span>Bắt đầu vào</span>
                                <Play className="w-6 h-6 fill-black" />
                            </Button>
                        </div>

                        {/* How To Use Button */}
                        <Button
                            variant="ghost"
                            onClick={() => setIsInstructionsOpen(true)}
                            className="cursor-pointer relative z-50 text-white/40 hover:text-white hover:bg-white/10 rounded-full text-xs font-bold uppercase tracking-widest px-8 h-10 transition-colors"
                        >
                            <Info className="w-4 h-4 mr-2" />
                            Hướng dẫn tạo phòng
                        </Button>
                    </div>
                </motion.div>

                {/* Scroll Down Indicator */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1, duration: 1 }}
                    className="mt-auto mb-4 flex flex-col items-center cursor-pointer z-20 group relative"
                    onClick={scrollToRoomList}
                >
                    <span className="text-[10px] uppercase tracking-widest text-white/30 group-hover:text-[#e50914] transition-colors mb-2">Xem danh sách phòng</span>
                    <ChevronDown className="w-5 h-5 text-white/30 group-hover:text-[#e50914] animate-bounce" />
                </motion.div>

                {/* Bottom Fade */}
                <div className="absolute bottom-0 w-full h-[150px] bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none z-10" />

                {/* Cinematic Curved Divider */}
                <div className="absolute -bottom-[1px] left-0 right-0 h-[60px] md:h-[100px] pointer-events-none z-30 overflow-visible">
                    <svg
                        viewBox="0 0 1440 100"
                        className="w-full h-full block overflow-visible"
                        preserveAspectRatio="none"
                    >
                        <path
                            d="M0,100 L0,0 Q720,-40 1440,0 L1440,100 Z"
                            fill="#000000"
                            stroke="none"
                        />
                        <path
                            d="M0,0 Q720,-44 1440,0 L1440,1 Q720,-36 0,1 Z"
                            fill="#e50914"
                            stroke="none"
                        />
                    </svg>
                </div>
            </div>

            {/* Room List Section */}
            <div id="room-list" className="w-full max-w-7xl px-6 py-20 bg-black z-20 relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-white uppercase tracking-tight mb-2 flex items-center gap-3">
                            <span className="w-1.5 h-6 bg-[#e50914] rounded-full inline-block"></span>
                            {activeTab === 'explore' ? 'Phòng Đang Chiếu' : 'Phòng Của Tôi'}
                        </h2>
                        <p className="text-gray-400 text-xs md:text-sm ml-4.5">
                            {activeTab === 'explore' 
                                ? 'Khám phá các phòng xem chung đang mở và tham gia ngay!' 
                                : 'Quản lý các phòng bạn đang làm máy chủ.'}
                        </p>
                    </div>
                    <div className="flex bg-white/5 p-1 rounded-full border border-white/10 self-start md:self-auto backdrop-blur-sm">
                        <button 
                            onClick={() => setActiveTab('explore')}
                            className={`px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${activeTab === 'explore' ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.3)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                        >
                            Khám phá
                        </button>
                        <button 
                            onClick={() => setActiveTab('my-rooms')}
                            className={`px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${activeTab === 'my-rooms' ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.3)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                        >
                            Phòng của tôi
                        </button>
                    </div>
                </div>

                {activeTab === 'my-rooms' && !user ? (
                    <div className="py-24 flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6">
                            <Users className="w-6 h-6 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Vui lòng đăng nhập</h3>
                        <p className="text-sm text-gray-400 max-w-md mb-8">
                            Bạn cần đăng nhập để xem và quản lý danh sách phòng xem chung do chính bạn tạo ra.
                        </p>
                        <Button 
                            className="bg-[#e50914] hover:bg-[#b00710] font-bold"
                            onClick={() => router.push('/auth/login')}
                        >
                            Đăng nhập ngay
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="flex flex-col gap-3 animate-pulse">
                                    <div className="aspect-video bg-white/5 rounded-xl"></div>
                                    <div className="flex gap-3">
                                        <div className="w-9 h-9 rounded-full bg-white/5"></div>
                                        <div className="flex-1 space-y-2 py-1">
                                            <div className="h-4 bg-white/5 rounded w-3/4"></div>
                                            <div className="h-3 bg-white/5 rounded w-1/2"></div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (activeTab === 'explore' ? publicRooms : myRooms).length > 0 ? (
                            (activeTab === 'explore' ? publicRooms : myRooms).map((room) => (
                                <RoomGridCard 
                                    key={room.id} 
                                    room={room} 
                                    user={user} 
                                    isMyRoom={activeTab === 'my-rooms'}
                                    onDelete={confirmDelete}
                                    isDeleting={isDeleting === room.id}
                                />
                            ))
                        ) : (
                            <div className="col-span-full py-24 flex flex-col items-center justify-center text-center opacity-40">
                                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                                    <Play className="w-6 h-6 text-gray-400 ml-1" />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">
                                    {activeTab === 'explore' ? 'Chưa có phòng chiếu nào' : 'Bạn chưa tạo phòng nào'}
                                </h3>
                                <p className="text-sm text-gray-400 max-w-md">
                                    {activeTab === 'explore' 
                                        ? 'Hiện tại không có phòng công khai nào đang hoạt động. Hãy là người đầu tiên tạo phòng chiếu phim!' 
                                        : 'Bạn chưa có phòng xem chung nào đang hoạt động. Hãy vào trang phim bất kỳ để bắt đầu!'}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <Dialog open={isInstructionsOpen} onOpenChange={setIsInstructionsOpen}>
                <DialogContent className="max-w-[500px] p-8" hideCloseButton>
                    <DialogHeader className="text-left mb-6">
                        <DialogTitle className="flex items-center justify-start gap-3 mb-2 text-2xl">
                            <Info className="w-6 h-6 text-[#e50914]" />
                            Hướng dẫn lấy ID phòng
                        </DialogTitle>
                        <DialogDescription>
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
                                <p className="text-[13.5px] text-gray-400 mt-1 leading-relaxed">Lấy <strong>ID Phòng</strong> hoặc <strong>Đường dẫn (Link)</strong> hiển thị trong phòng gửi cho bạn bè để cùng bắt đầu thưởng thức phim! <br /> <strong>(Nhớ đăng nhập mới xem chung được nha!)</strong></p>
                            </div>
                        </div>
                    </div>
                    <div className="mt-8 pt-6 border-t border-white/10">
                        <Button 
                            onClick={() => setIsInstructionsOpen(false)}
                            className="w-full h-12 bg-white text-black font-bold rounded-none hover:bg-zinc-200 transition-all uppercase tracking-wider"
                        >
                            Đã hiểu, cảm ơn!
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
            
            {/* Disband Room Dialog */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent className="max-w-[420px] p-8" hideCloseButton>
                    <DialogHeader className="text-left mb-10">
                        <DialogTitle className="text-2xl">
                            Giải tán phòng xem chung?
                        </DialogTitle>
                        <DialogDescription>
                            Hành động này sẽ xóa phòng vĩnh viễn và ngắt kết nối với tất cả thành viên hiện có. Bạn có chắc chắn muốn tiếp tục?
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-row items-center justify-end gap-4">
                        <Button
                            variant="ghost"
                            className="flex-1 text-white hover:bg-white/10 h-12 font-bold uppercase tracking-widest text-xs transition-all"
                            onClick={() => setIsDeleteModalOpen(false)}
                        >
                            Hủy bỏ
                        </Button>
                        <Button
                            className="flex-1 bg-white hover:bg-zinc-200 text-black font-black uppercase tracking-widest text-xs h-12 shadow-lg transition-all"
                            onClick={() => roomToDelete && handleDeleteRoom(roomToDelete)}
                            disabled={!!isDeleting}
                        >
                            {isDeleting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                "Giải tán ngay"
                            )}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

const RoomGridCard = ({ 
    room, 
    user, 
    isMyRoom, 
    onDelete,
    isDeleting
}: { 
    room: PublicRoom; 
    user: any;
    isMyRoom?: boolean;
    onDelete?: (roomId: string) => void;
    isDeleting?: boolean;
}) => {
    const router = useRouter();
    const { showLoading } = useLoading();

    return (
        <div className="group flex flex-col gap-3 relative">
            {/* Thumbnail Wrapper */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#111] border border-white/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#e50914]/50 group-hover:shadow-[0_4px_20px_rgba(229,9,20,0.15)]">
                <div 
                    onClick={() => {
                        if (!user) {
                            toast.error('Vui lòng đăng nhập để tham gia phòng');
                            return;
                        }
                        showLoading('fade');
                        router.push(`/watch-together/${room.id}`)
                    }}
                    className="cursor-pointer w-full h-full"
                >
                    <img
                        src={room.movie?.backdropUrl || room.movie?.posterUrl || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW92aWV8ZW58MHx8MHx8fDA%3D"}
                        alt={room.name}
                        className="w-full h-full object-cover transition-all duration-500 brightness-[0.4] group-hover:brightness-[0.6]"
                    />

                    <div
                        className="absolute inset-y-0 right-0 w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                        style={{
                            backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                            backgroundSize: '4px 4px, 4px 4px',
                            backgroundPosition: '0 0, 2px 2px',
                            opacity: 0.3,
                            maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                        }}
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />

                    <div className="absolute top-2 left-2 z-20">
                        <div className="px-2 py-0.5 bg-white border-[1.5px] border-[#e50914] text-[#e50914] text-[10px] uppercase font-bold rounded-full flex items-center gap-1 shadow-md">
                            <span className="w-1 h-1 bg-[#e50914] rounded-full animate-pulse" />
                            LIVE
                        </div>
                    </div>

                    <div className="absolute bottom-2 right-2 z-20">
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-black/60 backdrop-blur-md border border-white/10 text-white font-medium text-[10px] shadow-sm">
                            <Users className="w-3 h-3" />
                            <span>{room.currentParticipants}/{room.maxParticipants}</span>
                        </div>
                    </div>
                </div>

                {/* End Room Button (Host Only) */}
                {isMyRoom && onDelete && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(room.id);
                        }}
                        disabled={isDeleting}
                        className="absolute top-2.5 right-2.5 z-30 w-7 h-7 bg-white hover:bg-neutral-100 text-black rounded-md flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Giải tán phòng"
                    >
                        {isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                        ) : (
                            <X className="w-3.5 h-3.5" strokeWidth={3} />
                        )}
                    </button>
                )}
            </div>

            {/* Info Section */}
            <div 
                onClick={() => {
                    if (!user) {
                        toast.error('Vui lòng đăng nhập để tham gia phòng');
                        return;
                    }
                    showLoading('fade');
                    router.push(`/watch-together/${room.id}`)
                }}
                className="cursor-pointer flex gap-2.5 px-0.5 mt-1"
            >
                <div className="relative w-9 h-9 shrink-0">
                    <div className="absolute inset-0 rounded-full border-2 border-[#e50914] animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite] opacity-50"></div>
                    <div className="relative w-full h-full rounded-full overflow-hidden ring-2 ring-[#e50914] ring-offset-1 ring-offset-black bg-gray-800 z-10">
                        <img
                            src={room.owner?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${room.owner?.name || 'guest'}&backgroundColor=e50914`}
                            alt={room.owner?.name}
                            className="w-full h-full object-cover"
                        />
                    </div>
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                    <h3 className="text-white font-bold text-[14px] leading-[1.3] group-hover:text-[#e50914] transition-colors line-clamp-2" title={room.title || `Xem phim ${room.movie?.title} cùng ${room.owner?.name}`}>
                        {room.title || `Xem phim ${room.movie?.title} cùng ${room.owner?.name}`}
                    </h3>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                        <p className="text-gray-400 font-medium text-[11px] truncate" title={room.movie?.title || 'Phim Bí Ẩn'}>
                            {room.movie?.title || 'Phim Bí Ẩn'}
                        </p>
                        <p className="text-gray-500 text-[10px] truncate">
                            <span className="text-gray-400 font-medium">{room.owner?.name || 'Khách'}</span>
                            <span className="mx-1 text-gray-600">•</span>
                            {getRelativeTimeVN(room.createdAt)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
