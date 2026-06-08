import React, { useState, useRef, useEffect } from 'react';
import { Play, Layers, X, Server, ChevronDown, Search } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { cn, formatServerName } from '@/shared/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface EpisodeListPanelProps {
    sources: any[];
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
    const containerRef = useRef<HTMLDivElement>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const activeEpisodeRef = useRef<HTMLButtonElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Reset search query when panel opens/closes
    useEffect(() => {
        if (!isOpen) {
            setSearchQuery('');
        }
    }, [isOpen]);

    // Scroll active episode into view when popup opens
    useEffect(() => {
        if (isOpen && activeEpisodeRef.current) {
            // Wait for mounting and opening animations to complete (150ms)
            const timer = setTimeout(() => {
                activeEpisodeRef.current?.scrollIntoView({
                    behavior: 'auto',
                    block: 'nearest',
                });
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    if (!sources || sources.length === 0) return null;

    const hasMultipleEpisodes = sources.some(s => s.episodes?.length > 1);
    const hasMultipleServers = sources.length > 1;

    if (!hasMultipleEpisodes && !hasMultipleServers) return null;

    const currentServer = sources[currentServerIndex] || sources[0];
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
        <div ref={containerRef}>
            <Button
                variant="outline"
                size="icon"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "bg-black/60 hover:bg-white/10 border-white/5 text-white backdrop-blur-md rounded-full h-9 w-9 flex items-center justify-center transition-all duration-300",
                    isOpen && "bg-white/20 border-white/20 scale-105"
                )}
                title="Chọn tập & máy chủ"
            >
                <Layers className="w-[18px] h-[18px]" />
            </Button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, x: 20 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95, x: 20 }}
                        className="absolute top-[68px] right-4 w-80 sm:w-[340px] bg-[#141414]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[-12px_12px_40px_rgba(0,0,0,0.8)] overflow-hidden z-[100] flex flex-col max-h-[calc(100vh-120px)] origin-top-right transition-all duration-300"
                    >
                        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                            <h3 className="text-white font-medium text-[15px] flex items-center gap-2">
                                <Layers className="w-4 h-4 text-white/50" />
                                Tập & Máy chủ
                            </h3>
                            <button onClick={() => setIsOpen(false)} className="text-white/50 hover:text-white transition-colors p-1.5 bg-white/5 rounded-full hover:bg-white/10 active:scale-95">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Search Episode bar inside Watch Together popup */}
                        {episodes.length > 5 && (
                            <div className="px-4 py-2 border-b border-white/5 bg-white/[0.01]">
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Tìm tập nhanh... (Ví dụ: 10)"
                                        className="w-full pl-8 pr-7 py-1.5 bg-white/5 hover:bg-white/10 focus:bg-zinc-950 border border-white/10 focus:border-white/20 rounded-xl text-xs text-white placeholder-zinc-500 outline-none transition-all font-medium"
                                    />
                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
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

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                            {hasMultipleServers && (
                                            <div className="mb-4">
                                    <p className="text-[11px] text-white/40 mb-2 uppercase tracking-wider font-semibold flex items-center gap-1.5 px-1">
                                        <Server className="w-3.5 h-3.5" />
                                        Máy chủ
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 px-1">
                                        {sources.map((srv, idx) => {
                                            const isSelected = idx === currentServerIndex;
                                            const serverDisplayName = formatServerName(srv.serverName || srv.name) || `Server ${idx + 1}`;
                                            
                                            // Debug log
                                            if (process.env.NODE_ENV === 'development') {
                                                console.log('Server data:', {
                                                    idx,
                                                    serverName: srv.serverName,
                                                    name: srv.name,
                                                    formatted: serverDisplayName,
                                                    rawServer: srv
                                                });
                                            }
                                            
                                            return (
                                                <button
                                                    key={idx}
                                                    onClick={() => {
                                                        if (isOwnerOrModerator && !isSelected) {
                                                            onSelectEpisodeAndServer(currentEpisode, idx);
                                                            setIsOpen(false);
                                                        }
                                                    }}
                                                    disabled={!isOwnerOrModerator}
                                                    className={cn(
                                                        "px-3.5 py-2 rounded-lg text-xs font-medium transition-all duration-200 border text-center",
                                                        isSelected
                                                            ? "bg-white text-black border-white shadow-lg scale-[1.02]"
                                                            : isOwnerOrModerator
                                                                ? "bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white active:scale-95"
                                                                : "bg-white/5 text-white/20 border-transparent cursor-not-allowed"
                                                    )}
                                                >
                                                    {serverDisplayName}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {searchQuery && filteredEpisodes.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                                    <p className="text-xs text-zinc-500 font-medium">Không tìm thấy tập nào khớp với "{searchQuery}"</p>
                                </div>
                            ) : (
                                filteredEpisodes.length > 0 && (
                                    <div className="space-y-1">
                                        {hasMultipleServers && (
                                            <div className="h-px bg-white/5 mx-1 my-3" />
                                        )}
                                        <p className="text-[11px] text-white/40 mb-2 uppercase tracking-wider font-semibold px-2">
                                            {searchQuery ? `Kết quả tìm kiếm (${filteredEpisodes.length})` : 'Danh sách tập'}
                                        </p>
                                        {filteredEpisodes.map((ep: any) => {
                                            const isCurrent = ep.episodeNumber === currentEpisode;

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
                                                        "w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 text-left group",
                                                        isCurrent
                                                            ? "bg-white/10 cursor-default"
                                                            : isOwnerOrModerator
                                                                ? "hover:bg-white/5 cursor-pointer active:scale-[0.98]"
                                                                : "opacity-50 cursor-not-allowed"
                                                    )}
                                                >
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className={cn(
                                                            "text-[15px]",
                                                            isCurrent ? "text-white font-medium" : "text-white/70 group-hover:text-white"
                                                        )}>
                                                            Tập {ep.episodeNumber}
                                                        </span>
                                                        {(ep.title || ep.name) && (ep.title !== `Tập ${ep.episodeNumber}` && ep.name !== `Tập ${ep.episodeNumber}`) && (
                                                            <span className="text-xs text-white/40 truncate max-w-[200px]">
                                                                {ep.title || ep.name}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {isCurrent && (
                                                        <div className="w-7 h-7 flex items-center justify-center bg-white/10 rounded-full shadow-sm">
                                                            <Play className="w-[10px] h-[10px] text-white fill-current ml-0.5" />
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
