'use client';

import { useState, useEffect, useMemo, use, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Play, Plus, Check, Star, Clock, Calendar, ArrowLeft, AlertCircle, Loader2, Bell, BellRing, Heart } from 'lucide-react';
import { NavigationLink, LazySection, ExpandableText, ExclusiveHeading, FilmInfoLines, FilmTracks, MovieMetaBadges, MovieRow, GenreTags, AddToWatchlistButton, PhePhimTooltip, ErrorBoundary, MovieStatusBadge } from '@/shared/components/ui';
import { toast } from 'sonner';

const CommentSection = dynamic(() => import('@/features/comments').then(mod => mod.CommentSection), {
    ssr: false,
    loading: () => <div className="animate-pulse bg-white/5 h-40 rounded-lg" />
});
import { EpisodeSelector } from '@/features/watch';
import { CommunityPulse } from './community-pulse';
import { MovieCastList } from './movie-cast-list';
import { TopWeeklyMoviesSidebar } from './top-weekly-movies-sidebar';
import { Gallery3DCarousel } from './gallery-3d-carousel';

import { useAuth, useRequireAuth } from '@/features/auth';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { apiClient } from '@/shared/lib/api';
import { getRandomImage } from '@/shared/lib/utils/image-utils';
import { getYouTubeVideoId } from '@/shared/lib/utils/youtube';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { cn } from '@/shared/lib/utils';
import { decodeEntities } from '@/shared/lib/utils/html-text';

import { useRef } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { watchHistoryService, WatchHistoryItem } from '@/features/movies';

interface MovieDetailClientProps {
    movie: any;
    seasons: any[];
    comments: any[];
    similarMoviesPromise?: Promise<any[]>;
    topWeeklyMoviesPromise: Promise<any[]>;
    castPromise: Promise<any[]>;
    collectionPromise?: Promise<any | null>;
}


