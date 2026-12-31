'use client';

import { UNAVAILABLE_SOURCE } from '../lib/exclusive-sources';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Plus, Star, Calendar, Clock, Users, Loader2, Check } from 'lucide-react';
import { NavigationLink, ExpandableText, ExclusiveHeading, FilmInfoLines, MovieMetaBadges, GenreTags, AddToWatchlistButton, PhePhimTooltip, MovieStatusBadge } from '@/shared/components/ui';
import { WatchTogetherIcon } from '@/shared/components/icons';
import { toast } from 'sonner';
import { RoomCreationModal } from '@/features/watch-together/components/room-creation-modal';
import { roomIndexOf } from '@/features/watch-together/lib/room-servers';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { getServerShortLabel } from '@/shared/lib/utils/watch-labels';
import { CommentSection } from '@/features/comments';
import { EpisodeSelector } from './episode-selector';
import { CurvedVideoPlayer } from './curved-video-player';
import { EpisodeTabs } from './episode-tabs';
import { ReportMovieModal } from './report-movie-modal';
import { MovieReactionSelector } from '@/features/movies/components/movie-reaction-selector';
import { watchHistoryService } from '@/features/movies/api/watch-history.service';
import { TopWeeklyMoviesSidebar } from '@/features/movies/components/top-weekly-movies-sidebar';
import { useAuth, useRequireAuth } from '@/features/auth';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { apiClient } from '@/shared/lib/api';
import { MobileWatchLayout } from '@/features/mobile';
import { useMediaQuery } from '@/shared/hooks/use-media-query';

interface WatchPageClientProps {
    movie: any;
    seasons: any[];
    /** How many of the first seasons are our own servers. */
    exclusiveCount?: number;
    comments: any[];
    topWeeklyMovies: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
    collectionPromise?: Promise<any | null>;
}

