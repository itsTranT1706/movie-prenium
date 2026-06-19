'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Plus, Star, Calendar, Clock, Users, Loader2, Check } from 'lucide-react';
import { NavigationLink, ExpandableText, MovieMetaBadges, GenreTags, AddToWatchlistButton, PhePhimTooltip } from '@/shared/components/ui';
import { WatchTogetherIcon } from '@/shared/components/icons';
import { toast } from 'sonner';
import { RoomCreationModal } from '@/features/watch-together/components/room-creation-modal';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { CommentSection } from '@/features/comments';
import { EpisodeSelector } from './episode-selector';
import { CurvedVideoPlayer } from './curved-video-player';
import { EpisodeTabs } from './episode-tabs';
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
    comments: any[];
    topWeeklyMovies: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
}

export function WatchPageClient({
    movie,
    seasons,
    comments,
    topWeeklyMovies,
    currentServerId = 'server1',
    currentEpisodeId = 'e1'
}: WatchPageClientProps) {

    // Helper to format server name for display
    const formatServerName = (name?: string): string | undefined => {
        if (!name) return undefined;
        const lowerName = name.toLowerCase();

        if (lowerName.includes('vietsub') || lowerName.includes('viet sub')) return 'Vietsub';
        if (lowerName.includes('thuyết minh') || lowerName.includes('thuyet minh')) return 'Thuyết minh';
        if (lowerName.includes('lồng tiếng') || lowerName.includes('long tieng')) return 'Lồng tiếng';
        if (lowerName.includes('engsub') || lowerName.includes('eng sub')) return 'Engsub';
        if (lowerName.includes('raw')) return 'Raw';

        // Try to extract text in parentheses
        const parenMatch = name.match(/\(([^)]+)\)/);
        if (parenMatch) return parenMatch[1];

        return name;
    };
    const router = useRouter();
    const { user, isAuthenticated } = useAuth();
    const requireAuth = useRequireAuth();
    const playerRef = useRef<HTMLDivElement>(null);
    const isDesktop = useMediaQuery('(min-width: 1024px)');
    const [isMounted, setIsMounted] = useState(false);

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
    
    useEffect(() => {
        setActiveServerId(currentServerId);
        setActiveEpisodeId(currentEpisodeId);
        activeEpisodeIdRef.current = activeEpisodeId;
    }, [currentServerId, currentEpisodeId]);

    // Find the current server and episode
    const currentServer = seasons.find(s => s.id === activeServerId) || seasons[0];
    const currentEpisode = currentServer?.episodes.find((ep: any) => ep.id === activeEpisodeId);
    const episodeNumber = currentEpisode ? currentEpisode.number : 1;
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
    const m3u8Url = episodeData?.streamUrl || movie.sources?.[sourceIndex]?.episodes?.[0]?.streamUrl || '';
    const embedUrl = episodeData?.embedUrl || movie.sources?.[sourceIndex]?.episodes?.[0]?.embedUrl || 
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
            const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug || movie.id}?server=${activeServerId}&episode=${prevEp.id}`;
            window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    };

    const handleNextEpisode = () => {
        if (hasNextEpisode) {
            const nextEp = activeEpisodes[currentEpisodeIndex + 1];
            setActiveEpisodeId(nextEp.id);
            const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug || movie.id}?server=${activeServerId}&episode=${nextEp.id}`;
            window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    };

    const handleEpisodeSelect = (epId: string) => {
        setActiveEpisodeId(epId);
        const newUrl = `/watch/${getWatchUrlId(movie) || movie.slug || movie.id}?server=${activeServerId}&episode=${epId}`;
        window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
    };

    // Auto-scroll to player on mount with robust handling
    useEffect(() => {
        // Disable browser scroll restoration to ensure we can control initial scroll
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }

        const scrollToPlayer = (attempts = 0) => {
            if (playerRef.current) {
                const element = playerRef.current;
                // Calculate accurate position
                // We use offsetTop + parent offsets or getBoundingClientRect + scrollY
                // Goal: Center the element in viewport
                // Target ScrollY = AbsoluteTop - (ViewportHeight - ElementHeight) / 2

                const elementRect = element.getBoundingClientRect();
                const absoluteElementTop = elementRect.top + window.scrollY;
                const elementHeight = elementRect.height;
                const viewportHeight = window.innerHeight;

                // Calculate position to center the player in the viewport
                // Goal: elementTop = (viewportHeight - elementHeight) / 2
                // ScrollY = absoluteElementTop - (viewportHeight - elementHeight) / 2
                let targetPosition = absoluteElementTop - (viewportHeight - elementHeight) / 2;

                // Ensure we don't scroll past the top (if element is larger than viewport or very close to top)
                // Also respect the header offset so we don't hide the player under the header if centering puts it too high
                const headerOffset = 80;
                if (targetPosition < absoluteElementTop - headerOffset) {
                    targetPosition = absoluteElementTop - headerOffset;
                }

                // Check distance and scroll
                if (Math.abs(window.scrollY - targetPosition) > 5) { // lowered threshold
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }

                // Retry a few times to ensure layout stability (e.g. images loading)
                if (attempts < 5) {
                    setTimeout(() => scrollToPlayer(attempts + 1), 300 + (attempts * 100));
                }
            }
        };

        // Initial attempt - wait a bit longer for layout
        const timer = setTimeout(() => scrollToPlayer(), 300);

        return () => {
            clearTimeout(timer);
            // Restore default behavior on unmount
            if ('scrollRestoration' in window.history) {
                window.history.scrollRestoration = 'auto';
            }
        };
    }, [movie?.id, videoUrl]);

    // Track watch history
    useEffect(() => {
        const trackHistory = async () => {
            if (isAuthenticated && movie?.id) {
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
                        formatServerName(currentServer?.name) // Friendly name for serverDisplayName
                    );
                } catch (err) {
                    console.error('❌ Failed to track watch history:', err);
                }
            }
        };

        trackHistory();
    }, [isAuthenticated, movie?.id, episodeNumber, user]);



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
                        videoUrl={videoUrl}
                        m3u8Url={m3u8Url}
                        embedUrl={embedUrl}
                    />
                </div>
            )}

            {/* Desktop Layout */}
            {isDesktop && (
                <div className="hidden lg:block min-h-screen bg-[#0a0a0a] pt-16">

                {/* Video Player Section */}
                <div className="relative bg-[#0a0a0a] pb-8 pt-4">
                    <div ref={playerRef} className="w-full flex flex-col items-center scroll-mt-28">
                        <div className="w-full px-4 md:px-12">
                            <div className="mb-3">
                                <h1 className="text-white text-lg font-semibold">{movie.title}</h1>
                                {movie.originalTitle && movie.originalTitle !== movie.title && (
                                    <p className="text-gray-400 text-sm">{movie.originalTitle}</p>
                                )}
                            </div>
                        </div>

                        <div className="w-full">
                            {/* Curved Video Player */}
                            <CurvedVideoPlayer
                                m3u8Url={isDesktop ? m3u8Url : ''}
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
                                   serverName={activeServerId}
                                   serverDisplayName={formatServerName(currentServer?.name)}
                                   servers={seasons.map((s: any) => ({ id: s.id, name: s.name }))}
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
                                         watchHistoryService.addWatchHistory(movie.id, currentEpNum, movie, srvId, formatServerName(srvName))
                                             .catch(err => console.warn('[WatchPageClient] Failed to save watch history:', err));
                                    } else {
                                        console.warn('[WatchPageClient] No episodes found for server:', sId);
                                    }
                                    const newUrl = `/watch/${getWatchUrlId(movie)}?server=${srvId}${targetEpId ? `&episode=${targetEpId}` : ''}`;
                                    window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
                                }}
                            />

                            {/* Episode Tabs - Overlapping the video */}
                            <EpisodeTabs
                                movieId={movie.id}
                                externalId={movie.externalId}
                                slug={movie.slug}
                                provider={movie.provider}
                                seasons={seasons}
                                currentSeasonId={activeServerId}
                                currentEpisodeId={activeEpisodeId}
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
                        </div>
                    </div>
                </div>

                {/* Movie Info and Content */}
                <div className="w-full flex justify-center px-4 md:px-12">
                    <div className="w-full py-6">
                        <div className="mb-6">
                            <div className="flex gap-6 mb-4">
                                <div className="hidden lg:block flex-shrink-0 w-32">
                                    <img src={movie.posterUrl} alt={movie.title} className="w-full rounded" />
                                </div>

                                <div className="flex-1">
                                    <div className="mb-2">
                                        <NavigationLink
                                            href={`/movies/${getWatchUrlId(movie) || movie.slug || movie.id}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-xs font-medium text-gray-300 hover:text-white transition-colors"
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                            <span>Thông tin phim</span>
                                        </NavigationLink>
                                    </div>
                                    <h1 className="text-2xl lg:text-3xl font-black text-white mb-2">{movie.title}</h1>
                                    {movie.originalTitle && movie.originalTitle !== movie.title && (
                                        <p className="text-gray-400 text-sm mb-3">{movie.originalTitle}</p>
                                    )}

                                    <MovieMetaBadges
                                        rating={movie.rating}
                                        releaseDate={movie.releaseDate}
                                        duration={movie.duration}
                                        quality={movie.quality || 'HD'}
                                        className="mb-4"
                                    />

                                    <GenreTags genres={movie.genres} />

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
                                                    serverIndex={sourceIndex}
                                                    trigger={<button id="open-room-creation" />}
                                                />
                                            </div>
                                        )}

                                        <PhePhimTooltip text="Xem chung cùng bạn bè" widthClass="w-max whitespace-nowrap">
                                            {user ? (
                                                <RoomCreationModal
                                                    movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                                                    movieTitle={movie.title}
                                                    posterUrl={movie.posterUrl}
                                                    backdropUrl={movie.backdropUrl}
                                                    duration={movie.duration}
                                                    episodeNumber={episodeNumber}
                                                    serverIndex={sourceIndex}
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
                                        </PhePhimTooltip>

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
                                <div className="flex-1 min-w-0">
                                    <CommentSection movieId={getWatchUrlId(movie) || movie.slug || movie.id} />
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
