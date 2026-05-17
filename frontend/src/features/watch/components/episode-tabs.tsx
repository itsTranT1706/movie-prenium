'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { Play, ChevronLeft, ChevronRight, ChevronDown, Server, Loader2 } from 'lucide-react';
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

interface EpisodeTabsProps {
    movieId: string;
    externalId?: string;
    slug?: string;
    provider?: string;
    seasons: Season[];
    currentSeasonId?: string;
    currentEpisodeId?: string;
}

export function EpisodeTabs({
    movieId,
    externalId,
    slug,
    provider,
    seasons,
    currentSeasonId,
    currentEpisodeId,
}: EpisodeTabsProps) {
    const [selectedSeasonId, setSelectedSeasonId] = useState(
        currentSeasonId || seasons[0]?.id
    );
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [loadingEpisodeId, setLoadingEpisodeId] = useState<string | null>(null);
 
    const selectedSeason = seasons.find((s) => s.id === selectedSeasonId);
    // Build watch URL id — getWatchUrlId produces the canonical "slug.tmdb.{hash}" form
    // for TMDB movies. Fallback to slug-only if available; never use bare numeric IDs.
    // Guard: if externalId is a raw TMDB numeric ID it would be blocked by isNumericId() guard
    // in /watch/[id]/page.tsx — skip it and fall through to internal movieId (UUID).
    const safeExternalId = externalId && /^\d+$/.test(externalId) ? undefined : externalId;
    const watchId = getWatchUrlId({ slug, externalId, provider, id: movieId }) || slug || safeExternalId || movieId;

    // Check scroll position
    const checkScroll = () => {
        const container = scrollContainerRef.current;
        if (container) {
            setCanScrollLeft(container.scrollLeft > 0);
            setCanScrollRight(
                container.scrollLeft < container.scrollWidth - container.clientWidth - 10
            );
        }
    };

    useEffect(() => {
        checkScroll();
        const container = scrollContainerRef.current;
        if (container) {
            container.addEventListener('scroll', checkScroll);
            window.addEventListener('resize', checkScroll);
            return () => {
                container.removeEventListener('scroll', checkScroll);
                window.removeEventListener('resize', checkScroll);
            };
        }
    }, [selectedSeasonId]);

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

    // Auto-scroll to active episode
    useEffect(() => {
        const container = scrollContainerRef.current;
        if (container && currentEpisodeId) {
            // Small timeout to ensure DOM is rendered
            const timer = setTimeout(() => {
                const activeElement = container.querySelector('.active-episode') as HTMLElement;
                if (activeElement) {
                    const scrollLeft = 
                        activeElement.offsetLeft - 
                        container.offsetWidth / 2 + 
                        activeElement.offsetWidth / 2;
                    
                    container.scrollTo({
                        left: scrollLeft,
                        behavior: 'smooth'
                    });
                }
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [currentEpisodeId, selectedSeasonId]);

    const scroll = (direction: 'left' | 'right') => {
        const container = scrollContainerRef.current;
        if (container) {
            const scrollAmount = 300;
            container.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth',
            });
        }
    };

    if (!seasons.length) return null;

    return (
        <div className="relative mt-0.5 z-10">

            <div
                className="w-full mx-auto relative z-10"
                style={{ maxWidth: '75%' }}
            >
                {/* Signature Rounded container */}
                <div className="relative bg-black/40 backdrop-blur-md border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
                    {/* Subtle top glow */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.05] to-transparent rounded-3xl pointer-events-none" />
 
                    <div className="relative px-6 py-5">
                        {/* Header with Season Selector */}
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5">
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
 
                                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">
                                    {selectedSeason?.episodes.length || 0} tập
                                </span>
                            </div>
 
                            {/* Scroll buttons - Square style */}
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => scroll('left')}
                                    disabled={!canScrollLeft}
                                    className={`w-8 h-8 flex items-center justify-center rounded border border-white/5 transition-all ${canScrollLeft
                                        ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                                        : 'bg-black text-zinc-800 cursor-not-allowed opacity-50'
                                        }`}
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => scroll('right')}
                                    disabled={!canScrollRight}
                                    className={`w-8 h-8 flex items-center justify-center rounded border border-white/5 transition-all ${canScrollRight
                                        ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                                        : 'bg-black text-zinc-800 cursor-not-allowed opacity-50'
                                        }`}
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
 
                        {/* Episode Tabs - Horizontal Scroll */}
                        <div className="relative">
                            {/* Left fade - Subtle */}
                            {canScrollLeft && (
                                <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none" />
                            )}
 
                            {/* Right fade - Subtle */}
                            {canScrollRight && (
                                <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none" />
                            )}
 
                            <div
                                ref={scrollContainerRef}
                                className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth"
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {selectedSeason?.episodes.map((episode) => {
                                    const isActive = episode.id === currentEpisodeId;
                                    const isLoading = loadingEpisodeId === episode.id;
                                    const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;

                                    return (
                                        <NavigationLink
                                            key={episode.id}
                                            href={href}
                                            showLoading={false}
                                            onClick={() => setLoadingEpisodeId(episode.id)}
                                            className={`
                                                flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all
                                                ${isActive
                                                    ? 'bg-white text-black shadow-lg shadow-white/5 active-episode'
                                                    : 'bg-zinc-900/40 text-zinc-500 hover:bg-zinc-800 hover:text-white border border-white/5'
                                                }
                                                ${isLoading ? 'opacity-50 pointer-events-none' : ''}
                                            `}
                                        >
                                            {isLoading ? (
                                                <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                            ) : (
                                                !isActive && <Play className="w-2.5 h-2.5 fill-current opacity-50" />
                                            )}
                                            <span>Tập {episode.number}</span>
                                        </NavigationLink>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
