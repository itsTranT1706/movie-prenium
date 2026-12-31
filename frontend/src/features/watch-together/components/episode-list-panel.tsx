import React, { useState, useRef, useEffect } from 'react';
import { Play, X, Server, Search } from 'lucide-react';
import { EpisodeListIcon } from '@/shared/components/icons/phephim-icons';
import { cn, formatServerName } from '@/shared/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import type { RoomServer } from '../lib/room-servers';

interface EpisodeListPanelProps {
    sources: RoomServer[];
    currentEpisode: number;
    currentServerIndex: number;
    isOwnerOrModerator: boolean;
    onSelectEpisodeAndServer: (episodeNumber: number, serverIndex: number) => void;
}

export function EpisodeListPanel({
    sources,
    currentEpisode,
    currentServerIndex,
    isOwnerOrModerator,
    onSelectEpisodeAndServer
}: EpisodeListPanelProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const activeEpisodeRef = useRef<HTMLButtonElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Reset search query when panel closes
    useEffect(() => {
        if (!isOpen) setSearchQuery('');
    }, [isOpen]);

    // Scroll active episode into view when panel opens
    useEffect(() => {
        if (isOpen && activeEpisodeRef.current) {
            const timer = setTimeout(() => {
                activeEpisodeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    if (!sources || sources.length === 0) return null;

    const hasMultipleEpisodes = sources.some(s => s.episodes?.length > 1);
    const hasMultipleServers = sources.length > 1;
    if (!hasMultipleEpisodes && !hasMultipleServers) return null;

    const currentServer = sources.find((s) => s.index === currentServerIndex) || sources[0];
    const episodes = currentServer?.episodes || [];

    const filteredEpisodes = React.useMemo(() => {
        if (!searchQuery.trim()) return episodes;
        const query = searchQuery.trim().toLowerCase();
        return episodes.filter((ep: any) => {
            const epNumStr = String(ep.episodeNumber);
            const epTitleStr = (ep.title || ep.name || '').toLowerCase();
            return epNumStr.includes(query) || epTitleStr.includes(query);
        });
    }, [episodes, searchQuery]);

    return (
        <>
            {/* Trigger button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "text-white/70 hover:text-white transition-all duration-300 flex-shrink-0 p-1.5 hover:bg-white/10 rounded-lg active:scale-90",
                    isOpen && "bg-white/10 text-white"
                )}
                title="Chọn tập & máy chủ"
            >
                <EpisodeListIcon className="w-10 h-10" strokeWidth={1} />
            </button>

            {/* Sidebar — rendered via AnimatePresence, fixed position over video column */}
            {mounted && createPortal(
                <AnimatePresence>
                    {isOpen && (
                        <>
                            {/* Backdrop */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="fixed inset-0 z-[100000]"
                                onClick={() => setIsOpen(false)}
                            />

                            {/* Sidebar panel */}
                            <motion.div
                                initial={{ x: '100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '100%' }}
                                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                                className="fixed top-0 right-0 bottom-0 z-[100001] w-80 md:w-[350px] flex flex-col bg-zinc-950/98 border-l border-white/10 shadow-2xl"
                                onClick={(e) => e.stopPropagation()}
                            >
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-4 border-b border-white/10 shrink-0">
                                <span className="text-sm font-bold text-white flex items-center gap-2">
                                    <EpisodeListIcon className="w-5 h-5 text-white/60" strokeWidth={1} />
                                    Tập & Máy chủ
                                </span>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="w-7 h-7 flex items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer shrink-0"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Search bar */}
                            {episodes.length > 5 && (
                                <div className="px-4 py-3 border-b border-white/5 shrink-0">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Tìm tập nhanh... (Ví dụ: 10)"
                                            className="w-full pl-9 pr-7 py-2 bg-white/5 hover:bg-white/8 focus:bg-zinc-900 border border-white/10 focus:border-white/25 rounded-xl text-xs text-white placeholder-zinc-500 outline-none transition-all"
                                        />
                                        {searchQuery && (
                                            <button
                                                onClick={() => setSearchQuery('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Scrollable content */}
                            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto py-2">
                                {/* Server selector */}
                                {hasMultipleServers && (
                                    <div className="px-3 mb-2">
                                        <p className="text-[11px] text-white/40 mb-2 uppercase tracking-wider font-semibold flex items-center gap-1.5 px-1">
                                            <Server className="w-3.5 h-3.5" />
                                            Máy chủ
                                        </p>
                                        <div className="grid grid-cols-2 gap-2">
                                            {sources.map((srv, idx) => {
                                                const isSelected = srv.index === currentServerIndex;
                                                // Ours keep their full name: shortened, they would look like the third-party ones.
                                                const name = srv.hosted ? srv.serverName : formatServerName(srv.serverName) || `Server ${idx + 1}`;
                                                return (
                                                    <button
                                                        key={srv.index}
                                                        onClick={() => {
                                                            if (isOwnerOrModerator && !isSelected) {
                                                                onSelectEpisodeAndServer(currentEpisode, srv.index);
                                                                setIsOpen(false);
                                                            }
                                                        }}
                                                        disabled={!isOwnerOrModerator}
                                                        className={cn(
                                                            "px-3.5 py-2 rounded-lg text-xs font-medium transition-all duration-200 border text-center",
                                                            isSelected
                                                                ? "bg-white text-black border-white shadow-lg"
                                                                : isOwnerOrModerator
                                                                    ? "bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white active:scale-95"
                                                                    : "bg-white/5 text-white/20 border-transparent cursor-not-allowed"
                                                        )}
                                                    >
                                                        {name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        {hasMultipleEpisodes && <div className="h-px bg-white/5 mt-4 mb-2" />}
                                    </div>
                                )}

                                {/* Episode list */}
                                {filteredEpisodes.length === 0 && searchQuery ? (
                                    <div className="flex items-center justify-center py-10 px-4">
                                        <p className="text-xs text-zinc-500 text-center">Không tìm thấy tập nào khớp với "{searchQuery}"</p>
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-[11px] text-white/40 mb-1 uppercase tracking-wider font-semibold px-4">
                                            {searchQuery ? `Kết quả (${filteredEpisodes.length})` : 'Danh sách tập'}
                                        </p>
                                        {filteredEpisodes.map((ep: any) => {
                                            const isCurrent = ep.episodeNumber === currentEpisode;
                                            const thumb = ep.thumbnail || ep.posterUrl;
                                            return (
                                                <button
                                                    key={ep.episodeNumber}
                                                    ref={isCurrent ? activeEpisodeRef : undefined}
                                                    onClick={() => {
                                                        if (isOwnerOrModerator && !isCurrent) {
                                                            onSelectEpisodeAndServer(ep.episodeNumber, currentServerIndex);
                                                            setIsOpen(false);
                                                        }
                                                    }}
                                                    disabled={!isOwnerOrModerator || isCurrent}
                                                    className={cn(
                                                        "w-full flex items-center gap-3 px-4 py-3 text-left transition-all group",
                                                        isCurrent ? "bg-white/5 cursor-default" : isOwnerOrModerator ? "hover:bg-white/5 cursor-pointer" : "opacity-50 cursor-not-allowed"
                                                    )}
                                                >
                                                    {/* Thumbnail */}
                                                    <div className={cn(
                                                        "relative shrink-0 w-24 h-[54px] rounded-lg overflow-hidden border-2 transition-all",
                                                        isCurrent ? "border-[#e2b659] shadow-[0_0_12px_rgba(226,182,89,0.25)]" : "border-zinc-800 group-hover:border-zinc-600"
                                                    )}>
                                                        {thumb ? (
                                                            <img src={thumb} alt={`Tập ${ep.episodeNumber}`} className="w-full h-full object-cover" loading="lazy" />
                                                        ) : (
                                                            <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                                                                <Play className="w-5 h-5 text-zinc-600 fill-zinc-600" />
                                                            </div>
                                                        )}
                                                        {isCurrent && (
                                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                                <div className="w-5 h-5 rounded-full border-2 border-[#e2b659] flex items-center justify-center">
                                                                    <Play className="w-2.5 h-2.5 text-[#e2b659] fill-[#e2b659] ml-0.5" />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Info */}
                                                    <div className="flex flex-col gap-0.5 min-w-0">
                                                        <span className={cn(
                                                            "text-sm font-semibold truncate",
                                                            isCurrent ? "text-[#e2b659]" : "text-white/80 group-hover:text-white"
                                                        )}>
                                                            Tập {ep.episodeNumber}
                                                        </span>
                                                        {(ep.title || ep.name) && ep.title !== `Tập ${ep.episodeNumber}` && (
                                                            <span className="text-xs text-zinc-500 truncate">{ep.title || ep.name}</span>
                                                        )}
                                                        {isCurrent && (
                                                            <span className="text-[10px] text-[#e2b659] font-semibold uppercase tracking-wider">Đang phát</span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
                </AnimatePresence>,
                document.body
            )}
        </>
    );
}