export function MovieDetailClient({
    movie,
    seasons,
    comments,
    similarMoviesPromise,
    topWeeklyMoviesPromise,
    castPromise,
    collectionPromise,
}: MovieDetailClientProps) {
    const { user, isAuthenticated } = useAuth();
    const requireAuth = useRequireAuth();
    const [mounted, setMounted] = useState(false);
    const isMdOrLarger = useMediaQuery('(min-width: 768px)');
    const isXlOrLarger = useMediaQuery('(min-width: 1280px)');
    const [watchProgress, setWatchProgress] = useState<WatchHistoryItem | null>(null);
    const [activeContentTab, setActiveContentTab] = useState<'episodes' | 'cast' | 'gallery' | 'collection'>('episodes');

    useEffect(() => {
        setMounted(true);
    }, []);

    // Fetch watch progress for this specific movie
    useEffect(() => {
        if (!isAuthenticated || !movie) return;
        watchHistoryService.getContinueWatching(50).then((list: WatchHistoryItem[]) => {
            const found = list.find((item: WatchHistoryItem) => {
                const m = (item as any).movie;
                if (!m) return false;
                return (
                    (m.id && movie.id && m.id === movie.id) ||
                    (m.externalId && movie.externalId && m.externalId === movie.externalId) ||
                    (m.slug && movie.slug && m.slug === movie.slug) ||
                    (m.id && movie.externalId && m.id === movie.externalId) ||
                    (m.externalId && movie.id && m.externalId === movie.id)
                );
            });
            if (found) {
                console.log('[ContinueWatch] watchProgress:', {
                    serverName: (found as any).serverName,
                    serverDisplayName: (found as any).serverDisplayName,
                    episodeNumber: found.episodeNumber,
                    watchedTime: (found as any).watchedTime,
                    duration: (found as any).duration,
                });
                console.log('[ContinueWatch] available seasons:', seasons.map((s: any) => ({ id: s.id, name: s.name })));
            }
            setWatchProgress(found || null);
        }).catch(() => setWatchProgress(null));
    }, [isAuthenticated, movie]);

    const isUpcoming = useMemo(() => !(seasons && seasons.length > 0 && getWatchUrlId(movie)), [movie, seasons]);

    // Helper: format seconds to mm:ss or hh:mm:ss
    const formatTime = (secs: number) => {
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = Math.floor(secs % 60);
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        return `${m}:${String(s).padStart(2, '0')}`;
    };

    // Compute progress percent and episode label
    const progressPercent = (() => {
        if (!watchProgress) return 0;
        const wt = (watchProgress as any).watchedTime ?? 0;
        const dur = (watchProgress as any).duration ?? 0;
        if (!dur) return 0;
        return Math.min(100, Math.round((wt / dur) * 100));
    })();

    // Build the correct /watch URL preserving server & episode
    const continueWatchUrl = (() => {
        const base = `/watch/${getWatchUrlId(movie)}`;
        if (!watchProgress) return base;

        const epNum = watchProgress.episodeNumber;
        const srvName = (watchProgress as any).serverName as string | undefined;

        // Map serverName → serverId using the seasons prop (already built from movie.sources)
        let serverId: string | undefined;
        if (srvName && seasons?.length) {
            // First check if srvName is actually the server ID (e.g., "server2")
            let matched = seasons.find((s: any) => s.id === srvName);
            
            // Try exact name match
            if (!matched) {
                matched = seasons.find((s: any) => s.name === srvName);
            }
            // Fallback: case-insensitive partial match
            if (!matched) {
                matched = seasons.find((s: any) =>
                    s.name?.toLowerCase().includes(srvName.toLowerCase()) ||
                    srvName.toLowerCase().includes(s.name?.toLowerCase())
                );
            }
            if (matched) serverId = matched.id;
        }

        // Fallback for old progress records where serverName wasn't saved
        if (!serverId && seasons?.length > 0) {
            serverId = seasons[0].id;
        }

        const params = new URLSearchParams();
        if (serverId) params.set('server', serverId);
        if (epNum && epNum > 0) params.set('episode', `e${epNum}`);
        params.set('resume', 'true');
        const qs = params.toString();
        return qs ? `${base}?${qs}` : base;
    })();

    const continueLabel = (() => {
        if (!watchProgress) return null;
        const ep = watchProgress.episodeNumber;
        const wt = (watchProgress as any).watchedTime ?? 0;
        const dur = (watchProgress as any).duration ?? 0;
        const remaining = dur > wt ? dur - wt : 0;
        if (ep && ep > 0) {
            return { epText: `Tập ${ep}`, timeText: remaining > 0 ? `còn ${formatTime(remaining)}` : '' };
        }
        return { epText: '', timeText: wt > 0 ? formatTime(wt) : '' };
    })();

    const { 
        isFavorite, 
        notifyOnNewEpisode, 
        notifyWhenAvailable,
        isLoadingFavorite, 
        isLoadingNotify, 
        toggleFavorite, 
        toggleNotification,
        toggleAvailabilityNotification
    } = useFavorite(movie?.externalId || movie?.id, {
        movieData: {
            title: movie?.title,
            originalTitle: movie?.originalTitle || movie?.subtitle,
            mediaType: movie?.mediaType,
            description: movie?.description,
            posterUrl: movie?.posterUrl,
            backdropUrl: movie?.backdropUrl,
            releaseDate: movie?.year ? `${movie?.year}-01-01` : undefined,
            duration: movie?.duration,
            rating: movie?.rating,
            genres: movie?.genres || [],
        }
    });

    const [isJustAdded, setIsJustAdded] = useState(false);
    const [showBellTooltip, setShowBellTooltip] = useState(false);
    const [particles, setParticles] = useState<{ id: number; angle: number; distance: number; size: number; delay: number; color: string }[]>([]);

    const triggerExplosion = () => {
        const colors = ['bg-rose-500', 'bg-amber-400', 'bg-red-500', 'bg-pink-500', 'bg-yellow-300', 'bg-rose-400'];
        const newParticles = Array.from({ length: 12 }).map((_, idx) => ({
            id: Date.now() + idx + Math.random(),
            angle: (idx * 30) + Math.random() * 15,
            distance: 30 + Math.random() * 30,
            size: 4 + Math.random() * 3,
            delay: Math.random() * 0.05,
            color: colors[Math.floor(Math.random() * colors.length)]
        }));

        setParticles(newParticles);
        setTimeout(() => setParticles([]), 850);
    };

    useEffect(() => {
        const isTVSeries = movie.mediaType === 'TV' || movie.mediaType === 'tv' || movie.mediaType === 'series' || (seasons && seasons.length > 0);
        const shouldShowBell = isTVSeries || isUpcoming;
        if (isFavorite && isJustAdded && shouldShowBell) {
            setShowBellTooltip(true);
            const timer = setTimeout(() => {
                setShowBellTooltip(false);
            }, 6000);
            setIsJustAdded(false); // Reset immediately after triggering
            return () => clearTimeout(timer);
        }
    }, [isFavorite, isJustAdded, seasons, isUpcoming, movie.mediaType]);

    // Poster Scale Logic
    const { scrollY } = useScroll();
    const scale = useTransform(scrollY, [0, 500], [1, 1.15]); // Scales from 1 to 1.15 over 500px scroll

    // Randomize images on mount/prop change to avoid hydration mismatch
    const [displayBackdrop, setDisplayBackdrop] = useState(movie.backdropUrl || movie.posterUrl);
    const [displayPoster, setDisplayPoster] = useState(movie.posterUrl);

    useEffect(() => {
        setDisplayBackdrop(getRandomImage(movie.backdrops, movie.backdropUrl || movie.posterUrl));
        setDisplayPoster(getRandomImage(movie.posters, movie.posterUrl));
    }, [movie]);

    const handleSubmitComment = (text: string) => {
        console.log('Submitting comment:', text);
        toast.success('Bình luận đã được đăng!');
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a]">
            {/* Hero Section with Backdrop */}
            <div className="relative h-[60vh] md:h-[70vh] lg:h-[80vh]">
                {/* Backdrop Image */}
                <div className="absolute inset-0">
                    <img
                        src={displayBackdrop}
                        alt={movie.title}
                        className="w-full h-full object-cover"
                    />
                </div>

                {/* Halftone Dot Shading Layer - Hidden on mobile to save GPU */}
                <div
                    className="hidden md:block absolute inset-y-0 right-0 w-full md:w-full pointer-events-none mix-blend-overlay z-0 opacity-100"
                    style={{
                        // Pattern: Fine halftone dots
                        backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.4) 1px, transparent 1px), radial-gradient(circle, rgba(255, 255, 255, 0.15) 1px, transparent 1px)`,
                        backgroundSize: '4px 4px, 4px 4px',
                        backgroundPosition: '0 0, 2px 2px',

                        // Blend
                        mixBlendMode: 'overlay',
                        opacity: 0.4,

                        // Mask: Center subject lighter
                        maskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                        WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent 0%, black 100%)`,
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent md:from-black md:via-black/80" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-black/30" />


                {/* Mobile Floating Poster */}
                <motion.div
                    style={{ scale }}
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3 md:hidden z-20 origin-bottom"
                >
                    <img
                        src={displayPoster}
                        alt={movie.title}
                        className="w-28 h-auto rounded-xl shadow-2xl ring-2 ring-black/50"
                    />
                </motion.div>
            </div>

            {/* Content */}
            <div className="relative pt-16 md:pt-0 md:-mt-32 lg:-mt-40 z-10">
                <div className="container mx-auto max-w-[1200px] px-4 md:px-6">
                    <div className="flex flex-col lg:flex-row gap-6">
                        {/* Poster - Desktop only */}
                        <div className="hidden lg:block flex-shrink-0 w-[200px]">
                            <img
                                src={displayPoster}
                                alt={movie.title}
                                className="w-full rounded-lg shadow-2xl"
                            />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0 text-center md:text-left">
                            {movie.isExclusive && <ExclusiveHeading className="justify-center md:justify-start" />}
                            <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-white mb-2 md:mb-3">
                                {movie.title}
                            </h1>

                            {movie.originalTitle && movie.originalTitle !== movie.title && (
                                <p className="text-base md:text-lg text-zinc-400 mb-2 md:mb-3">{movie.originalTitle}</p>
                            )}

                            {/* Meta - Horizontal scroll on mobile */}
                            <MovieMetaBadges
                                movieId={movie.id}
                                rating={movie.rating}
                                releaseDate={movie.releaseDate}
                                duration={movie.duration}
                                quality={movie.quality}
                                isBilingual={movie.isBilingual}
                                isExclusive={movie.isExclusive}
                                info={movie.info}
                                className={movie.isExclusive ? 'justify-center md:justify-start mb-4' : 'flex-nowrap md:flex-wrap justify-center md:justify-start overflow-x-auto pb-2 md:pb-0 scrollbar-hide mb-4'}
                            />

                            {movie.isExclusive ? (
                                <FilmInfoLines info={movie.info} genres={movie.genres} className="justify-center md:justify-start mb-3" />
                            ) : (
                                <GenreTags genres={movie.genres} className="flex-nowrap md:flex-wrap justify-center md:justify-start overflow-x-auto pb-2 md:pb-0 scrollbar-hide" />
                            )}

                            <div className="flex justify-center md:justify-start mt-2 mb-4">
                                <MovieStatusBadge status={movie.status} episodeCurrent={movie.episodeCurrent} className={movie.isExclusive ? '!bg-none !p-0' : ''} />
                            </div>

                            {/* Description */}
                            {movie.description && (
                                <ExpandableText
                                    content={movie.description}
                                    className="mb-6 max-w-xl mx-auto md:mx-0 text-center md:text-left"
                                />
                            )}

                            {movie.isExclusive && (
                                <FilmTracks movieId={movie.id} isSeries={movie.mediaType !== 'movie'} audio={movie.info?.audio} className="justify-center md:justify-start -mt-1 mb-6" />
                            )}

                            {/* CTA - Full width on mobile */}
                            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                                {seasons && seasons.length > 0 && getWatchUrlId(movie) ? (
                                    watchProgress && continueLabel && !watchProgress.completed ? (
                                        // Netflix-style "Tiếp tục xem" with red progress bar
                                        <NavigationLink
                                            href={continueWatchUrl}
                                            className="relative flex items-center justify-center gap-2.5 px-6 py-3 md:py-2.5 bg-white text-black font-bold text-sm rounded-lg md:rounded hover:bg-gray-200 transition-colors w-full sm:w-auto overflow-hidden group"
                                        >
                                            {/* Red progress bar at bottom like Netflix */}
                                            <span
                                                className="absolute bottom-0 left-0 h-[3px] bg-[#e50914] transition-all duration-300"
                                                style={{ width: `${progressPercent}%` }}
                                            />
                                            {/* Gray track */}
                                            <span className="absolute bottom-0 left-0 h-[3px] w-full bg-black/20" />
                                            <Play className="w-4 h-4 fill-black shrink-0" />
                                            <span className="flex flex-col items-start leading-tight">
                                                <span className="text-[13px] font-black">
                                                    Tiếp tục xem{continueLabel.epText ? ` ${continueLabel.epText}` : ''}
                                                </span>
                                                {continueLabel.timeText && (
                                                    <span className="text-[10px] font-semibold text-black/60 -mt-0.5">{continueLabel.timeText}</span>
                                                )}
                                            </span>
                                        </NavigationLink>
                                    ) : (
                                        <NavigationLink
                                            href={`/watch/${getWatchUrlId(movie)}`}
                                            className="flex items-center justify-center gap-2 px-6 py-3 md:py-2.5 bg-white text-black font-bold text-sm rounded-lg md:rounded hover:bg-gray-200 transition-colors w-full sm:w-auto"
                                        >
                                            <Play className="w-5 h-5 fill-black" />
                                            <span>Xem ngay</span>
                                        </NavigationLink>
                                    )
                                ) : (
                                    <button
                                        disabled
                                        className="flex items-center justify-center gap-2 px-6 py-3 md:py-2.5 bg-white/10 text-white/50 font-bold text-sm rounded-lg md:rounded cursor-not-allowed w-full sm:w-auto border border-white/5"
                                    >
                                        <Clock className="w-5 h-5" />
                                        <span>Sắp chiếu</span>
                                    </button>
                                )}
                                
                                {/* Desktop: Action buttons right after CTA */}
                                {isMdOrLarger && (
                                    <div className="flex flex-row gap-3 items-center">
                                        <PhePhimTooltip text={isFavorite ? "Bỏ yêu thích" : "Yêu thích"} widthClass="w-max whitespace-nowrap">
                                            <button
                                                onClick={async () => {
                                                    if (!isFavorite) {
                                                        setIsJustAdded(true);
                                                        triggerExplosion();
                                                    } else {
                                                        setIsJustAdded(false);
                                                    }
                                                    await toggleFavorite();
                                                }}
                                                disabled={isLoadingFavorite}
                                                className={`cursor-pointer flex items-center justify-center w-[52px] h-[52px] md:w-11 md:h-11 rounded-full transition-all shrink-0 border-2 relative ${isFavorite
                                                    ? 'bg-transparent text-white border-white hover:bg-white/10'
                                                    : 'bg-transparent text-white hover:bg-white/10 border-white/20 hover:border-white/50'
                                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                                            >
                                                {isLoadingFavorite || !mounted ? (
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                ) : isFavorite ? (
                                                    <Check className="w-5 h-5" />
                                                ) : (
                                                    <Heart className="w-5 h-5" />
                                                )}

                                                {/* Particle Explosion */}
                                                {particles.map((p) => {
                                                    const rad = (p.angle * Math.PI) / 180;
                                                    const x = Math.cos(rad) * p.distance;
                                                    const y = Math.sin(rad) * p.distance;
                                                    return (
                                                        <span
                                                            key={p.id}
                                                            className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-[1000]", p.color)}
                                                            style={{
                                                                left: '50%',
                                                                top: '50%',
                                                                width: `${p.size}px`,
                                                                height: `${p.size}px`,
                                                                marginLeft: `${-p.size/2}px`,
                                                                marginTop: `${-p.size/2}px`,
                                                                '--pop-x': `${x}px`,
                                                                '--pop-y': `${y}px`,
                                                                animationDelay: `${p.delay}s`,
                                                            } as React.CSSProperties}
                                                        />
                                                    );
                                                })}
                                            </button>
                                        </PhePhimTooltip>
                                    
                                        <PhePhimTooltip text="Danh sách xem" widthClass="w-max whitespace-nowrap">
                                            <AddToWatchlistButton movie={movie} variant="circle" />
                                        </PhePhimTooltip>

                                        {/* Nút Chuông Premium (Chỉ hiện khi đã thích & là phim bộ hoặc phim sắp chiếu) */}
                                        {isFavorite && (movie.mediaType === 'TV' || movie.mediaType === 'tv' || movie.mediaType === 'series' || (seasons && seasons.length > 0) || isUpcoming) && (
                                            <div className="relative w-[52px] h-[52px] md:w-11 md:h-11 shrink-0">
                                                <AnimatePresence>
                                                    {showBellTooltip && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                                            exit={{ opacity: 0, y: 6, scale: 0.95 }}
                                                            transition={{ type: 'spring', stiffness: 450, damping: 16, delay: 0.5 }}
                                                            onClick={() => setShowBellTooltip(false)}
                                                            className="absolute bottom-full mb-3 left-0 md:left-1/2 md:-translate-x-1/2 z-50 w-max whitespace-nowrap bg-[#1a1a1a]/95 backdrop-blur-md text-zinc-200 font-medium text-xs px-3.5 py-2 rounded-lg border border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.85)] cursor-pointer select-none flex items-center gap-1.5"
                                                        >
                                                            <span>{isUpcoming ? 'Bật nhận thông báo khi phim ra mắt nhé 🔔' : 'Bật nhận thông báo tập mới nhé 🔔'}</span>
                                                            {/* Triangle pointing down */}
                                                            <div className="absolute top-full left-[20px] md:left-1/2 md:-translate-x-1/2 border-x-[6px] border-x-transparent border-t-[6px] border-t-[#1a1a1a]/95" />
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>

                                                <PhePhimTooltip 
                                                    text={isUpcoming 
                                                        ? (notifyWhenAvailable ? 'Tắt thông báo phim ra mắt' : 'Bật thông báo phim ra mắt')
                                                        : (notifyOnNewEpisode ? 'Tắt thông báo tập mới' : 'Bật thông báo tập mới')
                                                    }
                                                    widthClass="w-max whitespace-nowrap"
                                                >
                                                    <motion.button
                                                        initial={{ scale: 0.8, opacity: 0 }}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        transition={{ type: 'spring', stiffness: 450, damping: 16 }}
                                                        onClick={() => {
                                                            if (isUpcoming) {
                                                                toggleAvailabilityNotification();
                                                            } else {
                                                                toggleNotification();
                                                            }
                                                            setShowBellTooltip(false);
                                                        }}
                                                        disabled={isLoadingNotify || !mounted}
                                                        className={`
                                                            group cursor-pointer relative flex items-center justify-center w-[52px] h-[52px] md:w-11 md:h-11 rounded-lg md:rounded-full shrink-0 transition-colors duration-300
                                                            ${(isUpcoming ? notifyWhenAvailable : notifyOnNewEpisode) 
                                                                ? 'bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 hover:border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]' 
                                                                : 'bg-white/10 hover:bg-white/20 border border-white/10'
                                                            }
                                                            disabled:opacity-50 disabled:cursor-not-allowed
                                                        `}
                                                    >
                                                        {isLoadingNotify ? (
                                                            <Loader2 className="w-5 h-5 animate-spin text-white" />
                                                        ) : (isUpcoming ? notifyWhenAvailable : notifyOnNewEpisode) ? (
                                                            <>
                                                                {/* Hiệu ứng pulse tỏa sáng */}
                                                                <span className="absolute inset-0 rounded-lg md:rounded-full animate-ping opacity-15 bg-red-500"></span>
                                                                <BellRing className="w-5 h-5 text-red-500 drop-shadow-md group-hover:scale-110 transition-transform" />
                                                            </>
                                                        ) : (
                                                            <Bell className="w-5 h-5 text-white/70 group-hover:text-white group-hover:rotate-12 transition-transform" />
                                                        )}
                                                    </motion.button>
                                                </PhePhimTooltip>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Mobile: Credits before action buttons | Desktop: Credits stays here */}
                            {!isMdOrLarger && (movie.director || movie.country || movie.cast) && (
                                <div className="space-y-2 text-sm max-w-xl mb-6">
                                    {movie.country && (Array.isArray(movie.country) ? movie.country.length > 0 : movie.country) && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Quốc gia:</span>
                                            <span className="text-white">
                                                {Array.isArray(movie.country) ? movie.country.join(', ') : movie.country}
                                            </span>
                                        </div>
                                    )}
                                    {movie.director && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Đạo diễn:</span>
                                            <span className="text-white">{decodeEntities(String(movie.director))}</span>
                                        </div>
                                    )}
                                    {movie.cast && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Diễn viên:</span>
                                            <span className="text-white">
                                                {decodeEntities(Array.isArray(movie.cast) ? movie.cast.join(', ') : String(movie.cast))}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Mobile: Action buttons | Desktop: Nothing */}
                            {!isMdOrLarger && (
                                <div className="flex flex-row gap-3 items-center w-full justify-start gap-0 py-2 border-y border-white/5">
                                    {/* Netflix Style Favorite Button */}
                                    <button
                                        onClick={async () => {
                                            if (!isFavorite) {
                                                setIsJustAdded(true);
                                                triggerExplosion();
                                            } else {
                                                setIsJustAdded(false);
                                            }
                                            await toggleFavorite();
                                        }}
                                        disabled={isLoadingFavorite}
                                        className={cn(
                                            "flex flex-col items-center justify-center gap-1.5 px-6 py-2 transition-colors shrink-0",
                                            isFavorite ? "text-white" : "text-gray-400"
                                        )}
                                    >
                                        <div className="relative">
                                            {isLoadingFavorite || !mounted ? (
                                                <Loader2 className="w-6 h-6 animate-spin" />
                                            ) : isFavorite ? (
                                                <Check className="w-6 h-6" />
                                            ) : (
                                                <Heart className="w-6 h-6" />
                                            )}
                                            {/* Particle Explosion */}
                                            {particles.map((p) => {
                                                const rad = (p.angle * Math.PI) / 180;
                                                const x = Math.cos(rad) * p.distance;
                                                const y = Math.sin(rad) * p.distance;
                                                return (
                                                    <span
                                                        key={p.id}
                                                        className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-[1000]", p.color)}
                                                        style={{
                                                            left: '50%',
                                                            top: '50%',
                                                            width: `${p.size}px`,
                                                            height: `${p.size}px`,
                                                            marginLeft: `${-p.size/2}px`,
                                                            marginTop: `${-p.size/2}px`,
                                                            '--pop-x': `${x}px`,
                                                            '--pop-y': `${y}px`,
                                                            animationDelay: `${p.delay}s`,
                                                        } as React.CSSProperties}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <span className="text-[10px] font-medium whitespace-nowrap">
                                            {isFavorite ? 'Đã thích' : 'Yêu thích'}
                                        </span>
                                    </button>

                                    {/* Netflix Style Watchlist Button */}
                                    <AddToWatchlistButton movie={movie} variant="netflix-tab" className="px-6" />

                                    {/* Netflix Style Bell Button */}
                                    {isFavorite && (movie.mediaType === 'TV' || movie.mediaType === 'tv' || movie.mediaType === 'series' || (seasons && seasons.length > 0) || isUpcoming) && (
                                        <button
                                            onClick={() => {
                                                if (isUpcoming) {
                                                    toggleAvailabilityNotification();
                                                } else {
                                                    toggleNotification();
                                                }
                                                setShowBellTooltip(false);
                                            }}
                                            disabled={isLoadingNotify || !mounted}
                                            className={cn(
                                                "flex flex-col items-center justify-center gap-1.5 px-6 py-2 transition-colors shrink-0 relative",
                                                (isUpcoming ? notifyWhenAvailable : notifyOnNewEpisode) ? "text-red-500" : "text-gray-400"
                                            )}
                                        >
                                            {isLoadingNotify ? (
                                                <Loader2 className="w-6 h-6 animate-spin" />
                                            ) : (isUpcoming ? notifyWhenAvailable : notifyOnNewEpisode) ? (
                                                <BellRing className="w-6 h-6" />
                                            ) : (
                                                <Bell className="w-6 h-6" />
                                            )}
                                            <span className="text-[10px] font-medium whitespace-nowrap">Thông báo</span>
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Desktop: Credits */}
                            {isMdOrLarger && (movie.director || movie.country || movie.cast) && (
                                <div className="space-y-2 text-sm max-w-xl mb-6">
                                    {movie.country && (Array.isArray(movie.country) ? movie.country.length > 0 : movie.country) && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Quốc gia:</span>
                                            <span className="text-white">
                                                {Array.isArray(movie.country) ? movie.country.join(', ') : movie.country}
                                            </span>
                                        </div>
                                    )}
                                    {movie.director && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Đạo diễn:</span>
                                            <span className="text-white">{decodeEntities(String(movie.director))}</span>
                                        </div>
                                    )}
                                    {movie.cast && (
                                        <div className="text-gray-400 flex gap-1">
                                            <span className="text-gray-500 shrink-0">Diễn viên:</span>
                                            <span className="text-white">
                                                {decodeEntities(Array.isArray(movie.cast) ? movie.cast.join(', ') : String(movie.cast))}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}



                            {/* Mobile/Tablet: Community Pulse (hidden on xl+) */}
                            <div className="xl:hidden mt-6 space-y-6">
                                {isMdOrLarger && (
                                    <CommunityPulse movie={movie} comments={comments} />
                                )}
                            </div>
                        </div>

                        {/* Community Pulse & Trailer - Right Column (Desktop) */}
                        <div className="hidden xl:flex flex-col gap-4 w-[550px] flex-shrink-0 overflow-visible">
                            {isXlOrLarger && (
                                <CommunityPulse movie={movie} comments={comments} />
                            )}

                            {/* 3D Gallery Carousel */}
                            <div className="mt-4 overflow-visible">
                                <Gallery3DCarousel items={[
                                    // Trailer
                                    ...(movie.trailerUrl ? [{
                                        id: 'trailer',
                                        type: 'video' as const,
                                        url: movie.trailerUrl,
                                        title: 'Trailer',
                                        rating: movie.rating,
                                        category: movie.genres?.[0],
                                        duration: '2:30'
                                    }] : []),
                                    // Backdrops
                                    ...(movie.backdrops?.slice(0, 5).map((url: string, i: number) => ({
                                        id: `backdrop-${i}`,
                                        type: 'image' as const,
                                        url: url,
                                        title: `Backdrop ${i + 1}`,
                                        rating: movie.rating,
                                        category: movie.genres?.[0]
                                    })) || []),
                                    // Fallback to poster if backdrops are empty
                                    ...(!movie.backdrops?.length ? [{
                                        id: 'poster',
                                        type: 'image' as const,
                                        url: movie.posterUrl,
                                        title: movie.title,
                                        rating: movie.rating
                                    }] : [])
                                ]} />
                            </div>
                        </div>
                    </div>
                </div>

{/* Main Content Section with 2 Columns */}
                <div className="container mx-auto max-w-[1200px] px-4 md:px-6 mt-0 md:mt-12">
                    <div className="pt-0 md:pt-8">
                        {/* Tab header container that spans across and has border-b acting as the divider */}
                        <div className="flex items-center gap-4 border-b border-white/10 pb-0.5 mb-4 md:mb-8">
                            <button
                                onClick={() => setActiveContentTab('episodes')}
                                className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                                    activeContentTab === 'episodes'
                                        ? 'text-white border-b-2 border-white'
                                        : 'text-zinc-500 hover:text-white'
                                }`}
                            >
                                Tập phim
                            </button>
                            
                            <div className="w-[1.5px] h-3.5 bg-white/20 self-center mb-3" />

                            {/* Desktop: Diễn viên chính | Mobile: Gallery */}
                            {isXlOrLarger ? (
                                <button
                                    onClick={() => setActiveContentTab('cast')}
                                    className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                                        activeContentTab === 'cast'
                                            ? 'text-white border-b-2 border-white'
                                            : 'text-zinc-500 hover:text-white'
                                    }`}
                                >
                                    Diễn viên chính
                                </button>
                            ) : (
                                <button
                                    onClick={() => setActiveContentTab('gallery')}
                                    className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                                        activeContentTab === 'gallery'
                                            ? 'text-white border-b-2 border-white'
                                            : 'text-zinc-500 hover:text-white'
                                    }`}
                                >
                                    Gallery
                                </button>
                            )}
                            
                            {collectionPromise && (
                                <Suspense fallback={null}>
                                    <CollectionTabButtonSuspended 
                                        promise={collectionPromise} 
                                        isActive={activeContentTab === 'collection'} 
                                        onClick={() => setActiveContentTab('collection')} 
                                    />
                                </Suspense>
                            )}
                        </div>

                        <div className="flex flex-col lg:flex-row gap-8 lg:gap-0">
                            {/* Left Column: Episodes + Comments */}
                            <div className="flex-1 min-w-0 lg:pr-8">
                                {isMdOrLarger && (
                                    <div className="block lg:hidden mb-6">
                                        <CommunityPulse movie={movie} comments={comments} />
                                    </div>
                                )}

                                {activeContentTab === 'episodes' ? (
                                    seasons && seasons.length > 0 ? (
                                        <EpisodeSelector
                                            movieId={movie.id}
                                            externalId={movie.externalId}
                                            slug={movie.slug}
                                            provider={movie.provider}
                                            seasons={seasons}
                                            currentSeasonId={seasons[0].id}
                                            currentEpisodeId="e1"
                                            showSubtitleToggle={true}
                                            showAutoPlay={false}
                                            basePath="movies"
                                            mediaType={movie?.mediaType}
                                            movieTitle={movie?.title}
                                            backdropUrl={displayBackdrop}
                                        />
                                    ) : (
                                        <div>
                                            <div className="flex gap-3 bg-white/5 border border-white/10 rounded-lg p-4 mb-6 backdrop-blur-sm">
                                                <AlertCircle className="w-5 h-5 text-white/60 shrink-0 mt-0.5" />
                                                <div className="space-y-1">
                                                    <h4 className="text-sm font-medium text-white">Thông báo</h4>
                                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                                        Nếu phim bạn cần tìm chưa có, vui lòng sử dụng chức năng tìm kiếm để tìm bản khác phù hợp hơn.
                                                    </p>
                                                </div>
                                            </div>
                                            <h3 className="text-2xl font-bold text-white tracking-tight mb-4">Các bản chiếu</h3>
                                            <div className="relative overflow-hidden rounded-xl bg-[#1e1e1e] border border-white/10 w-full max-w-[300px]">
                                                <div className="aspect-[2.2/1] relative">
                                                    {/* Background Image with Overlay */}
                                                    <div className="absolute inset-0 z-0">
                                                        <img
                                                            src={displayBackdrop}
                                                            alt={movie?.title}
                                                            className="w-full h-full object-cover opacity-50"
                                                        />
                                                        <div className="absolute inset-0 bg-gradient-to-r from-[#202020] via-[#202020]/95 to-transparent" />
                                                    </div>

                                                    <div className="relative z-10 p-4 h-full flex flex-col justify-center items-start">
                                                        {/* Badge */}
                                                        <div className="flex items-center gap-1.5 mb-2 px-2 py-0.5 bg-indigo-500/20 border border-indigo-500/30 rounded text-[10px] font-semibold text-indigo-200">
                                                            <Clock className="w-3 h-3" />
                                                            <span>Sắp chiếu</span>
                                                        </div>

                                                        {/* Title */}
                                                        <h4 className="text-sm font-bold text-white mb-3 line-clamp-1 pr-8">
                                                            {movie?.title}
                                                        </h4>

                                                        {/* Button */}
                                                        <button disabled className="px-3 py-1.5 bg-white/10 text-white/50 text-[10px] font-bold rounded cursor-not-allowed border border-white/5">
                                                            Đang cập nhật
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                ) : (activeContentTab === 'cast' && isXlOrLarger) ? (
                                    <div className="mb-8">
                                        <ErrorBoundary fallback={
                                            <div className="p-4 rounded-lg bg-white/5 text-zinc-500 text-xs">
                                                Không thể tải danh sách diễn viên.
                                            </div>
                                        }>
                                            <Suspense fallback={
                                                <div className="animate-pulse flex flex-wrap gap-3">
                                                    {[...Array(6)].map((_, i) => (
                                                        <div key={i} className="flex flex-col items-center gap-1.5 w-16">
                                                            <div className="w-16 h-16 rounded-full bg-zinc-800" />
                                                            <div className="w-12 h-2 bg-zinc-800 rounded mt-1" />
                                                        </div>
                                                    ))}
                                                </div>
                                            }>
                                                <MovieCastListSuspended movieId={movie.id} externalId={movie.externalId} promise={castPromise} />
                                            </Suspense>
                                        </ErrorBoundary>
                                    </div>
                                ) : activeContentTab === 'gallery' ? (
                                    <div className="mb-8 overflow-visible">
                                        <Gallery3DCarousel items={[
                                            ...(movie.trailerUrl ? [{
                                                id: 'trailer',
                                                type: 'video' as const,
                                                url: movie.trailerUrl,
                                                title: 'Trailer',
                                                rating: movie.rating,
                                                category: movie.genres?.[0],
                                                duration: '2:30'
                                            }] : []),
                                            ...(movie.backdrops?.slice(0, 5).map((url: string, i: number) => ({
                                                id: `backdrop-${i}`,
                                                type: 'image' as const,
                                                url: url,
                                                title: `Backdrop ${i + 1}`,
                                                rating: movie.rating,
                                                category: movie.genres?.[0]
                                            })) || []),
                                            ...(!movie.backdrops?.length ? [{
                                                id: 'poster',
                                                type: 'image' as const,
                                                url: movie.posterUrl,
                                                title: movie.title,
                                                rating: movie.rating
                                            }] : [])
                                        ]} />
                                    </div>
                                ) : (
                                    collectionPromise && (
                                        <ErrorBoundary fallback={null}>
                                            <Suspense fallback={<div className="h-48 bg-white/5 rounded-xl animate-pulse mb-8" />}>
                                                <MovieCollectionSuspended promise={collectionPromise} activeMovieId={movie.id} />
                                            </Suspense>
                                        </ErrorBoundary>
                                    )
                                )}

                                {/* Comments Section */}
                                {isMdOrLarger && (
                                    <div id="comments-section" className="mt-12 pt-8 border-t border-white/10">
                                        <CommentSection movieId={getWatchUrlId(movie) || movie?.slug || movie?.id} />
                                    </div>
                                )}
                            </div>

                            {/* Right Column: Community Pulse & Top Movies */}
                            <div className="hidden lg:block w-full lg:w-80 flex-shrink-0 lg:pl-8 lg:border-l lg:border-white/10 space-y-8">
                                {/* Community Pulse Section moved to top */}




                                <div>
                                    <ErrorBoundary fallback={
                                        <div className="p-4 rounded-lg bg-white/5 text-zinc-500 text-xs">
                                            Không thể tải bảng xếp hạng lúc này.
                                        </div>
                                    }>
                                        <Suspense fallback={
                                            <div className="animate-pulse flex flex-col gap-4 mt-6">
                                                {[...Array(3)].map((_, i) => (
                                                    <div key={i} className="flex items-center gap-4 pl-8">
                                                        <div className="w-12 h-16 bg-zinc-800 rounded shrink-0" />
                                                        <div className="flex-1 space-y-2">
                                                            <div className="w-24 h-4 bg-zinc-800 rounded" />
                                                            <div className="w-12 h-3 bg-zinc-800 rounded" />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        }>
                                            <TopWeeklyMoviesSuspended promise={topWeeklyMoviesPromise} />
                                        </Suspense>
                                    </ErrorBoundary>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

function TrailerEmbed({ url, title }: { url: string; title: string }) {
    if (!url) return null;

    const videoId = getYouTubeVideoId(url);
    const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}?controls=0&rel=0&modestbranding=1` : url;

    // Only render if it looks like a valid embeddable URL or we extracted an ID
    if (!videoId && !url.includes('embed')) return null;

    return (
        <div>
            <h3 className="text-2xl font-bold text-white tracking-tight mb-4 flex items-center gap-2">
                <Play className="w-5 h-5 text-red-600 fill-red-600" />
                Trailer
            </h3>
            <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 shadow-lg bg-black group cursor-pointer">
                <iframe
                    src={embedUrl}
                    title={`Trailer for ${title}`}
                    className="absolute inset-0 w-full h-full"
                    allowFullScreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                />
            </div>
        </div>
    );
}

function MovieCastListSuspended({ movieId, externalId, promise }: { movieId: string; externalId?: string; promise: Promise<any[]> }) {
    const resolvedCast = use(promise);
    return <MovieCastList movieId={movieId} externalId={externalId} initialCast={resolvedCast} />;
}

function TopWeeklyMoviesSuspended({ promise }: { promise: Promise<any[]> }) {
    const resolvedMovies = use(promise);
    return <TopWeeklyMoviesSidebar movies={resolvedMovies} title="Bảng xếp hạng Top 10" />;
}

function MovieCollectionSuspended({ promise, activeMovieId }: { promise: Promise<any | null>, activeMovieId?: string }) {
    const collection = use(promise);
    if (!collection || !collection.movies || collection.movies.length <= 1) return null;
    
    // Convert collection movies to MovieRow format
    const formattedMovies = collection.movies.map((m: any) => ({
        id: m.id,
        externalId: m.externalId,
        slug: m.slug,
        title: m.title,
        originalTitle: m.originalTitle || '',
        posterUrl: m.posterUrl,
        backdropUrl: m.backdropUrl,
        backdrops: m.backdrops,
        year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : undefined,
        quality: m.quality || 'HD',
        provider: m.provider || 'kkphim',
        rating: m.rating,
        lang: m.lang,
        episodeCurrent: m.episodeCurrent,
        isExclusive: m.isExclusive,
        info: m.info,
    }));

    return (
        <div className="-mt-8 mb-8 relative overflow-hidden rounded-b-xl border-b border-white/10 bg-black/40">
            {collection.backdropUrl && (
                <div className="absolute inset-0 z-0 pointer-events-none">
                    <img src={collection.backdropUrl} alt={collection.name} className="w-full h-full object-cover opacity-20" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-transparent opacity-80" />
                </div>
            )}
            <div className="relative z-10 p-6 pt-8">
                <h3 className="text-xl font-bold text-white tracking-tight mb-6 flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-red-600 rounded-full" />
                    {collection.name}
                </h3>
                <div className="-mx-4 md:mx-0">
                    <MovieRow title="" movies={formattedMovies} fluid={true} layout="backdrop" activeMovieId={activeMovieId} />
                </div>
            </div>
        </div>
    );
}

function CollectionTabButtonSuspended({ promise, isActive, onClick }: { promise: Promise<any | null>, isActive: boolean, onClick: () => void }) {
    const collection = use(promise);
    if (!collection || !collection.movies || collection.movies.length <= 1) return null;

    return (
        <>
            <div className="w-[1.5px] h-3.5 bg-white/20 self-center mb-3" />
            <button
                onClick={onClick}
                className={`text-base font-bold transition-all relative pb-3 px-2 -mb-[3px] ${
                    isActive
                        ? 'text-white border-b-2 border-white'
                        : 'text-zinc-500 hover:text-white'
                }`}
            >
                Phần liên quan
            </button>
        </>
    );
}

