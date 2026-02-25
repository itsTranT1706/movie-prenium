'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useWatchTogether } from '../context/watch-together-context';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Send, Users, MessageSquare, StickyNote, Image as ImageIcon, LogOut, Popcorn } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useAuth } from '@/features/auth';
import { useRouter } from 'next/navigation';
import { GiphyFetch } from '@giphy/js-fetch-api';
import { Grid } from '@giphy/react-components';

// Simple Popover Component internal for now or use library if available
// We will use a custom absolute div for Giphy Picker

const gf = new GiphyFetch(process.env.NEXT_PUBLIC_GIPHY_API_KEY || 'asDqhAHzyHownQyFDeIXnUNXok1USLZ4');

const GiphyPicker = ({ onSelect, onClose }: { onSelect: (gif: any, e: any) => void; onClose: () => void }) => {
    const [term, setTerm] = useState('');
    const fetchGifs = (offset: number) => {
        return term ? gf.search(term, { offset, limit: 10 }) : gf.trending({ offset, limit: 10 });
    };

    return (
        <div className="absolute bottom-16 right-4 z-50 w-[320px] h-[400px] bg-[#1a1b1e] border border-[#2b2d31] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-3 border-b border-[#2b2d31] bg-[#111214] flex gap-2">
                <input
                    autoFocus
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder="Search GIFs..."
                    className="flex-1 bg-[#2b2d31] border-none text-white h-9 rounded px-3 text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
                />
                <button onClick={onClose} className="text-gray-400 hover:text-white px-2">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-[#2b2d31]">
                <Grid
                    width={300}
                    columns={2}
                    fetchGifs={fetchGifs}
                    key={term}
                    onGifClick={onSelect}
                    noLink
                    hideAttribution
                />
            </div>
            <div className="p-1 bg-[#111214] flex justify-center border-t border-[#2b2d31]">
                <div className="text-[10px] text-gray-500">Powered by GIPHY</div>
            </div>
        </div>
    );
};

export const WatchPartyControls = () => {
    const { messages, sendMessage, participants, leaveRoom, typingUsers, sendTyping } = useWatchTogether();
    const { user } = useAuth();
    const [inputValue, setInputValue] = useState('');
    const [activeTab, setActiveTab] = useState<'chat' | 'participants'>('chat');
    const [showGiphy, setShowGiphy] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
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

    const handleSend = () => {
        if (!inputValue.trim()) return;
        sendMessage(inputValue);
        setInputValue('');
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        sendTyping(false);
    };

    const handleGifSelect = (gif: any, e: any) => {
        e.preventDefault();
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
        return text.match(/^https?:\/\/.*giphy\.com\/media/);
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
                            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-red-500 rounded-t-full shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('participants')}
                        className={`px-4 py-2 text-sm font-medium relative transition-colors ${activeTab === 'participants' ? 'text-white' : 'text-gray-400 hover:text-gray-200'
                            }`}
                    >
                        Participants ({participants.length})
                        {activeTab === 'participants' && (
                            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-red-500 rounded-t-full shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                        )}
                    </button>
                </div>

                {/* Leave Button - Only show for OWNER */}
                {isOwner && (
                    <button
                        onClick={handleLeave}
                        className="p-2 rounded-full transition-colors text-red-500 hover:bg-red-500/10 hover:text-red-400"
                        title="Kết thúc phòng (End Party)"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                )}
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden relative bg-[#1a1b1e]">
                {activeTab === 'chat' ? (
                    <div className="absolute inset-0 flex flex-col">
                        <div
                            className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-[#1a1b1e] scrollbar-track-transparent"
                        >
                            <div className="flex flex-col items-center justify-center p-8 mt-4 mb-6 mx-2 relative overflow-hidden">
                                <div className="absolute top-0 inset-x-0 h-[100px] bg-gradient-to-b from-[#e50914]/5 to-transparent pointer-events-none" />
                                <div className="w-20 h-20 bg-[#e50914]/5 rounded-full flex items-center justify-center mb-4 relative z-10">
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
                                            <span className="text-xs text-gray-400 px-3 py-1 rounded-full bg-white/5 border border-white/5">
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

                                            {isGif ? (
                                                <div className="mt-1 rounded-lg overflow-hidden max-w-[280px] border border-white/10 shadow-lg">
                                                    <img src={msg.content} alt="GIF" className="w-full h-auto object-cover" />
                                                </div>
                                            ) : (
                                                <p className={`text-[15px] leading-[1.375rem] text-gray-100 whitespace-pre-wrap ${!showHeader ? 'text-gray-300' : ''}`}>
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
                        {typingUsers.length > 0 && (
                            <div className="absolute bottom-[80px] left-5 flex items-center gap-2 mb-2 px-3 py-1.5 rounded-full bg-[#1e1e1e]/90 text-xs text-gray-400 z-10 animate-in fade-in slide-in-from-bottom-2 border border-white/5 shadow-lg">
                                <div className="flex -space-x-1.5">
                                    {typingUsers.slice(0, 3).map((u) => (
                                        <Avatar key={u.userId} className="w-5 h-5 border-[1.5px] border-[#1e1e1e] shadow-sm relative z-10">
                                            <AvatarImage src={u.user?.avatar} />
                                            <AvatarFallback className="bg-[#5865F2] text-[9px] text-white font-medium">
                                                {u.user?.name?.[0]?.toUpperCase() || 'U'}
                                            </AvatarFallback>
                                        </Avatar>
                                    ))}
                                    {typingUsers.length > 3 && (
                                        <div className="w-5 h-5 rounded-full bg-[#2a2a2a] border-[1.5px] border-[#1e1e1e] flex items-center justify-center text-[9px] font-bold text-gray-300 z-20">
                                            +{typingUsers.length - 3}
                                        </div>
                                    )}
                                </div>
                                <span className="ml-1">
                                    <span className="font-semibold text-gray-300">
                                        {typingUsers.map(u => u.user.name).slice(0, 3).join(', ')}
                                        {typingUsers.length > 3 ? ` và ${typingUsers.length - 3} người khác` : ''}
                                    </span>
                                    {' '}đang soạn tin...
                                </span>
                                <div className="flex gap-[3px] ml-0.5 opacity-80 pt-1">
                                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                    <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" />
                                </div>
                            </div>
                        )}

                        {/* Giphy Picker Popover */}
                        {showGiphy && (
                            <div ref={pickerRef}>
                                <GiphyPicker onSelect={handleGifSelect} onClose={() => setShowGiphy(false)} />
                            </div>
                        )}

                        {/* Input Area */}
                        <div className="px-4 pb-6 pt-2 bg-[#1a1b1e] border-t border-[#2b2d31] shrink-0">
                            {/* Typing Indicator */}
                            <div className="h-[20px] flex items-center px-1 mb-1">
                                {typingUsers.length > 0 && (
                                    <div className="flex items-center gap-2 text-[11.5px] font-medium text-gray-400 animate-in fade-in slide-in-from-bottom-1">
                                        <div className="flex -space-x-1.5">
                                            {typingUsers.slice(0, 3).map((u) => (
                                                <Avatar key={u.userId} className="w-4 h-4 border-[1px] border-[#1a1b1e] shadow-sm relative z-10">
                                                    <AvatarImage src={u.user?.avatar} />
                                                    <AvatarFallback className="bg-[#5865F2] text-[8px] text-white font-semibold flex items-center justify-center">
                                                        {u.user?.name?.[0]?.toUpperCase() || 'U'}
                                                    </AvatarFallback>
                                                </Avatar>
                                            ))}
                                            {typingUsers.length > 3 && (
                                                <div className="w-4 h-4 rounded-full bg-[#2a2a2a] border-[1px] border-[#1a1b1e] flex items-center justify-center text-[8px] font-bold text-gray-300 z-20">
                                                    +{typingUsers.length - 3}
                                                </div>
                                            )}
                                        </div>
                                        <span className="ml-1 tracking-wide">
                                            <span className="font-semibold text-white/80">
                                                {typingUsers.map(u => u.user.name).slice(0, 3).join(', ')}
                                                {typingUsers.length > 3 ? ` và ${typingUsers.length - 3} người khác` : ''}
                                            </span>
                                            {' '}đang soạn tin...
                                        </span>
                                        <div className="flex gap-[3px] ml-1 opacity-80 mt-[3px]">
                                            <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                            <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                            <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-2 p-2 bg-[#2b2d31] rounded-xl shadow-lg border border-[#1e1f22]">
                                <div className="flex-1 flex gap-2 w-full">
                                    <button
                                        onClick={() => setShowGiphy(!showGiphy)}
                                        className={`p-2 rounded-lg hover:bg-white/10 transition-colors ${showGiphy ? 'text-indigo-400 bg-white/5' : 'text-gray-400'}`}
                                        title="Send GIF"
                                    >
                                        <StickyNote className="h-5 w-5" />
                                    </button>
                                    <input
                                        value={inputValue}
                                        onChange={handleInputChange}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        placeholder={`Message #${activeTab}`}
                                        className="flex-1 bg-[#111214] border border-white/10 rounded-lg px-4 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-white/30 focus:outline-none transition-all shadow-inner"
                                    />
                                </div>
                                <button
                                    onClick={handleSend}
                                    disabled={!inputValue.trim()}
                                    className={`p-2.5 rounded-full hover:bg-white/10 active:scale-95 transition-all duration-200 mr-1 ${inputValue.trim() ? 'text-white bg-indigo-500 hover:bg-indigo-600 shadow-md' : 'text-gray-500 cursor-not-allowed'
                                        }`}
                                >
                                    <Send className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="h-full overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-[#1a1b1e]">
                        <div className="mb-2 uppercase text-xs font-bold text-gray-400 px-2">
                            Online — {participants.length}
                        </div>
                        <div className="space-y-0.5">
                            {participants.map(p => (
                                <div key={p.id} className="flex items-center gap-3 p-2 rounded hover:bg-[#35373c] cursor-pointer group transition-colors">
                                    <div className="relative">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={p.user?.avatar} />
                                            <AvatarFallback className="bg-[#5865F2] text-white text-xs">
                                                {p.user?.name?.[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#2b2d31]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <p className={`text-[15px] font-medium truncate ${p.role === 'OWNER' ? 'text-[#eab308]' : 'text-gray-300 group-hover:text-white'
                                                }`}>
                                                {p.user?.name}
                                                {p.id === user?.id && <span className="text-gray-500 ml-1 text-xs font-normal">(You)</span>}
                                            </p>
                                        </div>
                                        {p.role !== 'VIEWER' && (
                                            <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-px rounded bg-[#1e1f22] text-gray-400 border border-white/5 inline-block mt-0.5">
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