export function WatchPageClient({
    movie,
    seasons,
    exclusiveCount = 0,
    comments,
    topWeeklyMovies,
    currentServerId = 'server1',
    currentEpisodeId = 'e1',
    collectionPromise
}: WatchPageClientProps) {

    const router = useRouter();
    const { user, isAuthenticated } = useAuth();
    const requireAuth = useRequireAuth();
    const playerRef = useRef<HTMLDivElement>(null);
    const isDesktop = useMediaQuery('(min-width: 1024px)');
    const [isMounted, setIsMounted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const { isFavorite, isLoadingFavorite, toggleFavorite: handleToggleFavorite } = useFavorite(movie.externalId || movie.id, {
        movieData: {
            title: movie.title,
            originalTitle: movie.originalTitle,
            mediaType: movie.mediaType || 'movie',
            description: movie.description,
            posterUrl: movie.posterUrl,
            backdropUrl: movie.backdropUrl,
            trailerUrl: movie.trailerUrl,
            releaseDate: movie.releaseDate,
            duration: movie.duration,
            rating: movie.rating,
            genres: movie.genres || [],
        }
    });

    const [activeServerId, setActiveServerId] = useState(currentServerId);
    const [activeEpisodeId, setActiveEpisodeId] = useState(currentEpisodeId);
    const activeEpisodeIdRef = useRef(activeEpisodeId);
    
    // Find the current server and episode
    const currentServer = seasons.find(s => s.id === activeServerId) || seasons[0];
    const currentEpisode = currentServer?.episodes.find((ep: any) => ep.id === activeEpisodeId);
    const episodeNumber = currentEpisode ? currentEpisode.number : 1;

    const [dbSubtitles, setDbSubtitles] = useState<any[]>([]);

    useEffect(() => {
        setActiveServerId(currentServerId);
        setActiveEpisodeId(currentEpisodeId);
        activeEpisodeIdRef.current = activeEpisodeId;
    }, [currentServerId, currentEpisodeId]);

    // Fetch subtitles when movie or episode changes
    useEffect(() => {
        if (!movie?.id) return;
        let isCurrent = true;
        const fetchSubtitles = async () => {
            // Those of the previous episode must not stay in the menu.
            setDbSubtitles([]);
            try {
                let url = `/subtitles/${movie.id}`;
                if (movie.mediaType !== 'movie' && episodeNumber) {
                    url += `?episodeNumber=${episodeNumber}`;
                }
                const response = await apiClient.get(url);

                const data = (response as any)?.data || response;
                if (isCurrent) setDbSubtitles(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error('Failed to fetch subtitles:', error);
            }
        };
        fetchSubtitles();
        return () => { isCurrent = false; };
    }, [movie?.id, episodeNumber, movie?.mediaType]);

    const episodeName = currentEpisode
        ? (currentEpisode.name && currentEpisode.name !== `Tập ${currentEpisode.number}`
            ? `Tập ${currentEpisode.number} - ${currentEpisode.name}`
            : `Tập ${currentEpisode.number}`)
        : undefined;

    // Get the server index (server1 -> 0, server2 -> 1, etc.)
    const serverIndex = seasons.findIndex(s => s.id === activeServerId);
    const sourceIndex = serverIndex >= 0 ? serverIndex : 0;

    // Get video URL for the current episode from the selected server
    const selectedSource = movie.sources?.[sourceIndex];
    // Find the episode matching the current episode number — no silent fallback to episode[0]
    // to avoid always playing episode 1 when episodeNumber doesn't match.
    const episodeData = selectedSource?.episodes?.find((ep: any) => ep.episodeNumber === episodeNumber);
    if (!episodeData && selectedSource?.episodes?.length) {
        console.warn(
            `[WatchPageClient] Episode #${episodeNumber} not found in source "${selectedSource?.serverName}".`,
            'Available:', selectedSource.episodes.map((e: any) => e.episodeNumber)
        );
    }
    const exclusiveSourceId = episodeData?.exclusiveSourceId;
    const exclusive = useMemo(() => (exclusiveSourceId ? { slug: movie.slug, sourceId: exclusiveSourceId } : undefined), [movie.slug, exclusiveSourceId]);
    const roomServerIndex = roomIndexOf(seasons[sourceIndex]?.number ?? 1, sourceIndex < exclusiveCount);
    const canWatchTogether = seasons.length > 0 && exclusiveSourceId !== UNAVAILABLE_SOURCE;
    const m3u8Url = exclusive ? '' : episodeData?.streamUrl || movie.sources?.[sourceIndex]?.episodes?.[0]?.streamUrl || '';
    const embedUrl = exclusive ? '' : episodeData?.embedUrl || movie.sources?.[sourceIndex]?.episodes?.[0]?.embedUrl || 
        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcGhidWR2ODF5bzl5M2VrMHZxZ2NseXZtcGRjYzA1NXFlcGtsOGJnMiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/WmtTa52BN4zTdDdyV7/giphy.gif';
    const videoUrl = embedUrl;

    const activeEpisodes = currentServer?.episodes || [];
    const currentEpisodeIndex = activeEpisodes.findIndex((ep: any) => ep.id === activeEpisodeId);
    const hasPrevEpisode = currentEpisodeIndex > 0;
    const hasNextEpisode = currentEpisodeIndex !== -1 && currentEpisodeIndex < activeEpisodes.length - 1;

    const handlePrevEpisode = () => {
        if (hasPrevEpisode) {
            const prevEp = activeEpisodes[currentEpisodeIndex - 1];
            setActiveEpisodeId(prevEp.id);
            const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug}?server=${activeServerId}&episode=${prevEp.id}`;
            window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    };

    const handleNextEpisode = () => {
        if (hasNextEpisode) {
            const nextEp = activeEpisodes[currentEpisodeIndex + 1];
            setActiveEpisodeId(nextEp.id);
            const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug}?server=${activeServerId}&episode=${nextEp.id}`;
            window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    };

    const handleEpisodeSelect = (epId: string) => {
        setActiveEpisodeId(epId);
        const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug}?server=${activeServerId}&episode=${epId}`;
        window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
    };

    // Auto-scroll to player on mount with robust handling
    useEffect(() => {
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }

        let attempts = 0;
        const interval = setInterval(() => {
            if (playerRef.current) {
                // Once the player is rendered, scroll to it smoothly
                playerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
                clearInterval(interval);
            } else if (attempts > 20) {
                // Stop trying after 2 seconds (100ms * 20)
                clearInterval(interval);
            }
            attempts++;
        }, 100);

        return () => {
            clearInterval(interval);
            // Restore default behavior on unmount
            if ('scrollRestoration' in window.history) {
                window.history.scrollRestoration = 'auto';
            }
        };
    }, [movie?.id, videoUrl]);

    // Track watch history
    useEffect(() => {
        const trackHistory = async () => {
            // Nothing plays while the source is unavailable: keep the episode saved earlier.
            if (isAuthenticated && movie?.id && exclusiveSourceId !== UNAVAILABLE_SOURCE) {
                try {
                    // Send movie data to ensure it exists in database
                    const movieData = {
                        externalId: getWatchUrlId(movie) || movie.slug || movie.id,
                        title: movie.title || 'Unknown Movie',
                        originalTitle: movie.originalTitle,
                        posterUrl: movie.posterUrl,
                        backdropUrl: movie.backdropUrl,
                        mediaType: movie.mediaType || 'movie',
                        description: movie.description,
                        releaseDate: movie.releaseDate,
                        rating: movie.rating,
                        genres: movie.genres || [],
                    };

                    await apiClient.addWatchHistory(
                        movie.id, // Use consistent database UUID instead of slug-based URL ID
                        episodeNumber,
                        movieData,
                        currentServerId, // Technical ID for serverName
                        getServerShortLabel(currentServer?.name) // Friendly name for serverDisplayName
                    );
                } catch (err) {
                    console.error('❌ Failed to track watch history:', err);
                }
            }
        };

        trackHistory();
    }, [isAuthenticated, movie?.id, episodeNumber, user, exclusiveSourceId]);



    const handleAddToList = () => {
        requireAuth(() => {
            toast.success('Đã thêm vào danh sách của bạn!');
        }, 'Vui lòng đăng nhập để lưu phim vào danh sách');
    };

    const handleSubmitComment = (text: string) => {
        toast.success('Bình luận đã được đăng!');
    };

    if (!isMounted) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-zinc-500 animate-spin" />
            </div>
        );
    }

    return (
        <>
            {/* Mobile Layout */}
            {!isDesktop && (
                <div className="block lg:hidden">
                    <MobileWatchLayout
                        movie={movie}
                        seasons={seasons}
                        currentServerId={activeServerId}
                        currentEpisodeId={activeEpisodeId}
                        currentEpisodeExternalId={currentEpisodeId}
                        videoUrl={videoUrl}
                        m3u8Url={m3u8Url}
                        exclusive={exclusive}
                        embedUrl={embedUrl}
                        dbSubtitles={dbSubtitles}
                    />
                </div>
            )}

            {/* Desktop Layout */}
            {isDesktop && (
                <div className="hidden lg:block min-h-screen bg-[#0a0a0a] pt-16">

                {/* Video Player Section */}
                <div className="relative bg-[#0a0a0a] pb-8 pt-4">
                    <div ref={playerRef} className="w-full flex flex-col items-center scroll-mt-28">
                        {/* Title removed per user request */}

                        <div className="w-full">
                            {/* Curved Video Player */}
                            <CurvedVideoPlayer
                                m3u8Url={isDesktop ? m3u8Url : ''}
                                exclusive={exclusive}
                                embedUrl={isDesktop ? embedUrl : ''}
                                title={movie.title}
                                episodeName={episodeName}
                                episodes={activeEpisodes}
                                moviePosterUrl={movie.posterUrl}
                                onEpisodeSelect={handleEpisodeSelect}
                                posterUrl={movie.backdropUrl || movie.posterUrl}
                                movieId={movie.id}
                                episodeId={activeEpisodeId}
                                hasPrevEpisode={hasPrevEpisode}
                                hasNextEpisode={hasNextEpisode}
                                onPrevEpisode={handlePrevEpisode}
                                onNextEpisode={handleNextEpisode}
                                logoUrl={movie.logoUrl}
                                genres={movie.genres}
                                originalTitle={movie.originalTitle}
                                description={movie.description}
                                serverName={activeServerId}
                                serverDisplayName={getServerShortLabel(currentServer?.name)}
                                servers={seasons.map((s: any) => ({ id: s.id, name: s.name }))}
                                onFullscreenChange={setIsFullscreen}
                                mediaType={movie.mediaType}
                                releaseYear={new Date(movie.releaseDate).getFullYear()}
                                movieDuration={movie.duration}
                                rating={movie.rating}
                                dbSubtitles={dbSubtitles}
                                onServerSelect={(sId) => {
                                    const currentEpisode = activeEpisodes.find((ep: any) => ep.id === activeEpisodeIdRef.current);
                                    const currentEpNum = currentEpisode?.number;

                                    setActiveServerId(sId);
                                    const newSeason = seasons.find((s: any) => s.id === sId);
                                    
                                    // Try to match the same episode number on the new server
                                    const matchingEp = newSeason?.episodes?.find((ep: any) => ep.number === currentEpNum);
                                    const firstEpId = newSeason?.episodes?.[0]?.id || '';
                                    const targetEpId = matchingEp?.id || firstEpId;
                                    
                                    const srvId = newSeason?.id || sId;
                                    if (targetEpId) {
                                        setActiveEpisodeId(targetEpId);
                                        activeEpisodeIdRef.current = targetEpId;
                                        // Save watch history for the new server
                                        const srvName = newSeason?.name || '';
                                        watchHistoryService.addWatchHistory(movie.id, currentEpNum, movie, srvId, getServerShortLabel(srvName))
                                            .catch(err => console.warn('[WatchPageClient] Failed to save watch history:', err));
                                    } else {
                                        console.warn('[WatchPageClient] No episodes found for server:', sId);
                                    }
                                    const newUrl = `/watch/${getWatchUrlId(movie)}?server=${srvId}${targetEpId ? `&episode=${targetEpId}` : ''}`;
                                    window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
                                }}
                            >
                                {/* Episode Tabs - Perfectly aligned below video */}
                                <EpisodeTabs
                                    movieId={movie.id}
                                    externalId={movie.externalId}
                                    slug={movie.slug}
                                    provider={movie.provider}
                                    seasons={seasons}
                                    currentSeasonId={activeServerId}
                                    currentEpisodeId={activeEpisodeId}
                                    backdropUrl={movie.backdropUrl || movie.posterUrl}
                                    onEpisodeSelect={handleEpisodeSelect}
                                    onSeasonSelect={(sId) => {
                                        const newSeason = seasons.find(s => s.id === sId);
                                        const srvId = newSeason?.id || sId;
                                        setActiveServerId(srvId);
                                        const firstEpId = newSeason?.episodes?.[0]?.id || '';
                                        if (firstEpId) {
                                            setActiveEpisodeId(firstEpId);
                                        }
                                        const newUrl = `/watch/${getWatchUrlId(movie)}?server=${srvId}${firstEpId ? `&episode=${firstEpId}` : ''}`;
                                        window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
                                    }}
                                />
                            </CurvedVideoPlayer>
                        </div>
                    </div>
                </div>

                {/* Movie Info and Content */}
                <div className="w-full flex justify-center px-4 md:px-12">
                    <div className="w-full py-6">
                        <div className="mb-6">
                            <div className="flex gap-6 mb-4">
                                <div className="hidden lg:block flex-shrink-0 w-48">
                                    <img src={movie.posterUrl} alt={movie.title} className="w-full rounded-lg shadow-lg" />
                                </div>

                                <div className="flex-1">
                                    <div className="mb-2">
                                        <NavigationLink
                                            href={`/movies/${getWatchUrlId(movie) || movie.slug}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-xs font-medium text-gray-300 hover:text-white transition-colors"
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                            <span>Thông tin phim</span>
                                        </NavigationLink>
                                    </div>
                                    {movie.isExclusive && <ExclusiveHeading />}
                                    <h1 className="text-2xl lg:text-3xl font-black text-white mb-2">{movie.title}</h1>
                                    {movie.originalTitle && movie.originalTitle !== movie.title && (
                                        <p className="text-gray-400 text-sm mb-3">{movie.originalTitle}</p>
                                    )}

                                    <MovieMetaBadges
                                        rating={movie.rating}
                                        releaseDate={movie.releaseDate}
                                        duration={movie.duration}
                                        quality={movie.quality || 'HD'}
                                        isBilingual={movie.isBilingual}
                                        isExclusive={movie.isExclusive}
                                        info={movie.info}
                                        className="mb-4"
                                    />

                                    {movie.isExclusive ? <FilmInfoLines info={movie.info} genres={movie.genres} /> : <GenreTags genres={movie.genres} />}

                                    <div className="mt-4 mb-4">
                                        <MovieStatusBadge status={movie.status} episodeCurrent={movie.episodeCurrent} className={movie.isExclusive ? '!bg-none !p-0' : ''} />
                                    </div>

                                    {movie.description && (
                                        <ExpandableText
                                            content={movie.description}
                                            className="mb-4 lg:w-1/2"
                                        />
                                    )}
                                </div>

                                <div className="flex-shrink-0 flex flex-col items-end gap-4">
                                    <div className="flex gap-2">

                                        {user && (
                                            <div className="hidden">
                                                <RoomCreationModal
                                                    movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                                                    movieTitle={movie.title}
                                                    posterUrl={movie.posterUrl}
                                                    backdropUrl={movie.backdropUrl}
                                                    duration={movie.duration}
                                                    episodeNumber={episodeNumber}
                                                    serverIndex={roomServerIndex}
                                                    trigger={<button id="open-room-creation" />}
                                                />
                                            </div>
                                        )}

                                        {canWatchTogether && <PhePhimTooltip text="Xem chung cùng bạn bè" widthClass="w-max whitespace-nowrap">
                                            {user ? (
                                                <RoomCreationModal
                                                    movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                                                    movieTitle={movie.title}
                                                    posterUrl={movie.posterUrl}
                                                    backdropUrl={movie.backdropUrl}
                                                    duration={movie.duration}
                                                    episodeNumber={episodeNumber}
                                                    serverIndex={roomServerIndex}
                                                    trigger={
                                                        <button className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all">
                                                            <WatchTogetherIcon size={24} />
                                                        </button>
                                                    }
                                                />
                                            ) : (
                                                <button
                                                    onClick={() => toast.error('Vui lòng đăng nhập để tạo phòng xem chung')}
                                                    className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
                                                >
                                                    <WatchTogetherIcon size={24} />
                                                </button>
                                            )}
                                        </PhePhimTooltip>}

                                        <PhePhimTooltip text={isFavorite ? "Bỏ yêu thích" : "Yêu thích"} widthClass="w-max whitespace-nowrap">
                                            <button
                                                onClick={handleToggleFavorite}
                                                disabled={isLoadingFavorite}
                                                className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${isFavorite
                                                    ? 'border-white bg-white/10 text-white hover:bg-white/20'
                                                    : 'border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white'
                                                    }`}
                                            >
                                                {isLoadingFavorite
                                                    ? <Loader2 className="w-5 h-5 animate-spin" />
                                                    : isFavorite
                                                        ? <Check className="w-5 h-5" />
                                                        : <Heart className="w-5 h-5" />
                                                }
                                            </button>
                                        </PhePhimTooltip>

                                        <PhePhimTooltip text="Thêm vào danh sách xem" widthClass="w-max whitespace-nowrap">
                                            <AddToWatchlistButton movie={movie} variant="watch-page" />
                                        </PhePhimTooltip>

                                        <PhePhimTooltip text="Báo lỗi phim" widthClass="w-max whitespace-nowrap">
                                            <ReportMovieModal 
                                                movieId={movie.id}
                                                movieTitle={movie.title}
                                                episodeId={activeEpisodeId}
                                            />
                                        </PhePhimTooltip>
                                    </div>

                                    {/* Reaction Selector */}
                                    <MovieReactionSelector
                                        movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                                        movieTitle={movie.title}
                                        moviePoster={movie.posterUrl}
                                        movieBackdrop={movie.backdropUrl}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Comments and Sidebar */}
                        <div className="border-t border-white/10 pt-6">
                            <div className="flex flex-col lg:flex-row gap-8">
                                <div id="comments-section" className="flex-1 min-w-0">
                                    {collectionPromise && (
                                        <ErrorBoundary fallback={null}>
                                            <Suspense fallback={<div className="h-48 bg-white/5 rounded-xl animate-pulse mb-8" />}>
                                                <MovieCollectionSuspended promise={collectionPromise} activeMovieId={movie.id} />
                                            </Suspense>
                                        </ErrorBoundary>
                                    )}
                                    <CommentSection movieId={getWatchUrlId(movie) || movie.slug} />
                                </div>

                                <div className="w-full lg:w-80 flex-shrink-0 lg:pl-8 lg:border-l lg:border-white/10">
                                    <TopWeeklyMoviesSidebar movies={topWeeklyMovies} title="Bảng xếp hạng Top 10" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </>
    );
}

import { ErrorBoundary, MovieRow } from '@/shared/components/ui';
import { Suspense, use } from 'react';

function MovieCollectionSuspended({ promise, activeMovieId }: { promise: Promise<any | null>, activeMovieId?: string }) {
    const collection = use(promise);
    if (!collection || !collection.movies || collection.movies.length <= 1) return null;
    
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
        <div className="-mt-6 mb-8 relative overflow-hidden rounded-b-xl border-b border-white/10 bg-black/40">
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
