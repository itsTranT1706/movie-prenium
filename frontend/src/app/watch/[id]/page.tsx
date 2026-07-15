import { serverApi } from '@/shared/lib/api/server';
import { WatchPageClient } from '@/features/watch';
import { SplashIntro } from '@/features/home/components/splash-intro';
import { notFound } from 'next/navigation';
import { isNumericId, parseWatchUrlId } from '@/shared/lib/utils/movie-url';

// Disable static generation for this dynamic page
// Remove dynamic export - using Suspense instead
export const dynamic = 'force-dynamic';

export default async function WatchPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ server?: string; episode?: string }>;
}) {
    const { id } = await params;
    const { server, episode } = await searchParams;
    let movie: any = null;

    // Block bare numeric TMDB IDs from accessing the watch page directly
    if (isNumericId(id)) {
        notFound();
    }

    const slug = parseWatchUrlId(id);

    try {
        // Fetch using the parsed slug
        movie = await serverApi.getMovieDetails(slug);
    } catch (error) {
        console.error('Failed to fetch movie details:', error);
    }

    if (!movie) {
        notFound();
    }

    // Build servers and episodes from movie sources data
    // Each source represents a different streaming server (VIP #1, VIP #2, etc.)
    const seasons = [];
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

    // Fallback if no sources
    if (seasons.length === 0) {
        seasons.push({
            id: 'server1',
            number: 1,
            name: 'Server 1',
            episodes: [{ 
                id: 'e1', 
                number: 1, 
                title: movie.title || 'Tập 1'
            }],
        });
    }

    // Validation: ensure the requested server exists, or default to the first one
    const requestedServerId = server || 'server1';
    const serverExists = seasons.some(s => s.id === requestedServerId);
    const finalServerId = serverExists ? requestedServerId : seasons[0].id;

    // Validation: ensure the requested episode exists within the selected server
    const selectedServer = seasons.find(s => s.id === finalServerId);
    const requestedEpisodeId = episode || 'e1';
    const episodeExists = selectedServer?.episodes.some(ep => ep.id === requestedEpisodeId);
    const finalEpisodeId = episodeExists ? requestedEpisodeId : (selectedServer?.episodes[0]?.id || 'e1');

    // Sample comments
    const comments = [
        { id: '1', user: 'Alex Chen', avatar: 'AC', text: 'Phim hay quá!', time: '2 giờ trước' },
        { id: '2', user: 'Sarah Miller', avatar: 'SM', text: 'Cảnh quay đẹp tuyệt vời.', time: '5 giờ trước' },
    ];

    // Fetch top weekly movies from curated TOP10 list
    let topWeeklyMovies: any[] = [];
    try {
        const { movies: curatedMovies } = await serverApi.getCuratedMovies('TOP10');
        
        console.log(`[WatchPage] Fetching TOP10 list. Found ${curatedMovies?.length || 0} movies.`);
        
        if (curatedMovies && curatedMovies.length > 0) {
            topWeeklyMovies = curatedMovies.slice(0, 6).map((cm) => {
                const m = cm.movie || {} as any;
                return {
                    id: m.id || cm.id,
                    externalId: cm.externalId,
                    slug: m.slug,
                    provider: m.provider || 'kkphim',
                    title: m.title || '',
                    subtitle: m.originalTitle,
                    posterUrl: m.posterUrl,
                    quality: m.quality || 'HD',
                    year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : 2024,
                };
            });
        }
    } catch (error) {
        console.error('[WatchPage] Error fetching curated TOP10:', error);
    }

    const collectionPromise = serverApi.getMovieCollection(movie.id)
        .catch(err => {
            console.error('[WatchPage] Failed to fetch collection:', err);
            return null;
        });

    return (
        <SplashIntro>
            <WatchPageClient
                movie={movie}
                seasons={seasons}
                comments={comments}
                topWeeklyMovies={topWeeklyMovies}
                currentServerId={finalServerId}
                currentEpisodeId={finalEpisodeId}
                collectionPromise={collectionPromise}
            />
        </SplashIntro>
    );
}
