'use client';

import React, { useEffect, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/shared/lib/utils';
import { ZoomableImage } from '@/shared/components/zoomable-image';
import type { Message, Participant } from '../hooks/types';

interface ChatMessagesProps {
    messages: Message[];
    currentUserId: string | undefined;
    participants: Participant[];
    typingUsers: Participant[];
}

const isGifUrl = (text: string) => {
    return !!text.match(/^https?:\/\/.*giphy\.com\/media/);
};

export const ChatMessages: React.FC<ChatMessagesProps> = ({ messages, currentUserId, participants, typingUsers }) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const validMessages = messages.filter(msg => msg && msg.content);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages.length, typingUsers.length]);

    return (
        <>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent relative">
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
                    const isMe = msg.userId === currentUserId;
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

            {/* Typing Indicator */}
            <div className="h-[24px] flex items-center px-1 mb-1">
                <AnimatePresence>
                    {typingUsers.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 5 }}
                            className="flex items-center gap-2 text-[12px] text-zinc-500"
                        >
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
        </>
    );
};