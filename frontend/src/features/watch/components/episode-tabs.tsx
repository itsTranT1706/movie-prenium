'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { Play, ChevronLeft, ChevronRight, ChevronDown, Server, Loader2, Search, X, Locate } from 'lucide-react';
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

interface EpisodeTabsProps {
    movieId: string;
    externalId?: string;
    slug?: string;
    provider?: string;
    seasons: Season[];
    currentSeasonId?: string;
    currentEpisodeId?: string;
    backdropUrl?: string;
    onEpisodeSelect?: (episodeId: string) => void;
    onSeasonSelect?: (seasonId: string) => void;
}

export function EpisodeTabs({
    movieId,
    externalId,
    slug,
    provider,
    seasons,
    currentSeasonId,
    currentEpisodeId,
    backdropUrl,
    onEpisodeSelect,
    onSeasonSelect,
}: EpisodeTabsProps) {
    const [selectedSeasonId, setSelectedSeasonId] = useState(
        currentSeasonId || seasons[0]?.id
    );

    // Sync selectedSeasonId when prop changes
    useEffect(() => {
        if (currentSeasonId) {
            setSelectedSeasonId(currentSeasonId);
        }
    }, [currentSeasonId]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [loadingEpisodeId, setLoadingEpisodeId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
 
    const selectedSeason = seasons.find((s) => s.id === selectedSeasonId);

    // Deduplicate and sort desktop episodes list by number to ensure sequential order
    const episodes = useMemo(() => {
        const raw = selectedSeason?.episodes || [];
        const seen = new Set();
        const deduped = raw.filter((ep: any) => {
            const num = Number(ep.number);
            if (seen.has(num)) return false;
            seen.add(num);
            return true;
        });
        return deduped.sort((a: any, b: any) => Number(a.number) - Number(b.number));
    }, [selectedSeason]);

    const [pictures, setPictures] = useEpisodePictures();
    const canShowCards = hasDetails(episodes);
    const showCards = canShowCards && pictures;

    // Filter episodes based on user's desktop search query input
    const filteredEpisodes = useMemo(() => {
        if (!searchQuery.trim()) return episodes;
        return episodes.filter((ep) => {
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

    // Build watch URL id — getWatchUrlId produces the canonical "slug.tmdb.{hash}" form
    // for TMDB movies. Fallback to slug-only if available; never use bare numeric IDs.
    // Guard: if externalId is a raw TMDB numeric ID it would be blocked by isNumericId() guard
    // in /watch/[id]/page.tsx — skip it and fall through to internal movieId (UUID).
    const params = useParams();
    const urlId = params?.id as string;
    const safeExternalId = externalId && /^\d+$/.test(externalId) ? undefined : externalId;
    const watchId = urlId || getWatchUrlId({ slug, externalId, provider, id: movieId }) || slug || safeExternalId || movieId;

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

    // Recheck scroll whenever filtered results change (e.g. search query filtering out items)
    useEffect(() => {
        checkScroll();
    }, [filteredEpisodes, searchQuery, showCards]);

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

    // Smooth scroll helper to focus back on the currently active episode
    const scrollToActiveEpisode = (behavior: 'smooth' | 'auto' = 'smooth') => {
        const container = scrollContainerRef.current;
        if (container && currentEpisodeId) {
            const activeElement = container.querySelector('.active-episode') as HTMLElement;
            if (activeElement) {
                const scrollLeft = 
                    activeElement.offsetLeft - 
                    container.offsetWidth / 2 + 
                    activeElement.offsetWidth / 2;
                
                container.scrollTo({
                    left: scrollLeft,
                    behavior
                });
            }
        }
    };

    // Auto-scroll to active episode on initial load or server switch
    useEffect(() => {
        const timer = setTimeout(() => {
            scrollToActiveEpisode('smooth');
        }, 120);
        return () => clearTimeout(timer);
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

    if (!seasons.length) return null;    return (
        <div className="relative mt-0.5 z-10">

            <div className="w-full mx-auto relative z-10">
                {/* Signature Rounded container */}
                <div className="relative bg-black/40 backdrop-blur-md rounded-md shadow-2xl overflow-visible">
                    {/* Subtle top glow */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.05] to-transparent rounded-md pointer-events-none" />
 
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
                                                                if (onSeasonSelect) {
                                                                    onSeasonSelect(season.id);
                                                                }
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
 
                                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest shrink-0">
                                    {episodes.length || 0} tập
                                </span>

                                {/* Premium Sleek Episode Search Input */}
                                {episodes.length > 5 && (
                                    <div className="relative w-40 shrink-0 hidden md:block">
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setLoadingEpisodeId(null);
                                            }}
                                            placeholder="Tìm số tập..."
                                            className="w-full pl-8 pr-7 py-1.5 bg-zinc-900/50 hover:bg-zinc-800/80 focus:bg-zinc-950 border border-white/10 focus:border-white/20 rounded text-[10px] text-white placeholder-zinc-500 outline-none transition-all font-bold tracking-wide"
                                        />
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500" />
                                        {searchQuery && (
                                            <button
                                                onClick={() => setSearchQuery('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"
                                            >
                                                <X className="w-2.5 h-2.5" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
 
                            {/* Scroll / Target locate buttons - Square style */}
                            <div className="flex items-center gap-1.5">
                                {canShowCards && <div className="mr-3"><EpisodePicturesToggle on={pictures} onChange={setPictures} /></div>}
                                {/* Scroll back to active episode */}
                                {currentEpisodeId && !searchQuery.trim() && (
                                    <button
                                        onClick={() => scrollToActiveEpisode('smooth')}
                                        title="Trở về tập đang xem"
                                        className="h-8 px-3 flex items-center justify-center gap-1.5 rounded border border-white/5 bg-zinc-900 text-white hover:bg-zinc-800 hover:border-white/10 transition-all text-[9px] font-black uppercase tracking-widest whitespace-nowrap active:scale-95 duration-200"
                                    >
                                        <Locate className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                                        <span>Tập đang xem</span>
                                    </button>
                                )}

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
 
                            {filteredEpisodes.length === 0 ? (
                                <div className="flex items-center justify-center py-4 text-zinc-500 text-[10px] font-bold uppercase tracking-widest border border-dashed border-white/5 rounded-xl bg-zinc-900/10">
                                    Không tìm thấy tập khớp với "{searchQuery}"
                                </div>
                            ) : (
                                <div
                                    ref={scrollContainerRef}
                                    className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth"
                                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                                >
                                    {filteredEpisodes.map((episode) => {
                                        const isActive = selectedSeasonId === currentSeasonId && episode.id === currentEpisodeId;
                                        const isLoading = loadingEpisodeId === episode.id;
                                        const href = `/watch/${watchId}?server=${selectedSeasonId}&episode=${episode.id}`;

                                        return (
                                            <NavigationLink
                                                key={episode.id}
                                                href={href}
                                                showLoading={false}
                                                onClick={(e) => {
                                                    if (onEpisodeSelect) {
                                                        e.preventDefault();
                                                        onEpisodeSelect(episode.id);
                                                    } else {
                                                        setLoadingEpisodeId(episode.id);
                                                    }
                                                }}
                                                className={showCards ? `group block w-44 flex-shrink-0 p-0.5 ${isActive ? 'active-episode' : ''} ${isLoading ? 'opacity-50 pointer-events-none' : ''}` : `
                                                    flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all
                                                    ${isActive
                                                        ? 'bg-white text-black shadow-lg shadow-white/5 active-episode'
                                                        : 'bg-zinc-900/40 text-zinc-500 hover:bg-zinc-800 hover:text-white border border-white/5'
                                                    }
                                                    ${isLoading ? 'opacity-50 pointer-events-none' : ''}
                                                `}
                                            >
                                                {showCards ? (
                                                    <EpisodeCard episode={episode} isActive={isActive} fallbackImage={backdropUrl} />
                                                ) : (
                                                    <>
                                                        {isLoading ? (
                                                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                                        ) : (
                                                            !isActive && <Play className="w-2.5 h-2.5 fill-current opacity-50" />
                                                        )}
                                                        <span>Tập {episode.number}</span>
                                                    </>
                                                )}
                                            </NavigationLink>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
