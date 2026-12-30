import { serverApi } from '@/shared/lib/api/server';
import TheaterMoviesSection, { TheaterMovie } from './theater-movies-section';
import { ageLabel } from '@/shared/lib/film-info';

/**
 * Server Component Wrapper for Theater Movies Section
 * Fetches data on server for better SEO and performance
 */
export default async function TheaterMoviesWrapper() {
    let movies: TheaterMovie[] = [];

    try {
        // Fetch curated theater movies from our database
        const { movies: curatedMovies } = await serverApi.getCuratedMovies('THEATER');

        // Map curated movies to the format expected by the section
        movies = curatedMovies.map((cm) => {
            const m = cm.movie || {} as any;
            return {
                id: m.id || cm.id,
                externalId: cm.externalId || undefined,
                slug: m.slug,
                title: m.title || '',
                subtitle: m.originalTitle !== m.title ? m.originalTitle : undefined,
                backdropUrl: m.backdropUrl || '',
                trailerUrl: m.trailerUrl || '',
                posterUrl: m.posterUrl || '',
                year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : new Date().getFullYear(),
                duration: m.duration ? `${Math.floor(m.duration / 60)}h ${m.duration % 60}m` : undefined,
                rating: m.rating || 0,
                genres: m.genres || [],
                ageRating: ageLabel({ ...m, ageRating: cm.ageRating }),
                isExclusive: m.isExclusive,
                info: m.info,
            };
        });
    } catch (error) {
        console.error('[Server] Failed to fetch curated theater movies:', error);
    }

    return <TheaterMoviesSection movies={movies} />;
}
