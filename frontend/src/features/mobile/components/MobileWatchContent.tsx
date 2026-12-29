'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Play, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { EpisodeCard, EpisodePicturesToggle, hasDetails } from '@/features/watch/components/episode-card';
import { useEpisodePictures } from '@/features/watch/lib/episode-view';

interface MobileWatchContentProps {
    movie: any;
    seasons: any[];
    currentSeasonId?: string;
    currentEpisodeId?: string;
}

const CHUNK_SIZE = 50;

export function MobileWatchContent({
    movie,
    seasons,
    currentSeasonId,
    currentEpisodeId,
}: MobileWatchContentProps) {
    const [selectedSeasonId, setSelectedSeasonId] = useState(currentSeasonId || seasons[0]?.id);
    const [isCollapsed, setIsCollapsed] = useState(true);
    const selectedSeason = seasons.find((s) => s.id === selectedSeasonId) || seasons[0];

    const allEpisodesRaw = selectedSeason?.episodes || [];

    // Deduplicate and sort episodes ascending by number to ensure a perfectly clean and sequential UI
    const allEpisodes = useMemo(() => {
        const seen = new Set();
        const deduped = allEpisodesRaw.filter((ep: any) => {
            const num = Number(ep.number);
            if (seen.has(num)) return false;
            seen.add(num);
            return true;
        });
        return deduped.sort((a: any, b: any) => Number(a.number) - Number(b.number));
    }, [allEpisodesRaw]);
    
    const [pictures, setPictures] = useEpisodePictures();
    const canShowCards = hasDetails(allEpisodes);
    const showCards = canShowCards && pictures;
    const gridClass = showCards ? 'grid grid-cols-2 gap-x-3 gap-y-4' : 'grid grid-cols-3 gap-2 transition-all duration-300';

    // Chunk episodes into ranges of CHUNK_SIZE (50) - Memoized to prevent render loop
    const chunks = useMemo(() => {
        const result: any[][] = [];
        for (let i = 0; i < allEpisodes.length; i += CHUNK_SIZE) {
            result.push(allEpisodes.slice(i, i + CHUNK_SIZE));
        }
        return result;
    }, [allEpisodes]);

    const [selectedChunkIndex, setSelectedChunkIndex] = useState<number>(0);
    const [searchQuery, setSearchQuery] = useState('');

    // Sync selectedSeasonId when currentSeasonId changes (e.g. from Continue Watching navigation)
    useEffect(() => {
        if (currentSeasonId) {
            setSelectedSeasonId(currentSeasonId);
        }
    }, [currentSeasonId]);

    // Sync selected chunk with the current episode on mount/change
    useEffect(() => {
        if (chunks.length > 0) {
            const activeIdx = chunks.findIndex(chunk => 
                chunk.some(ep => ep.id === currentEpisodeId)
            );
            setSelectedChunkIndex(activeIdx !== -1 ? activeIdx : 0);
        }
    }, [currentEpisodeId, selectedSeasonId]);

    // Smoothly scroll active episode to the center of view only when the list is expanded manually
    useEffect(() => {
        if (!isCollapsed) {
            const timer = setTimeout(() => {
                const activeEl = document.getElementById("active-episode-item");
                if (activeEl) {
                    activeEl.scrollIntoView({ behavior: 'auto', block: 'center' });
                }
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [isCollapsed]);

    const params = useParams();
    const urlId = params?.id as string;
    const watchId = urlId || getWatchUrlId({
        slug: movie.slug,
        externalId: movie.externalId,
        provider: movie.provider,
        id: movie.id,
        title: movie.title,
    }) || movie.slug;

    // Filter episodes based on user search query
    const filteredEpisodes = useMemo(() => {
        if (!searchQuery.trim()) return [];
        return allEpisodes.filter((ep: any) => {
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
                    const hasText = titleLower.includes(textBeforeNum) || 'tập'.includes(textBeforeNum);
                    return hasText && hasExactNum;
                }
                return hasExactNum;
            }
            
            const titleLower = (ep.title || '').toLowerCase();
            return String(ep.number).includes(cleanQuery) || titleLower.includes(cleanQuery);
        });
    }, [allEpisodes, searchQuery]);

    const currentChunk = chunks[selectedChunkIndex] || chunks[0] || [];

    // Modular reusable renderer for episode cards (Optimized for 3-column mobile grid)
    const renderEpisodeCard = (episode: any) => {
        const isActive = selectedSeasonId === currentSeasonId && episode.id === currentEpisodeId;
        const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;
        const isLongTieng = episode.title?.toLowerCase().includes('lồng tiếng') || movie.title?.toLowerCase().includes('lồng tiếng');

        if (showCards) {
            return (
                <Link key={episode.id} id={isActive ? 'active-episode-item' : undefined} href={href} className="group block">
                    <EpisodeCard episode={episode} isActive={isActive} fallbackImage={movie.backdropUrl || movie.posterUrl} />
                </Link>
            );
        }

        return (
            <Link
                key={episode.id}
                id={isActive ? "active-episode-item" : undefined}
                href={href}
                className={`
                    group flex flex-col justify-center items-center py-3.5 px-2 rounded transition-all active:scale-[0.98] duration-300 border text-center
                    ${isActive
                        ? 'bg-white border-white text-black shadow-[0_8px_20px_rgba(255,255,255,0.1)]'
                        : 'bg-zinc-950 border-white/5 text-zinc-400 hover:bg-zinc-900/60 hover:border-white/10'
                    }
                `}
            >
                <div className={`
                    text-[10px] font-black uppercase tracking-[0.1em] leading-none transition-colors duration-300
                    ${isActive ? 'text-black' : 'text-white'}
                `}>
                    Tập {episode.number}
                </div>
                <div className={`
                    flex items-center justify-center gap-[2px] mt-1.5 h-3
                `}>
                    {isActive ? (
                        <div className="flex items-end gap-[1.5px] h-[10px] opacity-90">
                            <motion.div animate={{ height: [3, 7, 3] }} transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }} className="w-[2px] bg-red-600" />
                            <motion.div animate={{ height: [5, 10, 5] }} transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }} className="w-[2px] bg-red-600" />
                            <motion.div animate={{ height: [8, 4, 8] }} transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut" }} className="w-[2px] bg-red-600" />
                            <motion.div animate={{ height: [4, 9, 4] }} transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }} className="w-[2px] bg-red-600" />
                            <motion.div animate={{ height: [6, 3, 6] }} transition={{ repeat: Infinity, duration: 1.0, ease: "easeInOut" }} className="w-[2px] bg-red-600" />
                        </div>
                    ) : (
                        <span className={`text-[8px] font-black uppercase tracking-wider leading-none transition-colors duration-300 text-zinc-500 group-hover:text-zinc-400`}>
                            {isLongTieng ? 'L.Tiếng' : 'Vietsub'}
                        </span>
                    )}
                </div>
            </Link>
        );
    };

    return (
        <div className="bg-[#0a0a0a] px-4 py-2">
            {/* Server and Episode List Grid */}
            <div className="mb-8">
                <div className="flex items-center justify-between gap-3 mb-5 border-b border-white/10 pb-3">
                    <button 
                        onClick={() => {
                            setIsCollapsed(!isCollapsed);
                            if (isCollapsed) setSearchQuery(''); // Clear search query when collapsing/expanding
                        }}
                        className="flex items-center gap-2 group text-left outline-none shrink-0"
                    >
                        <h2 className="text-white text-[11px] font-black uppercase tracking-[0.15em] text-zinc-400 group-hover:text-white transition-colors whitespace-nowrap">
                            Danh sách tập {allEpisodes.length > 0 && `(${allEpisodes.length})`}
                        </h2>
                        {isCollapsed ? (
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
                        ) : (
                            <ChevronUp className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
                        )}
                    </button>
                    {!isCollapsed && canShowCards && <EpisodePicturesToggle on={pictures} onChange={setPictures} />}
                </div>

                {!isCollapsed && (
                    <>
                        {/* Premium Minimalist Episode Search Input */}
                        <div className="relative mb-4">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm số tập... (Ví dụ: 12)"
                                className="w-full bg-zinc-950/80 border border-white/5 focus:border-white/20 text-white rounded px-3.5 py-2.5 pl-9 pr-8 text-[11px] font-bold tracking-wide outline-none placeholder:text-zinc-600 focus:placeholder:text-zinc-400 transition-all duration-300 shadow-inner"
                            />
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 hover:text-white text-zinc-500 transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>

                        {/* Horizontal Episode Range Selector (Only shows when not searching and multiple chunks exist) */}
                        {!searchQuery.trim() && chunks.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto pb-3.5 mb-4 scrollbar-none border-b border-white/5 scroll-smooth">
                                {chunks.map((chunk, index) => {
                                    const startNum = chunk[0].number;
                                    const endNum = chunk[chunk.length - 1].number;
                                    const isChunkSelected = index === selectedChunkIndex;
                                    return (
                                        <button
                                            key={index}
                                            onClick={() => setSelectedChunkIndex(index)}
                                            className={`
                                                flex-shrink-0 px-3.5 py-2 rounded text-[10px] font-black uppercase tracking-wider transition-all duration-300 border
                                                ${isChunkSelected
                                                    ? 'bg-white border-white text-black shadow-[0_4px_12px_rgba(255,255,255,0.08)]'
                                                    : 'bg-zinc-950 border-white/5 text-zinc-500 hover:text-white hover:border-white/10'
                                                }
                                            `}
                                        >
                                            {startNum} - {endNum}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Episodes Grid or Search Results */}
                        {searchQuery.trim() ? (
                            filteredEpisodes.length === 0 ? (
                                <div className="py-12 text-center border border-dashed border-white/5 rounded-lg bg-zinc-950/40 px-6">
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-2">
                                        Không tìm thấy tập phim
                                    </p>
                                    {/^\d+$/.test(searchQuery.trim()) && parseInt(searchQuery.trim(), 10) > allEpisodes.length ? (
                                        <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-wide leading-relaxed">
                                            Phim này chỉ có tối đa {allEpisodes.length} tập thôi ní!
                                        </p>
                                    ) : (
                                        <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-wide leading-relaxed">
                                            Vui lòng thử tìm số tập hoặc từ khóa khác
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className={gridClass}>
                                    {filteredEpisodes.map(renderEpisodeCard)}
                                </div>
                            )
                        ) : (
                            <div className={gridClass}>
                                {currentChunk.map(renderEpisodeCard)}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
