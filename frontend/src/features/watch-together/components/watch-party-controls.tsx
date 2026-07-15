'use client';

import React, { useState, useRef } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { Copy } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ChatMessages } from './chat-messages';
import { ChatInput } from './chat-input';
import { ParticipantsList } from './participants-list';
import apiClient from '@/shared/lib/api/client';

export const WatchPartyControls = () => {
    const { messages, sendMessage, participants, leaveRoom, typingUsers, sendTyping, room } = useWatchTogether();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<'chat' | 'participants'>('chat');
    const [isUploading, setIsUploading] = useState(false);

    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const router = useRouter();

    const myParticipant = participants.find(p => p.userId === user?.id);
    const isOwner = myParticipant?.role === 'OWNER';

    const getTypingTimeoutRef = () => typingTimeoutRef;

    const handleSendMessage = (content: string) => {
        sendMessage(content);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        sendTyping(false);
    };

    const handleSendImage = async (file: File) => {
        setIsUploading(true);
        try {
            const response = await apiClient.uploadImage(file, 'chat');
            
            if (response.success && response.data?.url) {
                sendMessage(response.data.url, 'IMAGE');
            }
        } catch (error) {
            console.error('Failed to upload image:', error);
            toast.error('Không thể gửi tin nhắn. Vui lòng thử lại.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleLeave = () => {
        if (isOwner) {
            if (confirm('Bạn là chủ phòng. Rời phòng sẽ xóa phòng này và ngắt kết nối tất cả mọi người. Bạn có chắc chắn?')) {
                leaveRoom(true);
                router.push('/');
            }
        }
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
                        const code = room?.publicCode || room?.id;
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
                    <img src="/logo-footer.webp" alt="Watermark" className="w-96 object-contain grayscale" />
                </div>

                {activeTab === 'chat' ? (
                    <div className="absolute inset-0 flex flex-col z-10">
                        <ChatMessages
                            messages={messages}
                            currentUserId={user?.id}
                            participants={participants}
                            typingUsers={typingUsers}
                        />

                        <ChatInput
                            onSendMessage={handleSendMessage}
                            onSendImage={handleSendImage}
                            onSendTyping={sendTyping}
                            getTypingTimeoutRef={getTypingTimeoutRef}
                            imageUploading={isUploading}
                        />
                    </div>
                ) : (
                    <ParticipantsList
                        participants={participants}
                        localUserId={user?.id}
                    />
                )}
            </div>
        </div>
    );
};