import Link from 'next/link';
import { Play, Plus, Star, Clock, Calendar, ArrowLeft } from 'lucide-react';
import { MovieRow, MovieDetailClient } from '@/features/movies';
import { EpisodeSelector } from '@/features/watch';
import { CommentSection } from '@/features/comments';
import { serverApi } from '@/shared/lib/api/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { isNumericId } from '@/shared/lib/utils/movie-url';

// Sử dụng ISR (Incremental Static Regeneration)
// Cache trang trong 1 giờ (3600 giây), sau đó tự động revalidate ở background khi có request mới
export const revalidate = 3600;

/** Plain text for link previews: the API description is HTML and can be long. */
function previewText(html: unknown, max = 160): string {
    const text = String(html ?? '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * Per-movie title, description and image so a shared link (Zalo, Messenger, Facebook) previews this movie
 * instead of the generic site card. The movie request is the same one the page makes, so Next dedupes it.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    if (isNumericId(id)) return {};
    const movie: any = await serverApi.getMovieDetails(id).catch(() => null);
    if (!movie) return {};

    const year = movie.year || (movie.releaseDate ? String(movie.releaseDate).slice(0, 4) : '');
    const title = `${movie.title}${year ? ` (${year})` : ''} - PhePhim`;
    const description =
        previewText(movie.description) ||
        `Xem ${movie.title}${movie.originalTitle ? ` (${movie.originalTitle})` : ''} miễn phí trên PhePhim.`;
    // Landscape art fits the 1.91:1 preview card; fall back to the poster.
    const image = movie.backdropUrl || movie.posterUrl;
    const path = `/movies/${movie.slug || id}`;

    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: {
            title,
            description,
            url: path,
            siteName: 'PhePhim',
            type: 'video.movie',
            locale: 'vi_VN',
            ...(image ? { images: [{ url: image, alt: movie.title }] } : {}),
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            ...(image ? { images: [image] } : {}),
        },
    };
}

export default async function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    // Block bare numeric TMDB IDs - enforce slug-based convention
    if (isNumericId(id)) {
        notFound();
    }

    let movie: any = null;

    console.log('[MovieDetailPage] Fetching movie details with ID:', id);

    try {
        // ONLY fetch core movie details synchronously
        movie = await serverApi.getMovieDetails(id);
        
        console.log('[MovieDetailPage] Movie result:', {
            found: !!movie,
            title: movie?.title,
            hasDescription: !!movie?.description,
            hasSources: !!movie?.sources?.length
        });
    } catch (error) {
        console.error('[MovieDetailPage] Unexpected error fetching movie:', error);
    }

    if (!movie) {
        console.error('[MovieDetailPage] Movie not found, redirecting to 404. ID:', id);
        notFound();
    }

    // Build servers and episodes from movie sources data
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

    // Sample comments data
    const comments = [
        { id: '1', user: 'Alex Chen', avatar: 'AC', text: 'Phim hay quá!', time: '2 giờ trước' },
        { id: '2', user: 'Sarah Miller', avatar: 'SM', text: 'Đáng xem!', time: '5 giờ trước' },
    ];

    // Create Promises for secondary data - DO NOT AWAIT them
    const castPromise = serverApi.getMovieCast(id)
        .catch(err => {
            console.error('[MovieDetailPage] Failed to fetch cast:', err);
            return [];
        });

    const similarMoviesPromise = serverApi.getCuratedMovies('TOP10', true, 6)
        .then(res => (res.movies || []).map((cm) => {
            const m = cm.movie || {} as any;
            return {
                id: m.id || cm.id,
                externalId: cm.externalId,
                slug: m.slug,
                provider: m.provider || 'kkphim',
                title: m.title || '',
                originalTitle: m.originalTitle || '',
                posterUrl: m.posterUrl,
                rating: m.rating || 0,
                year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : 2024,
                quality: m.quality || 'HD',
            };
        }))
        .catch(err => {
            console.error('Failed to fetch similar movies:', err);
            return [];
        });

    const topWeeklyMoviesPromise = serverApi.getCuratedMovies('TOP10')
        .then(res => (res.movies || []).slice(0, 6).map((cm) => {
            const m = cm.movie || {} as any;
            return {
                id: m.id || cm.id,
                externalId: cm.externalId,
                slug: m.slug,
                provider: m.provider || 'kkphim',
                title: m.title || '',
                subtitle: m.originalTitle || '',
                posterUrl: m.posterUrl,
                quality: m.quality || 'HD',
                year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : 2024,
            };
        }))
        .catch(err => {
            console.error('[MovieDetailPage] Error fetching curated TOP10:', err);
            return [];
        });

    const collectionPromise = serverApi.getMovieCollection(movie.id)
        .catch(err => {
            console.error('[MovieDetailPage] Failed to fetch collection:', err);
            return null;
        });

    return (
        <MovieDetailClient
            movie={movie}
            seasons={seasons}
            comments={comments}
            castPromise={castPromise}
            similarMoviesPromise={similarMoviesPromise}
            topWeeklyMoviesPromise={topWeeklyMoviesPromise}
            collectionPromise={collectionPromise}
        />
    );
}

