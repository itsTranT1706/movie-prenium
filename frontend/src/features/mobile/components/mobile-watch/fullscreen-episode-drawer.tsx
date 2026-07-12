'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search } from 'lucide-react';

interface FullscreenEpisodeDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    seasons: any[];
    currentServerId: string;
    currentEpisodeId: string;
    onEpisodeClick: (seasonId: string, epId: string) => void;
}

export function FullscreenEpisodeDrawer({
    isOpen,
    onClose,
    seasons,
    currentServerId,
    currentEpisodeId,
    onEpisodeClick,
}: FullscreenEpisodeDrawerProps) {
    const [selectedSeasonId, setSelectedSeasonId] = useState(currentServerId);
    const [searchQuery, setSearchQuery] = useState('');

    const selectedSeason = seasons?.find((s) => s.id === selectedSeasonId) || seasons?.[0];
    const episodes = selectedSeason?.episodes || [];

    const filteredEpisodes = searchQuery.trim()
        ? episodes.filter((ep: any) => {
            const cleanQuery = searchQuery.toLowerCase().trim();
            const numMatch = cleanQuery.match(/(\d+)$/);

            if (numMatch) {
                const searchNum = parseInt(numMatch[1], 10);
                const epNum = parseInt(String(ep.number), 10);
                const titleNumbers = ((ep.title || '').match(/\d+/g) || []).map((n: string) => parseInt(n, 10));
                const hasExactNum = epNum === searchNum || titleNumbers.includes(searchNum);
                const textBeforeNum = cleanQuery.replace(/\d+$/, '').trim();

                if (textBeforeNum) {
                    const titleLower = (ep.title || '').toLowerCase();
                    return titleLower.includes(textBeforeNum) && hasExactNum;
                }
                return hasExactNum;
            }

            const titleLower = (ep.title || '').toLowerCase();
            return String(ep.number).includes(cleanQuery) || titleLower.includes(cleanQuery);
        })
        : episodes;

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        className="absolute inset-0 bg-black/60 z-[90] cursor-pointer"
                    />
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                        className="absolute right-0 top-0 bottom-0 w-72 bg-zinc-950/95 border-l border-white/10 z-[100] flex flex-col h-full text-white shadow-2xl backdrop-blur-md"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-3.5 border-b border-white/10 shrink-0">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Chọn Tập Phim</span>
                            <button onClick={onClose} className="p-1 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {seasons?.length > 1 && (
                            <div className="p-2 border-b border-white/5 flex gap-1.5 overflow-x-auto scrollbar-none shrink-0">
                                {seasons.map((s) => (
                                    <button
                                        key={s.id}
                                        onClick={() => setSelectedSeasonId(s.id)}
                                        className={`px-2.5 py-1.5 rounded text-[8px] font-black uppercase tracking-wider transition-all border shrink-0 ${
                                            selectedSeasonId === s.id
                                                ? 'bg-white border-white text-black'
                                                : 'bg-zinc-900 border-white/5 text-zinc-400'
                                        }`}
                                    >
                                        {s.name || `Server ${s.number}`}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="p-3 border-b border-white/5 shrink-0">
                            <div className="relative">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Tìm số tập..."
                                    className="w-full bg-zinc-900/85 border border-white/5 focus:border-white/20 text-white rounded px-3.5 py-2 pl-8 pr-7 text-[10px] font-bold tracking-wide outline-none placeholder:text-zinc-600 transition-all"
                                />
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500" />
                                {searchQuery && (
                                    <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-white">
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                            {filteredEpisodes.length === 0 ? (
                                <div className="text-center py-8 text-zinc-500 text-[10px] font-bold uppercase tracking-wider">
                                    {searchQuery.trim() ? 'Không tìm thấy tập phim' : 'Không có tập phim'}
                                </div>
                            ) : (
                                filteredEpisodes.map((ep: any) => {
                                    const isActive = selectedSeasonId === currentServerId && ep.id === currentEpisodeId;
                                    return (
                                        <button
                                            key={ep.id}
                                            id={isActive ? 'fullscreen-active-episode-item' : undefined}
                                            onClick={() => { onEpisodeClick(selectedSeasonId || 'server1', ep.id); onClose(); }}
                                            className={`w-full flex items-center justify-between p-3 rounded text-left transition-all active:scale-[0.98] border ${
                                                isActive
                                                    ? 'bg-white border-white text-black font-black'
                                                    : 'bg-zinc-900/50 border-white/5 text-zinc-400 hover:bg-zinc-900 hover:text-white'
                                            }`}
                                        >
                                            <div className="flex flex-col">
                                                <span className={`text-[10px] font-black uppercase tracking-wider ${isActive ? 'text-black' : 'text-white'}`}>
                                                    TẬP {ep.number}
                                                </span>
                                                {ep.title && (
                                                    <span className="text-[8px] text-zinc-500 font-medium mt-0.5 truncate max-w-[180px]">{ep.title}</span>
                                                )}
                                            </div>
                                            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}