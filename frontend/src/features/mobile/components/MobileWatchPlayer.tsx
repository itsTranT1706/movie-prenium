'use client';

import { useEffect, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { ChevronLeft, MoreVertical, Maximize2, Minimize2, X, List, Search, SkipBack, SkipForward } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui/navigation-link';
import { useRouter, useParams } from 'next/navigation';

import { HlsVideoPlayer } from '@/features/watch/components/hls-video-player';
import { formatServerName } from '@/shared/lib/utils';

interface MobileWatchPlayerProps {
    videoUrl: string;
    m3u8Url?: string;
    embedUrl?: string;
    title: string;
    posterUrl?: string;
    movieId: string;
    seasons?: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
}

export function MobileWatchPlayer({ 
    videoUrl, 
    m3u8Url,
    embedUrl,
    title, 
    posterUrl, 
    movieId,
    seasons = [],
    currentServerId = 'server1',
    currentEpisodeId = 'e1'
}: MobileWatchPlayerProps) {
    const router = useRouter();
    const [selectedSeasonId, setSelectedSeasonId] = useState(currentServerId);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const { scrollY } = useScroll();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFakeFullscreen, setIsFakeFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [useEmbed, setUseEmbed] = useState(false);
    const activeFullscreen = isFullscreen || isFakeFullscreen;

    // Reset embed fallback state when m3u8Url changes
    useEffect(() => {
        setUseEmbed(false);
    }, [m3u8Url]);

    // Sync selectedSeasonId with currentServerId
    useEffect(() => {
        if (currentServerId) {
            setSelectedSeasonId(currentServerId);
        }
    }, [currentServerId]);

    const params = useParams();
    const urlId = params?.id as string;
    const watchId = urlId || movieId;

    // Handle episode selection (shallow navigation)
    const handleEpisodeClick = (seasonId: string, epId: string) => {
        router.push(`/watch/${watchId}?server=${seasonId}&episode=${epId}`, { scroll: false });
    };

    const activeSeason = seasons?.find((s) => s.id === currentServerId) || seasons?.[0];
    const activeEpisodes = activeSeason?.episodes || [];
    const currentEpisodeIndex = activeEpisodes.findIndex((ep: any) => ep.id === currentEpisodeId);

    // Auto-scroll current episode to center when fullscreen drawer is opened
    useEffect(() => {
        if (isDrawerOpen && activeFullscreen) {
            const timer = setTimeout(() => {
                const activeEl = document.getElementById("fullscreen-active-episode-item");
                if (activeEl) {
                    activeEl.scrollIntoView({ behavior: 'auto', block: 'center' });
                }
            }, 250);
            return () => clearTimeout(timer);
        }
    }, [isDrawerOpen, activeFullscreen, currentEpisodeId, selectedSeasonId]);

    // Reset search query when drawer is closed
    useEffect(() => {
        if (!isDrawerOpen) {
            setSearchQuery('');
        }
    }, [isDrawerOpen]);

    // Header overlay opacity (show when scrolled down)
    const headerOpacity = useTransform(scrollY, [100, 200], [0, 1]);

    // Handle screen orientation auto-lock to landscape on fullscreen
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNativeFullscreen = !!(
                document.fullscreenElement ||
                (document as any).webkitFullscreenElement ||
                (document as any).mozFullScreenElement ||
                (document as any).msFullscreenElement
            );
            setIsFullscreen(isNativeFullscreen);

            if (isNativeFullscreen) {
                // Request orientation lock to landscape if API is supported by device
                const screenObj = window.screen as any;
                if (screenObj && screenObj.orientation && typeof screenObj.orientation.lock === 'function') {
                    screenObj.orientation.lock('landscape').catch((err: any) => {
                        console.debug('[MobileWatchPlayer] Orientation lock failed (expected on some devices):', err.message);
                    });
                }
            } else {
                // Unlock orientation upon exit
                const screenObj = window.screen as any;
                if (screenObj && screenObj.orientation && typeof screenObj.orientation.unlock === 'function') {
                    try {
                        screenObj.orientation.unlock();
                    } catch (err) {
                        console.warn('[MobileWatchPlayer] Orientation unlock failed:', err);
                    }
                }
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    // Prevent body scrolling during fake fullscreen
    useEffect(() => {
        if (isFakeFullscreen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isFakeFullscreen]);

    // Handle fullscreen classes on document element for hiding navigation bars/buttons
    useEffect(() => {
        if (activeFullscreen) {
            document.documentElement.setAttribute('data-player-fullscreen', 'true');
            document.body.classList.add('player-fullscreen');
        } else {
            document.documentElement.removeAttribute('data-player-fullscreen');
            document.body.classList.remove('player-fullscreen');
        }
        return () => {
            document.documentElement.removeAttribute('data-player-fullscreen');
            document.body.classList.remove('player-fullscreen');
        };
    }, [activeFullscreen]);

    // Auto-hide controls after 3 seconds of inactivity
    useEffect(() => {
        if (!showControls) return;

        const timer = setTimeout(() => {
            setShowControls(false);
        }, 3000);

        return () => clearTimeout(timer);
    }, [showControls]);

    // Detect taps inside the cross-origin iframe via window blur event
    useEffect(() => {
        const handleBlur = () => {
            // Wait slightly for document.activeElement to update
            setTimeout(() => {
                if (document.activeElement && document.activeElement.tagName === 'IFRAME') {
                    setShowControls((prev) => !prev);
                    // Instantly refocus parent window to allow consecutive click detections
                    window.focus();
                }
            }, 150);
        };

        window.addEventListener('blur', handleBlur);
        return () => {
            window.removeEventListener('blur', handleBlur);
        };
    }, []);

    const toggleFullscreen = async (e?: any) => {
        if (e && typeof e.stopPropagation === 'function') {
            e.stopPropagation();
        }
        const wrapper = document.getElementById('mobile-video-wrapper');
        if (!wrapper) return;

        if (activeFullscreen) {
            // Exit fullscreen
            if (isFullscreen) {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if ((document as any).webkitExitFullscreen) {
                    await (document as any).webkitExitFullscreen();
                } else if ((document as any).mozCancelFullScreen) {
                    await (document as any).mozCancelFullScreen();
                } else if ((document as any).msExitFullscreen) {
                    await (document as any).msExitFullscreen();
                }
            } else {
                setIsFakeFullscreen(false);
            }
        } else {
            // Enter fullscreen
            if (wrapper.requestFullscreen) {
                try {
                    await wrapper.requestFullscreen();
                } catch (err) {
                    console.error('[MobileWatchPlayer] Native requestFullscreen failed, falling back to fake:', err);
                    setIsFakeFullscreen(true);
                }
            } else if ((wrapper as any).webkitRequestFullscreen) {
                try {
                    await (wrapper as any).webkitRequestFullscreen();
                } catch (err) {
                    console.error('[MobileWatchPlayer] Webkit requestFullscreen failed, falling back to fake:', err);
                    setIsFakeFullscreen(true);
                }
            } else {
                // Fallback to fake fullscreen for iOS Safari
                setIsFakeFullscreen(true);
            }
        }
    };

    return (
        <div className="relative w-full z-50">
            {/* Sticky Header Overlay */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="fixed top-0 left-0 right-0 h-14 bg-black/95 z-[60] flex items-center justify-between px-4 border-b border-white/5"
            >
                <NavigationLink href={`/movies/${movieId}`} className="p-2 -ml-2 text-white flex items-center">
                    <ChevronLeft className="w-6 h-6" />
                </NavigationLink>
                <div className="flex-1 text-center truncate px-2">
                    <span className="text-white text-sm font-medium truncate">{title}</span>
                </div>
                <button className="p-2 -mr-2 text-white">
                    <MoreVertical className="w-5 h-5" />
                </button>
            </motion.div>

            {/* Video Container */}
            <div 
                id="mobile-video-wrapper" 
                className={`sticky top-0 w-full bg-black z-40 transition-all ${
                    isFakeFullscreen ? 'fake-fullscreen' : ''
                } ${!showControls && activeFullscreen ? 'cursor-none' : ''}`}
                onMouseMove={() => setShowControls(true)}
                onTouchStart={() => setShowControls(true)}
            >
                <div className="video-content-holder relative w-full aspect-[16/10] overflow-hidden shadow-2xl origin-top">
                    {!useEmbed && m3u8Url ? (
                        <HlsVideoPlayer
                            key={`${currentEpisodeId}_${m3u8Url}`}
                            m3u8Url={m3u8Url}
                            fallbackEmbedUrl={embedUrl}
                            title={title}
                            posterUrl={posterUrl}
                            movieId={movieId}
                            episodeId={currentEpisodeId}
                            hasPrevEpisode={currentEpisodeIndex > 0}
                            hasNextEpisode={currentEpisodeIndex !== -1 && currentEpisodeIndex < activeEpisodes.length - 1}
                            onPrevEpisode={() => {
                                const prevEp = activeEpisodes[currentEpisodeIndex - 1];
                                handleEpisodeClick(currentServerId, prevEp.id);
                            }}
                            onNextEpisode={() => {
                                const nextEp = activeEpisodes[currentEpisodeIndex + 1];
                                handleEpisodeClick(currentServerId, nextEp.id);
                            }}
                            onSwitchToEmbed={() => setUseEmbed(true)}
                            isMobile={true}
                            episodes={activeEpisodes}
                            moviePosterUrl={posterUrl}
                            onFullscreenChange={(fs) => setIsFullscreen(fs)}
                            onEpisodeSelect={(epId) => handleEpisodeClick(currentServerId, epId)}
                            serverName={currentServerId}
                            serverDisplayName={formatServerName(seasons.find(s => s.id === currentServerId)?.name)}
                            servers={seasons.map((s: any) => ({ id: s.id, name: s.name }))}
                            onServerSelect={(sId) => {
                                const currentEpisode = seasons.find((s: any) => s.id === currentServerId)?.episodes?.find((ep: any) => ep.id === currentEpisodeId);
                                const currentEpNum = currentEpisode?.number;
                                const newSeason = seasons.find((s: any) => s.id === sId);
                                const matchingEp = newSeason?.episodes?.find((ep: any) => ep.number === currentEpNum);
                                handleEpisodeClick(sId, matchingEp?.id || newSeason?.episodes?.[0]?.id || '');
                            }}
                        />
                    ) : videoUrl ? (
                        <iframe
                            src={videoUrl}
                            className="w-full h-full object-cover"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            title={title}
                        />
                    ) : (
                        <div 
                            onClick={() => setShowControls((prev) => !prev)}
                            className="w-full h-full bg-black cursor-pointer" 
                        />
                    )}

                    {/* Interaction Overlay - pointer-events-none to let clicks pass through to iframe */}
                    <div 
                        className="absolute inset-0 z-30 pointer-events-none"
                    />

                    {/* Gradient Overlay for controls visibility */}
                    {(useEmbed || !m3u8Url) && (
                        <div className={`absolute top-0 w-full h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                            showControls ? 'opacity-100' : 'opacity-0'
                        }`} />
                    )}
                    
                    {(useEmbed || !m3u8Url) && (
                        <div className={`absolute bottom-0 w-full h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none transition-opacity duration-300 z-40 ${
                            showControls ? 'opacity-100' : 'opacity-0'
                        }`} />
                    )}

                    {/* Previous Episode Button - Only for Embed fallback */}
                    {(useEmbed || !m3u8Url) && activeEpisodes.length > 0 && currentEpisodeIndex > 0 && (
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute left-20 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300 ${
                                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const prevEp = activeEpisodes[currentEpisodeIndex - 1];
                                    handleEpisodeClick(currentServerId, prevEp.id);
                                }}
                                type="button"
                                className="p-3 text-white/90 hover:text-white bg-black/40 hover:bg-black/60 active:scale-90 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer border border-white/10 shadow-lg"
                                title="Tập trước"
                            >
                                <SkipBack className="w-4 h-4 fill-current text-white" />
                            </button>
                        </div>
                    )}

                    {/* Next Episode Button - Only for Embed fallback */}
                    {(useEmbed || !m3u8Url) && activeEpisodes.length > 0 && currentEpisodeIndex !== -1 && currentEpisodeIndex < activeEpisodes.length - 1 && (
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute right-20 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300 ${
                                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const nextEp = activeEpisodes[currentEpisodeIndex + 1];
                                    handleEpisodeClick(currentServerId, nextEp.id);
                                }}
                                type="button"
                                className="p-3 text-white/90 hover:text-white bg-black/40 hover:bg-black/60 active:scale-90 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer border border-white/10 shadow-lg"
                                title="Tập sau"
                            >
                                <SkipForward className="w-4 h-4 fill-current text-white" />
                            </button>
                        </div>
                    )}

                    {/* Back Button / ChevronLeft (Needed in both cases, positioned absolute) */}
                    {(useEmbed || !m3u8Url) && (
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute top-2 left-2 z-50 transition-opacity duration-300 ${
                                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <NavigationLink
                                href={`/movies/${movieId}`}
                                className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/20 rounded-full backdrop-blur-sm flex items-center justify-center"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </NavigationLink>
                        </div>
                    )}

                    {/* Top Right Controls (Select Episode - ONLY show in full screen to keep minimized player clean) */}
                    {activeFullscreen && seasons && seasons.length > 0 && (
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute top-2 right-2 z-50 transition-opacity duration-300 ${
                                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDrawerOpen(true);
                                }}
                                type="button"
                                className="px-3 py-1.5 text-[9px] text-white/90 hover:text-white font-black uppercase tracking-widest bg-black/40 hover:bg-black/60 active:scale-[0.97] rounded-full backdrop-blur-sm flex items-center gap-1 transition-all cursor-pointer border border-white/10 shadow-md"
                            >
                                <List className="w-3 h-3 text-white" />
                                <span>Danh sách tập</span>
                            </button>
                        </div>
                    )}

                    {/* Fullscreen Toggle Button - Only for Embed fallback */}
                    {(useEmbed || !m3u8Url) && (
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute bottom-2 right-2 z-50 transition-opacity duration-300 ${
                                showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <button
                                onClick={toggleFullscreen}
                                type="button"
                                className="p-2 text-white/90 hover:text-white drop-shadow-md bg-black/40 hover:bg-black/60 active:scale-95 rounded-full backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                                aria-label="Toggle Fullscreen"
                            >
                                {activeFullscreen ? (
                                    <Minimize2 className="w-5 h-5" />
                                ) : (
                                    <Maximize2 className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                    )}

                    {/* Fullscreen Episode Selection Drawer */}
                    <AnimatePresence>
                        {activeFullscreen && isDrawerOpen && (
                            <>
                                {/* Semi-transparent backdrop to close drawer */}
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsDrawerOpen(false);
                                    }}
                                    className="absolute inset-0 bg-black/60 z-[90] cursor-pointer"
                                />

                                {/* Right slide panel */}
                                <motion.div
                                    initial={{ x: '100%' }}
                                    animate={{ x: 0 }}
                                    exit={{ x: '100%' }}
                                    transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                                    className="absolute right-0 top-0 bottom-0 w-72 bg-zinc-950/95 border-l border-white/10 z-[100] flex flex-col h-full text-white shadow-2xl backdrop-blur-md"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {/* Drawer Header */}
                                    <div className="flex items-center justify-between p-3.5 border-b border-white/10 shrink-0">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Chọn Tập Phim</span>
                                        <button
                                            onClick={() => setIsDrawerOpen(false)}
                                            className="p-1 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Server/Season Selectors */}
                                    {seasons && seasons.length > 1 && (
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

                                    {/* Search Input */}
                                    <div className="p-3 border-b border-white/5 shrink-0">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                placeholder="Tìm số tập... (Ví dụ: 12)"
                                                className="w-full bg-zinc-900/85 border border-white/5 focus:border-white/20 text-white rounded px-3.5 py-2 pl-8 pr-7 text-[10px] font-bold tracking-wide outline-none placeholder:text-zinc-600 focus:placeholder:text-zinc-400 transition-all duration-300"
                                            />
                                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500" />
                                            {searchQuery && (
                                                <button
                                                    onClick={() => setSearchQuery('')}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-white transition-colors"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Episodes Scroll List */}
                                    <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                                        {(() => {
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
                                                            const hasText = titleLower.includes(textBeforeNum) || 'tập'.includes(textBeforeNum);
                                                            return hasText && hasExactNum;
                                                        }
                                                        return hasExactNum;
                                                    }
                                                    
                                                    const titleLower = (ep.title || '').toLowerCase();
                                                    return String(ep.number).includes(cleanQuery) || titleLower.includes(cleanQuery);
                                                  })
                                                : episodes;

                                            if (filteredEpisodes.length === 0) {
                                                return (
                                                    <div className="text-center py-8 text-zinc-500 text-[10px] font-bold uppercase tracking-wider">
                                                        {searchQuery.trim() ? 'Không tìm thấy tập phim' : 'Không có tập phim'}
                                                    </div>
                                                );
                                            }

                                            return filteredEpisodes.map((ep: any) => {
                                                const isActive = selectedSeasonId === currentServerId && ep.id === currentEpisodeId;
                                                return (
                                                    <button
                                                        key={ep.id}
                                                        id={isActive ? "fullscreen-active-episode-item" : undefined}
                                                        onClick={() => {
                                                            handleEpisodeClick(selectedSeasonId || 'server1', ep.id);
                                                            setIsDrawerOpen(false);
                                                        }}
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
                                                                <span className="text-[8px] text-zinc-500 font-medium mt-0.5 truncate max-w-[180px]">
                                                                    {ep.title}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {isActive && (
                                                            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                                                        )}
                                                    </button>
                                                );
                                            });
                                        })()}
                                    </div>
                                </motion.div>
                            </>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
