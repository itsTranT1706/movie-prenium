import React, { useState, useRef, useEffect } from 'react';
import { Play, Layers, X, Server, ChevronDown } from 'lucide-react';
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

    if (!sources || sources.length === 0) return null;

    const hasMultipleEpisodes = sources.some(s => s.episodes?.length > 1);
    const hasMultipleServers = sources.length > 1;

    if (!hasMultipleEpisodes && !hasMultipleServers) return null;

    const currentServer = sources[currentServerIndex] || sources[0];
    const episodes = currentServer?.episodes || [];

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
                                                    {formatServerName(srv.serverName || srv.name) || `Server ${idx + 1}`}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {episodes.length > 0 && (
                                <div className="space-y-1">
                                    {hasMultipleServers && (
                                        <div className="h-px bg-white/5 mx-1 my-3" />
                                    )}
                                    <p className="text-[11px] text-white/40 mb-2 uppercase tracking-wider font-semibold px-2">Danh sách tập</p>
                                    {episodes.map((ep: any) => {
                                        const isCurrent = ep.episodeNumber === currentEpisode;

                                        return (
                                            <button
                                                key={ep.episodeNumber}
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
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
