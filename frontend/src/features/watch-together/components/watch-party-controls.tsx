'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Send, Users, MessageSquare, StickyNote, Image as ImageIcon, LogOut, Popcorn, X, Loader2, ThumbsUp, Plus, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/shared/components/ui/dialog";
import { useAuth } from '@/features/auth';
import { useRouter } from 'next/navigation';
import { GiphyPicker } from '@/shared/components/giphy-picker';
import apiClient from '@/shared/lib/api/client';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { ZoomableImage } from '@/shared/components/zoomable-image';

export const WatchPartyControls = () => {
    const { messages, sendMessage, participants, leaveRoom, typingUsers, sendTyping, room } = useWatchTogether();
    const { user } = useAuth();
    const [inputValue, setInputValue] = useState('');
    const [activeTab, setActiveTab] = useState<'chat' | 'participants'>('chat');
    const [showGiphy, setShowGiphy] = useState(false);
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    const [showPlusMenu, setShowPlusMenu] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Filter valid messages
    const validMessages = messages.filter(msg => msg && msg.content);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages.length, typingUsers.length]);

    // Click outside to close Giphy
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                setShowGiphy(false);
            }
        };
        if (showGiphy) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showGiphy]);

    const handleImageSelect = (file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error('Chỉ chấp nhận file ảnh');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa là 10MB');
            return;
        }

        setSelectedImage(file);
        const reader = new FileReader();
        reader.onload = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) handleImageSelect(file);
                break;
            }
        }
    };

    const removeImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSend = async () => {
        if (!inputValue.trim() && selectedImage) {
            toast.error('Vui lòng nhập lời nhắn cho hình ảnh này');
            return;
        }
        if (!inputValue.trim() && !selectedImage) return;

        try {
            let finalImageUrl = null;

            if (selectedImage) {
                setIsUploading(true);
                const response = await apiClient.uploadImage(selectedImage);
                finalImageUrl = response.data.url;
                sendMessage(finalImageUrl, 'IMAGE');
                removeImage();
            }

            if (inputValue.trim()) {
                sendMessage(inputValue);
                setInputValue('');
            }

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = null;
            }
            sendTyping(false);
        } catch (error) {
            console.error('Failed to send message:', error);
            toast.error('Không thể gửi tin nhắn. Vui lòng thử lại.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleGifSelect = (gif: any, e: any) => {
        e.preventDefault();
        if (!inputValue.trim()) {
            toast.error('Vui lòng nhập văn bản trước khi chọn GIF');
            return;
        }

        const gifUrl = gif.images.original.url;
        sendMessage(gifUrl); // Send raw URL, renderer will handle it
        setShowGiphy(false);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        sendTyping(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value);
        if (!typingTimeoutRef.current) {
            sendTyping(true);
        }
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => {
            sendTyping(false);
            typingTimeoutRef.current = null;
        }, 3000); // Stop typing after 3 seconds of inactivity
    };

    const isGifUrl = (text: string) => {
        return !!text.match(/^https?:\/\/.*giphy\.com\/media/);
    };

    // Determine if I am the owner
    const myParticipant = participants.find(p => p.userId === user?.id);
    const isOwner = myParticipant?.role === 'OWNER';
    const router = useRouter();

    const handleLeave = () => {
        if (isOwner) {
            if (confirm('Bạn là chủ phòng. Rời phòng sẽ xóa phòng này và ngắt kết nối tất cả mọi người. Bạn có chắc chắn?')) {
                leaveRoom(true); // Pass true to indicate intentional closure
                router.push('/');
            }
        }
        // Viewers rely on navigation to leave (no button)
    };

    return (
        <div className="flex flex-col h-full bg-[#111214] w-full border-l border-[#2b2d31] relative">
            {/* Header Tabs */}
            <div className="flex items-center justify-between px-4 pt-2 border-b border-[#2b2d31] bg-[#111214] shrink-0 h-12 shadow-sm">
                <div className="flex items-center">
                    <button
                        onClick={() => setActiveTab('chat')}
                        className={`px-4 py-2 text-sm font-medium relative transition-colors ${activeTab === 'chat' ? 'text-white' : 'text-gray-400 hover:text-gray-200'
                            }`}
                    >
                        Chat
                        {activeTab === 'chat' && (
                            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-white rounded-t-full shadow-[0_0_12px_rgba(255,255,255,0.3)]" />
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('participants')}
                        className={`px-4 py-2 text-sm font-medium relative transition-colors ${activeTab === 'participants' ? 'text-white' : 'text-gray-400 hover:text-gray-200'
                            }`}
                    >
                        Participants ({participants.length})
                        {activeTab === 'participants' && (
                            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-white rounded-t-full shadow-[0_0_12px_rgba(255,255,255,0.3)]" />
                        )}
                    </button>
                </div>
                
                <button 
                    onClick={() => {
                        const code = room?.name || room?.title || room?.id;
                        if (code) {
                            navigator.clipboard.writeText(code);
                            toast.success(`Đã sao chép mã phòng: ${code}`);
                        }
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 mr-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all active:scale-95"
                    title="Sao chép mã phòng"
                >
                    <Copy className="w-4 h-4" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider hidden sm:inline">Mã phòng</span>
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden relative bg-[#121212]">
                {/* Logo Watermark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 z-0">
                    <img src="/logo-footer.png" alt="Watermark" className="w-96 object-contain grayscale" />
                </div>
                
                {activeTab === 'chat' ? (
                    <div className="absolute inset-0 flex flex-col z-10">
                        <div
                            className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent relative"
                        >
                            <div className="flex flex-col items-center justify-center p-8 mt-4 mb-6 mx-2 relative overflow-hidden">
                                <div className="absolute top-0 inset-x-0 h-[100px] bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                                <div className="w-20 h-20 flex items-center justify-center mb-4 relative z-10">
                                    <img
                                        src="/popcorn.png"
                                        alt="Popcorn"
                                        width="50"
                                        height="50"
                                        className="drop-shadow-lg"
                                    />
                                </div>
                                <h3 className="text-white/95 text-lg font-bold mb-2 tracking-tight relative z-10">Phòng chat đã sẵn sàng</h3>
                                <p className="text-center text-[#808080] text-[13.5px] max-w-[220px] leading-relaxed relative z-10">
                                    Cùng trò chuyện và chia sẻ cảm xúc khi xem phim với hội bạn nhé!
                                </p>
                            </div>

                            {validMessages.map((msg, i) => {
                                if (msg.type === 'SYSTEM') {
                                    return (
                                        <div key={msg.id || i} className="flex justify-center my-1.5">
                                            <span className="text-xs text-white/40 px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm">
                                                {msg.content}
                                            </span>
                                        </div>
                                    );
                                }
                                const isMe = msg.userId === user?.id;
                                const prevMsg = messages[i - 1];
                                const showHeader = i === 0 ||
                                    prevMsg?.userId !== msg.userId ||
                                    prevMsg?.type === 'SYSTEM' ||
                                    (new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() > 60000);
                                const isGif = isGifUrl(msg.content);

                                return (
                                    <div key={msg.id || i} className={`group flex gap-3 ${!showHeader ? 'mt-0.5' : 'mt-4'}`}>
                                        {showHeader ? (
                                            <Avatar className="h-10 w-10 mt-0.5 cursor-pointer hover:opacity-80 transition-opacity">
                                                <AvatarImage src={msg.user?.avatar} />
                                                <AvatarFallback className="bg-[#5865F2] text-white">
                                                    {msg.user?.name?.[0]?.toUpperCase() || 'U'}
                                                </AvatarFallback>
                                            </Avatar>
                                        ) : (
                                            <div className="w-10" />
                                        )}

                                        <div className="flex-1 min-w-0">
                                            {showHeader && (
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-[15px] font-medium text-white hover:underline cursor-pointer">
                                                        {msg.user?.name || 'Unknown User'}
                                                    </span>
                                                    <span className="text-[11px] text-gray-400 font-medium">
                                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            )}

                                            {isGif || msg.type === 'IMAGE' ? (
                                                <ZoomableImage 
                                                    src={msg.content} 
                                                    alt="Chat media" 
                                                    containerClassName="mt-1 max-w-[280px] shadow-2xl"
                                                    disabled={isGif}
                                                    maxHeight="320px"
                                                />
                                            ) : (
                                                <p className={cn(
                                                    "text-[15px] leading-[1.375rem] transition-colors",
                                                    showHeader ? "text-gray-100" : "text-gray-300"
                                                )}>
                                                    {msg.content}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Giphy Picker Popover */}
                        {showGiphy && (
                            <div ref={pickerRef} className="z-[60]">
                                <GiphyPicker onSelect={handleGifSelect} onClose={() => setShowGiphy(false)} />
                            </div>
                        )}

                        {/* Input Area */}
                        <div className="px-3 pb-3 pt-2 bg-[#121212] border-t border-white/5 shrink-0 z-10 relative">
                            {/* Image Preview */}
                            {imagePreview && (
                                <div className="mb-3 relative inline-block group/preview">
                                    <div className="rounded-xl overflow-hidden border border-white/5 shadow-2xl max-w-[200px] bg-black/20">
                                        <img src={imagePreview} alt="Preview" className="w-full h-auto object-contain" />
                                        {isUploading && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                                                <Loader2 className="w-6 h-6 text-white animate-spin" />
                                            </div>
                                        )}
                                    </div>
                                    {!isUploading && (
                                        <button 
                                            onClick={removeImage}
                                            className="absolute -top-2 -right-2 p-1.5 bg-zinc-900/90 border border-white/10 rounded-full text-white hover:bg-white/10 transition-all shadow-2xl z-20 hover:scale-110"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Typing Indicator - Restored with Avatars & Animation */}
                            <div className="h-[24px] flex items-center px-1 mb-1">
                                <AnimatePresence>
                                    {typingUsers.length > 0 && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 5 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 5 }}
                                            className="flex items-center gap-2 text-[12px] text-zinc-500"
                                        >
                                            {/* Avatar Stack - Smart Handling for Multiple Users */}
                                            <div className="flex -space-x-2.5 items-center mr-2">
                                                {typingUsers.slice(0, 3).map((u, idx) => (
                                                    <motion.div
                                                        key={u.userId}
                                                        animate={{ 
                                                            scale: [1, 1.05, 1],
                                                            opacity: [0.8, 1, 0.8]
                                                        }}
                                                        transition={{ 
                                                            duration: 2, 
                                                            repeat: Infinity, 
                                                            delay: idx * 0.3 
                                                        }}
                                                        className="relative z-[10]"
                                                        style={{ zIndex: 10 - idx }}
                                                    >
                                                        <Avatar className="h-6.5 w-6.5 border-2 border-[#1a1b1e] shadow-md">
                                                            <AvatarImage src={u.user?.avatar} />
                                                            <AvatarFallback className="bg-zinc-800 text-[10px] text-white font-bold">
                                                                {u.user?.name?.[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </motion.div>
                                                ))}
                                                
                                                {/* More Users Indicator (+X) */}
                                                {typingUsers.length > 3 && (
                                                    <motion.div
                                                        animate={{ 
                                                            scale: [1, 1.05, 1],
                                                            opacity: [0.8, 1, 0.8]
                                                        }}
                                                        transition={{ 
                                                            duration: 2, 
                                                            repeat: Infinity, 
                                                            delay: 0.9 
                                                        }}
                                                        className="h-6.5 w-6.5 rounded-full bg-zinc-900 border-2 border-[#1a1b1e] shadow-lg flex items-center justify-center -ml-2.5 relative z-0"
                                                    >
                                                        <span className="text-[9px] font-black text-zinc-400">
                                                            +{typingUsers.length - 3}
                                                        </span>
                                                    </motion.div>
                                                )}
                                            </div>

                                            {/* Messenger Style Typing - Minimalist (Avatars + Dots only) */}
                                            <div className="flex items-center gap-2 mb-[-2px]">
                                                <div className="flex gap-1">
                                                    {[0, 1, 2].map((i) => (
                                                        <motion.div
                                                            key={i}
                                                            animate={{ 
                                                                y: [0, -3.5, 0],
                                                                opacity: [0.4, 1, 0.4],
                                                                scale: [1, 1.1, 1]
                                                            }}
                                                            transition={{ 
                                                                duration: 0.8, 
                                                                repeat: Infinity, 
                                                                delay: i * 0.15,
                                                                ease: "easeInOut"
                                                            }}
                                                            className="w-1.5 h-1.5 bg-zinc-400 rounded-full"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex items-center gap-2 p-1.5 bg-black/40 rounded-xl border border-white/5 transition-all focus-within:border-white/10 focus-within:bg-black/60">
                                <div className="flex-1 flex items-center relative gap-1">
                                    <input 
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleImageSelect(file);
                                            setShowPlusMenu(false);
                                        }}
                                    />
                                    
                                    <div className="relative flex items-center">
                                        <button
                                            type="button"
                                            onClick={() => setShowPlusMenu(!showPlusMenu)}
                                            className={cn(
                                                "p-2.5 rounded-lg transition-all duration-300",
                                                showPlusMenu ? 'text-white' : 'text-zinc-500 hover:text-white'
                                            )}
                                        >
                                            <motion.div 
                                                animate={{ rotate: showPlusMenu ? 45 : 0 }}
                                                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                                            >
                                                <Plus className="h-5 w-5" />
                                            </motion.div>
                                        </button>

                                        <AnimatePresence>
                                            {showPlusMenu && (
                                                <>
                                                    <motion.div 
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        className="fixed inset-0 z-40"
                                                        onClick={() => setShowPlusMenu(false)}
                                                    />
                                                    <motion.div
                                                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                                        exit={{ opacity: 0, y: 10, scale: 0.98 }}
                                                        className="absolute bottom-full left-0 mb-4 w-52 bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden z-50 p-1"
                                                    >
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                fileInputRef.current?.click();
                                                                setShowPlusMenu(false);
                                                            }}
                                                            className="w-full flex items-center gap-3 p-2.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 group"
                                                        >
                                                            <ImageIcon className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" />
                                                            <span className="uppercase tracking-wider">Thêm hình ảnh</span>
                                                        </button>
                                                        
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setShowGiphy(true);
                                                                setShowPlusMenu(false);
                                                            }}
                                                            className="w-full flex items-center gap-3 p-2.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 group"
                                                        >
                                                            <StickyNote className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" />
                                                            <span className="uppercase tracking-wider">Tìm kiếm GIF</span>
                                                        </button>
                                                    </motion.div>
                                                </>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <input
                                        value={inputValue}
                                        onChange={handleInputChange}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        onPaste={handlePaste}
                                        placeholder={`Nhắn tin...`}
                                        className="flex-1 bg-transparent border-none text-[15px] text-zinc-200 placeholder-zinc-600 focus:ring-0 py-2 outline-none h-11"
                                    />
                                </div>
                                <button
                                    onClick={handleSend}
                                    disabled={(!inputValue.trim() && !selectedImage) || isUploading}
                                    className={cn(
                                        "p-2.5 rounded-lg transition-all duration-300 mr-0.5",
                                        (inputValue.trim() || selectedImage) && !isUploading
                                            ? "bg-white text-black hover:bg-zinc-200 shadow-[0_4px_15px_rgba(255,255,255,0.1)] active:scale-95" 
                                            : "text-zinc-700 bg-white/5 cursor-not-allowed opacity-30"
                                    )}
                                >
                                    <Send className="h-4.5 w-4.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="h-full overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-[#1a1b1e]">
                        <div className="mb-2 uppercase text-xs font-bold text-zinc-500 px-2 tracking-wider">
                            Đang trực tuyến — {participants.length}
                        </div>
                        <div className="space-y-0.5">
                            {participants.map(p => (
                                <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-all">
                                    <div className="relative">
                                        <Avatar className="h-8 w-8 border border-white/5 shadow-lg">
                                            <AvatarImage src={p.user?.avatar} />
                                            <AvatarFallback className="bg-zinc-800 text-white text-xs font-bold">
                                                {p.user?.name?.[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#1a1b1e]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <p className={cn(
                                                "text-[14px] font-medium truncate transition-colors",
                                                p.role === 'OWNER' ? 'text-amber-500' : 'text-zinc-400 group-hover:text-white'
                                            )}>
                                                {p.user?.name}
                                                {p.userId === user?.id && <span className="text-zinc-600 ml-1 text-xs font-normal lowercase">(Bạn)</span>}
                                            </p>
                                        </div>
                                        {p.role !== 'VIEWER' && (
                                            <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-px rounded-sm bg-white/5 text-zinc-500 border border-white/5 inline-block mt-0.5">
                                                {p.role}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
