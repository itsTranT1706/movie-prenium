'use client';

import { useEffect, useRef, useState } from 'react';
import { Heart, Plus, Star, Calendar, Clock, Users, Loader2, Check } from 'lucide-react';
import { NavigationLink, ExpandableText, MovieMetaBadges, GenreTags } from '@/shared/components/ui';
import { toast } from 'sonner';
import { RoomCreationModal } from '@/features/watch-together/components/room-creation-modal';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { CommentSection } from '@/features/comments';
import { EpisodeSelector } from './episode-selector';
import { CurvedVideoPlayer } from './curved-video-player';
import { EpisodeTabs } from './episode-tabs';
import { MovieReactionSelector } from '@/features/movies/components/movie-reaction-selector';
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

    // Find the current server and episode
    const currentServer = seasons.find(s => s.id === currentServerId) || seasons[0];
    const currentEpisode = currentServer?.episodes.find((ep: any) => ep.id === currentEpisodeId);
    const episodeNumber = currentEpisode ? currentEpisode.number : 1;

    // Get the server index (server1 -> 0, server2 -> 1, etc.)
    const serverIndex = seasons.findIndex(s => s.id === currentServerId);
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
    const videoUrl = episodeData?.embedUrl ||
        movie.sources?.[0]?.episodes?.[0]?.embedUrl ||
        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcGhidWR2ODF5bzl5M2VrMHZxZ2NseXZtcGRjYzA1NXFlcGtsOGJnMiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/WmtTa52BN4zTdDdyV7/giphy.gif';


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
                        getWatchUrlId(movie) || movie.slug || movie.id,
                        episodeNumber,
                        movieData,
                        currentServerId, // Pass server ID to ensure correct URL generation for Continue Watching
                        formatServerName(currentServer?.name) // Pass friendly display name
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
                        currentServerId={currentServerId}
                        currentEpisodeId={currentEpisodeId}
                        videoUrl={videoUrl}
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
                                videoUrl={isDesktop ? videoUrl : ''}
                                title={movie.title}
                                posterUrl={movie.backdropUrl || movie.posterUrl}
                            />

                            {/* Episode Tabs - Overlapping the video */}
                            <EpisodeTabs
                                movieId={movie.id}
                                externalId={movie.externalId}
                                slug={movie.slug}
                                provider={movie.provider}
                                seasons={seasons}
                                currentSeasonId={currentServerId}
                                currentEpisodeId={currentEpisodeId}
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
                                                    duration={movie.duration}
                                                    episodeNumber={episodeNumber}
                                                    serverIndex={sourceIndex}
                                                    trigger={<button id="open-room-creation" />}
                                                />
                                            </div>
                                        )}

                                        {user ? (
                                            <RoomCreationModal
                                                movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                                                movieTitle={movie.title}
                                                posterUrl={movie.posterUrl}
                                                duration={movie.duration}
                                                episodeNumber={episodeNumber}
                                                serverIndex={sourceIndex}
                                                trigger={
                                                    <button className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all" title="Xem cùng nhau">
                                                        <Users className="w-5 h-5" />
                                                    </button>
                                                }
                                            />
                                        ) : (
                                            <button
                                                onClick={() => toast.error('Vui lòng đăng nhập để tạo phòng xem chung')}
                                                className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
                                                title="Xem cùng nhau"
                                            >
                                                <Users className="w-5 h-5" />
                                            </button>
                                        )}

                                        <button
                                            onClick={handleToggleFavorite}
                                            disabled={isLoadingFavorite}
                                            className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${isFavorite
                                                ? 'border-white bg-white/10 text-white hover:bg-white/20'
                                                : 'border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white'
                                                }`}
                                            title={isFavorite ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
                                        >
                                            {isLoadingFavorite
                                                ? <Loader2 className="w-5 h-5 animate-spin" />
                                                : isFavorite
                                                    ? <Check className="w-5 h-5" />
                                                    : <Heart className="w-5 h-5" />
                                            }
                                        </button>
                                        <button onClick={handleAddToList} className="w-10 h-10 flex items-center justify-center border-2 border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white rounded-full transition-all" title="Thêm vào danh sách">
                                            <Plus className="w-5 h-5" />
                                        </button>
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
