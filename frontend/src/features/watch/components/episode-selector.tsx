'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { Play, AudioLines, ChevronDown, Server, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatServerName } from '@/shared/lib/utils';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { EpisodeCard, EpisodePicturesToggle, hasDetails } from './episode-card';
import { useEpisodePictures } from '../lib/episode-view';

interface Episode {
    id: string;
    number: number;
    title?: string;
    name?: string;
    thumbnail?: string;
}

interface Season {
    id: string;
    number: number;
    name: string;
    episodes: Episode[];
}

interface EpisodeSelectorProps {
    movieId: string;
    externalId?: string;
    slug?: string;
    provider?: string;
    seasons: Season[];
    currentSeasonId?: string;
    currentEpisodeId?: string;
    showSubtitleToggle?: boolean;
    showAutoPlay?: boolean;
    basePath?: 'watch' | 'movies';
    mediaType?: 'movie' | 'tv';
    movieTitle?: string;
    backdropUrl?: string;
}

export function EpisodeSelector({
    movieId,
    externalId,
    slug,
    provider,
    seasons,
    currentSeasonId,
    currentEpisodeId,
    showSubtitleToggle = false,
    showAutoPlay = false,
    mediaType = 'tv',
    movieTitle,
    backdropUrl,
}: EpisodeSelectorProps) {
    const [selectedSeasonId, setSelectedSeasonId] = useState(
        currentSeasonId || seasons[0]?.id
    );
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isSubtitleEnabled, setIsSubtitleEnabled] = useState(false);
    const [isAutoPlayEnabled, setIsAutoPlayEnabled] = useState(true);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const selectedSeason = seasons.find((s) => s.id === selectedSeasonId);

    const rawEpisodes = selectedSeason?.episodes || [];

    // Deduplicate and sort episodes ascending by number to ensure a sequential list
    const episodes = useMemo(() => {
        const seen = new Set();
        const deduped = rawEpisodes.filter((ep: any) => {
            const num = Number(ep.number);
            if (seen.has(num)) return false;
            seen.add(num);
            return true;
        });
        return deduped.sort((a: any, b: any) => Number(a.number) - Number(b.number));
    }, [rawEpisodes]);

    const [pictures, setPictures] = useEpisodePictures();
    const canShowCards = hasDetails(episodes);
    const showCards = canShowCards && pictures;
    const gridClass = showCards
        ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4'
        : 'grid grid-cols-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-5 xl:grid-cols-7 2xl:grid-cols-8 gap-2';

    const CHUNK_SIZE = 50;

    // Chunk episodes into ranges of CHUNK_SIZE (50)
    const chunks = useMemo(() => {
        const result: any[][] = [];
        for (let i = 0; i < episodes.length; i += CHUNK_SIZE) {
            result.push(episodes.slice(i, i + CHUNK_SIZE));
        }
        return result;
    }, [episodes]);

    const [selectedChunkIndex, setSelectedChunkIndex] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');

    // Reset chunk index and query when season/server changes
    useEffect(() => {
        setSelectedChunkIndex(0);
        setSearchQuery('');
    }, [selectedSeasonId]);

    // Filter episodes based on user search query
    const filteredEpisodes = useMemo(() => {
        if (!searchQuery.trim()) return [];
        return episodes.filter((ep: any) => {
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
    }, [episodes, searchQuery]);
    const params = useParams();
    const urlId = params?.id as string;
    // Guard: if externalId is a raw TMDB numeric ID it would cause a 404.
    const safeExternalId = externalId && /^\d+$/.test(externalId) ? undefined : externalId;
    const watchId = urlId || getWatchUrlId({ slug, externalId, provider, id: movieId }) || slug || safeExternalId || movieId;

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        }

        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [isDropdownOpen]);

    if (!seasons.length) return null;

    // Special rendering for 'movie' type - Card Style
    if (mediaType === 'movie') {
        return (
            <div>
                <h3 className="text-2xl font-bold text-white tracking-tight mb-4">Các bản chiếu</h3>
                <div className="flex flex-wrap gap-4">
                    {seasons.map((season) => {
                        // Simplify: usually 1 episode per season/server for movies or 1 global season.
                        // If multiple episodes exist (weird for movie), we take the first one.
                        const firstEp = season.episodes[0];
                        if (!firstEp) return null;

                        const href = `/watch/${watchId}?server=${season.id}&episode=${firstEp.id}`;

                        return (
                            <NavigationLink
                                key={season.id}
                                href={href}
                                className="relative overflow-hidden rounded-xl bg-[#1e1e1e] border-2 border-transparent hover:border-white hover:-translate-y-1 group transition-all duration-300 w-full max-w-[350px]"
                            >
                                <div className="aspect-[2.2/1] relative">
                                    {/* Background Image with Overlay */}
                                    <div className="absolute inset-0 z-0">
                                        {backdropUrl && (
                                            <img
                                                src={backdropUrl}
                                                alt=""
                                                className="w-full h-full object-cover object-center opacity-70"
                                            />
                                        )}
                                        {/* Strong gradient from left to create the "card" look */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-[#1e1e1e] via-[#1e1e1e] via-[35%] to-transparent" />
                                    </div>

                                    <div className="relative z-10 p-4 h-full flex flex-col justify-center items-start">
                                        {/* Badge */}
                                        <div className="flex items-center gap-1.5 mb-2 px-2 py-0.5 bg-indigo-600/35 border border-indigo-500/40 rounded text-[10px] font-semibold text-indigo-200">
                                            <AudioLines className="w-3 h-3" />
                                            <span>
                                                {formatServerName(season.name)}
                                            </span>
                                        </div>

                                        {/* Title */}
                                        <h4 className="text-sm font-bold text-white mb-3 line-clamp-1 pr-8">
                                            {movieTitle || 'Movie'}
                                        </h4>

                                        {/* Fake Button */}
                                        <span className="px-3 py-1.5 bg-white text-black text-[10px] font-bold rounded hover:bg-gray-200 transition-colors">
                                            Xem bản này
                                        </span>
                                    </div>
                                </div>
                            </NavigationLink>
                        );
                    })}
                </div>
            </div>
        );
    }

    // Default renderings for TV/Series
    return (
        <div>
            {/* Header with Season Selector and Subtitle Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5">
                {/* Left: Season Dropdown + Subtitle Toggle */}
                <div className="flex items-center gap-4">
                    {/* Season Selector */}
                    <div ref={dropdownRef} className="relative">
                        <button
                            onClick={() => seasons.length > 1 && setIsDropdownOpen(!isDropdownOpen)}
                            className={`flex items-center gap-2.5 px-4 py-2 bg-zinc-900/50 border border-white/10 rounded text-white text-xs font-bold uppercase tracking-widest transition-all relative group ${seasons.length > 1 ? 'hover:bg-zinc-800 hover:border-white/40' : 'cursor-default'}`}
                        >
                            <Server className="w-3.5 h-3.5 text-white/70" />
                            <span className="opacity-40">Máy chủ</span>
                            <span className="border-l border-white/10 pl-2 ml-1">{formatServerName(selectedSeason?.name || 'Server 1')}</span>
                            {seasons.length > 1 && (
                                <ChevronDown className={`w-3.5 h-3.5 ml-1 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''} opacity-40 group-hover:opacity-100`} />
                            )}
                        </button>

                        {/* Dropdown Menu */}
                        <AnimatePresence>
                            {isDropdownOpen && seasons.length > 1 && (
                                <motion.div
                                    initial={{ opacity: 0, y: 0 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 0 }}
                                    className="absolute top-full left-0 mt-1 w-full min-w-[200px] bg-black border border-white/10 rounded shadow-2xl z-50 overflow-hidden"
                                >
                                    <div className="py-0">
                                        {seasons.map((season) => (
                                            <button
                                                key={season.id}
                                                onClick={() => {
                                                    setSelectedSeasonId(season.id);
                                                    setIsDropdownOpen(false);
                                                }}
                                                className={`
                                                    w-full text-left px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all
                                                    ${selectedSeasonId === season.id
                                                        ? 'bg-white text-black'
                                                        : 'text-zinc-500 hover:bg-zinc-900 hover:text-white'
                                                    }
                                                `}
                                            >
                                                {formatServerName(season.name)}
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                </div>

                {canShowCards && <EpisodePicturesToggle on={pictures} onChange={setPictures} />}

                {/* Right: Auto Play Toggle (if needed) */}
                {showAutoPlay && (
                    <label className="flex items-center gap-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest cursor-pointer group">
                        <span className="group-hover:text-white transition-colors">Rút gọn</span>
                        <div className="relative">
                            <input
                                type="checkbox"
                                checked={isAutoPlayEnabled}
                                onChange={(e) => setIsAutoPlayEnabled(e.target.checked)}
                                className="sr-only peer"
                            />
                            <div className="w-8 h-4 bg-zinc-900 border border-white/10 rounded-full peer peer-checked:bg-white transition-all"></div>
                            <div className="absolute left-1 top-1 w-2 h-2 bg-white/20 rounded-full transition-all peer-checked:translate-x-4 peer-checked:bg-black"></div>
                        </div>
                    </label>
                )}
            </div>

            {/* Premium Episode Search Box */}
            {episodes.length > 5 && (
                <div className="relative mb-5 max-w-xs">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm tập nhanh... (Ví dụ: 10, 100)"
                        className="w-full pl-9 pr-9 py-2 bg-zinc-900/40 hover:bg-zinc-900/60 focus:bg-zinc-900/80 border border-white/5 focus:border-white/20 rounded text-xs text-white placeholder-zinc-500 outline-none transition-all"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                </div>
            )}

            {searchQuery.trim() ? (
                /* Search Query Active Layout */
                filteredEpisodes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 px-4 rounded bg-zinc-900/10 border border-white/5 border-dashed text-center">
                        <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Không tìm thấy tập</p>
                        {/^\d+$/.test(searchQuery.trim()) && parseInt(searchQuery.trim(), 10) > episodes.length ? (
                            <p className="text-[10px] text-zinc-500 font-medium leading-relaxed max-w-[280px] mx-auto">
                                Phim này chỉ có tối đa {episodes.length} tập thôi ní! Vui lòng nhập số nhỏ hơn hoặc bằng {episodes.length}.
                            </p>
                        ) : (
                            <p className="text-[10px] text-zinc-500 font-medium leading-relaxed">
                                Không tìm thấy tập khớp với từ khóa "{searchQuery}"
                            </p>
                        )}
                    </div>
                ) : (
                    <div className={gridClass}>
                        {filteredEpisodes.map((episode) => {
                            const isActive = selectedSeasonId === currentSeasonId && episode.id === currentEpisodeId;
                            const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;

                            return (
                                <NavigationLink
                                    key={episode.id}
                                    href={href}
                                    className={showCards ? 'group block' : `
                                        flex items-center justify-center gap-2 px-4 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all
                                        ${isActive
                                            ? 'bg-white text-black shadow-xl shadow-white/5'
                                            : 'bg-zinc-900/40 text-zinc-500 hover:bg-zinc-800 hover:text-white border border-white/5'
                                        }
                                    `}
                                >
                                    {showCards ? (
                                        <EpisodeCard episode={episode} isActive={isActive} fallbackImage={backdropUrl} />
                                    ) : (
                                        <>
                                            {!isActive && <Play className="w-2.5 h-2.5 fill-current opacity-50" />}
                                            <span>Tập {episode.number}</span>
                                        </>
                                    )}
                                </NavigationLink>
                            );
                        })}
                    </div>
                )
            ) : (
                /* Default Range Chunked Layout */
                <>
                    {/* Horizontal Episode Range Selector (Only shows when multiple chunks exist) */}
                    {chunks.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 border-b border-white/5 scrollbar-none scroll-smooth">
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
                                                : 'bg-zinc-950/40 border-white/5 text-zinc-500 hover:text-white hover:border-white/10'
                                            }
                                        `}
                                    >
                                        {startNum} - {endNum}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* Episode Grid */}
                    <div className={gridClass}>
                        {(chunks[selectedChunkIndex] || episodes).map((episode) => {
                            const isActive = selectedSeasonId === currentSeasonId && episode.id === currentEpisodeId;
                            const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;

                            return (
                                <NavigationLink
                                    key={episode.id}
                                    href={href}
                                    className={showCards ? 'group block' : `
                                        flex items-center justify-center gap-2 px-4 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all
                                        ${isActive
                                            ? 'bg-white text-black shadow-xl shadow-white/5'
                                            : 'bg-zinc-900/40 text-zinc-500 hover:bg-zinc-800 hover:text-white border border-white/5'
                                        }
                                    `}
                                >
                                    {showCards ? (
                                        <EpisodeCard episode={episode} isActive={isActive} fallbackImage={backdropUrl} />
                                    ) : (
                                        <>
                                            {!isActive && <Play className="w-2.5 h-2.5 fill-current opacity-50" />}
                                            <span>Tập {episode.number}</span>
                                        </>
                                    )}
                                </NavigationLink>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
