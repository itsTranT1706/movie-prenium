import { serverApi } from '@/shared/lib/api/server';
import TheaterMoviesSection, { TheaterMovie } from './theater-movies-section';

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
        movies = curatedMovies.map((movie) => ({
            id: movie.id,
            externalId: movie.externalId,
            slug: movie.slug,
            title: movie.title,
            subtitle: movie.originalTitle !== movie.title ? movie.originalTitle : undefined,
            backdropUrl: movie.backdropUrl || '',
            trailerUrl: movie.trailerUrl || '',
            posterUrl: movie.posterUrl || '',
            year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
            duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
            rating: movie.rating || 0,
            genres: movie.genres || [],
            ageRating: movie.ageRating || undefined,
        }));
    } catch (error) {
        console.error('[Server] Failed to fetch curated theater movies:', error);
    }

    return <TheaterMoviesSection movies={movies} />;
}
