'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { Play, AudioLines, ChevronDown, Server } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatServerName } from '@/shared/lib/utils';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface Episode {
    id: string;
    number: number;
    title?: string;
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
    // Guard: if externalId is a raw TMDB numeric ID it would cause a 404.
    const safeExternalId = externalId && /^\d+$/.test(externalId) ? undefined : externalId;
    const watchId = getWatchUrlId({ slug, externalId, provider, id: movieId }) || slug || safeExternalId || movieId;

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
                                className="relative overflow-hidden rounded-xl bg-[#1e1e1e] border border-white/10 group hover:border-white/30 transition-all w-full max-w-[350px]"
                            >
                                <div className="aspect-[2.2/1] relative">
                                    {/* Background Image with Overlay */}
                                    <div className="absolute inset-0 z-0">
                                        {backdropUrl && (
                                            <img
                                                src={backdropUrl}
                                                alt=""
                                                className="w-full h-full object-cover opacity-50"
                                            />
                                        )}
                                        {/* Strong gradient from left to create the "card" look */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-[#202020] via-[#202020]/95 to-transparent" />
                                    </div>

                                    <div className="relative z-10 p-4 h-full flex flex-col justify-center items-start">
                                        {/* Badge */}
                                        <div className="flex items-center gap-1.5 mb-2 px-2 py-0.5 bg-indigo-500/20 border border-indigo-500/30 rounded text-[10px] font-semibold text-indigo-200">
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

            {/* Episode Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {selectedSeason?.episodes.map((episode) => {
                    const isActive = episode.id === currentEpisodeId;
                    const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;

                    return (
                        <NavigationLink
                            key={episode.id}
                            href={href}
                            className={`
                                flex items-center justify-center gap-2 px-4 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all
                                ${isActive
                                    ? 'bg-white text-black shadow-xl shadow-white/5'
                                    : 'bg-zinc-900/40 text-zinc-500 hover:bg-zinc-800 hover:text-white border border-white/5'
                                }
                            `}
                        >
                            {!isActive && <Play className="w-2.5 h-2.5 fill-current opacity-50" />}
                            <span>Tập {episode.number}</span>
                        </NavigationLink>
                    );
                })}
            </div>
        </div>
    );
}
