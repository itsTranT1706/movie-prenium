import Link from 'next/link';
import { Play, Plus, Star, Clock, Calendar, ArrowLeft } from 'lucide-react';
import { MovieRow, MovieDetailClient } from '@/features/movies';
import { EpisodeSelector } from '@/features/watch';
import { CommentSection } from '@/features/comments';
import { serverApi } from '@/shared/lib/api/server';
import { notFound } from 'next/navigation';
import { isNumericId } from '@/shared/lib/utils/movie-url';

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default async function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    // Block bare numeric TMDB IDs - enforce slug-based convention
    if (isNumericId(id)) {
        notFound();
    }

    let movie: any = null;
    let initialCast: any[] = [];

    console.log('[MovieDetailPage] Fetching movie with ID:', id);

    try {
        // Fetch movie details and cast data concurrently to minimize TTFB
        const [movieResult, castResult] = await Promise.all([
            serverApi.getMovieDetails(id).catch(err => {
                console.error('[MovieDetailPage] Failed to fetch movie details:', err);
                return null;
            }),
            serverApi.getMovieCast(id).catch(err => {
                console.error('[MovieDetailPage] Failed to fetch cast:', err);
                return [];
            })
        ]);

        movie = movieResult;
        initialCast = castResult || [];

        console.log('[MovieDetailPage] Movie result:', {
            found: !!movie,
            title: movie?.title,
            hasDescription: !!movie?.description,
            hasSources: !!movie?.sources?.length
        });
    } catch (error) {
        console.error('[MovieDetailPage] Unexpected error:', error);
    }

    if (!movie) {
        console.error('[MovieDetailPage] Movie not found, redirecting to 404. ID:', id);
        notFound();
    }

    // Build servers and episodes from movie sources data
    // Each source represents a different streaming server (VIP #1, VIP #2, etc.)
    const seasons: any[] = [];
    if (movie.sources && movie.sources.length > 0) {
        movie.sources.forEach((source: any, sourceIndex: number) => {
            if (source.episodes && source.episodes.length > 0) {
                seasons.push({
                    id: `server${sourceIndex + 1}`,
                    number: sourceIndex + 1,
                    name: source.serverName || `Server ${sourceIndex + 1}`,
                    episodes: source.episodes.map((ep: any) => ({
                        id: `e${ep.episodeNumber}`,
                        number: ep.episodeNumber,
                        title: ep.title || `Tập ${ep.episodeNumber}`,
                    })),
                });
            }
        });
    }

    // Fallback if no sources removed to allow empty state handling in client component

    // Sample comments data
    const comments = [
        { id: '1', user: 'Alex Chen', avatar: 'AC', text: 'Phim hay quá!', time: '2 giờ trước' },
        { id: '2', user: 'Sarah Miller', avatar: 'SM', text: 'Đáng xem!', time: '5 giờ trước' },
    ];

    // Fetch similar movies (using TOP10 curated list as a quality source)
    let similarMovies: any[] = [];
    try {
        const { movies: curatedSimilar } = await serverApi.getCuratedMovies('TOP10', true, 6);
        similarMovies = (curatedSimilar || []).map((m) => ({
            id: m.id,
            externalId: m.externalId,
            slug: m.slug,
            provider: m.provider || 'kkphim',
            title: m.title,
            originalTitle: m.originalTitle || '',
            posterUrl: m.posterUrl,
            rating: m.rating || 0,
            year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : 2024,
            quality: m.quality || 'HD',
        }));
    } catch (error) {
        console.error('Failed to fetch similar movies:', error);
    }

    // Fetch top weekly movies from curated TOP10 list
    let topWeeklyMovies: any[] = [];
    try {
        const { movies: curatedMovies } = await serverApi.getCuratedMovies('TOP10');
        console.log(`[MovieDetailPage] Curated TOP10 list found: ${curatedMovies?.length || 0} movies`);
        
        if (curatedMovies && curatedMovies.length > 0) {
            topWeeklyMovies = curatedMovies.slice(0, 6).map((m) => ({
                id: m.id,
                externalId: m.externalId,
                slug: m.slug,
                provider: m.provider || 'kkphim',
                title: m.title,
                subtitle: m.originalTitle || '',
                posterUrl: m.posterUrl,
                quality: m.quality || 'HD',
                year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : 2024,
            }));
        }
    } catch (error) {
        console.error('[MovieDetailPage] Error fetching curated TOP10:', error);
    }

    return (
        <MovieDetailClient
            movie={movie}
            seasons={seasons}
            comments={comments}
            similarMovies={similarMovies}
            topWeeklyMovies={topWeeklyMovies}
            initialCast={initialCast}
        />
    );
}
