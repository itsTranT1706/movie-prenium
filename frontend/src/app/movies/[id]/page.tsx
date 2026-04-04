import Link from 'next/link';
import { Play, Plus, Star, Clock, Calendar, ArrowLeft } from 'lucide-react';
import { MovieRow, MovieDetailClient } from '@/features/movies';
import { EpisodeSelector } from '@/features/watch';
import { CommentSection } from '@/features/comments';
import { serverApi } from '@/shared/lib/api/server';
import { notFound } from 'next/navigation';

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default async function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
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

    // Fetch similar movies
    let similarMovies: any[] = [];
    try {
        const popularMovies = await serverApi.getPopularMovies(1);
        similarMovies = popularMovies.slice(0, 6).map((m) => ({
            id: m.id,
            externalId: m.externalId,
            slug: m.slug,
            provider: m.provider,
            title: m.title,
            originalTitle: m.originalTitle || m.subtitle,
            posterUrl: m.posterUrl,
            rating: m.rating,
            year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : undefined,
            quality: m.quality || 'HD',
        }));
    } catch (error) {
        console.error('Failed to fetch similar movies:', error);
    }

    // Sample top weekly movies
    const topWeeklyMovies = similarMovies.slice(0, 6).map((m, i) => ({
        id: m.id,
        externalId: m.externalId,
        slug: m.slug,
        title: m.title,
        subtitle: m.originalTitle || '',
        posterUrl: m.posterUrl,
        season: 'T13',
        episode: `${m.year || 2024}`,
        quality: m.quality || 'HD',
        year: m.year,
    }));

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
