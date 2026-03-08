import { serverApi } from '@/shared/lib/api/server';
import TheaterMoviesSection, { TheaterMovie } from './theater-movies-section';

/**
 * Server Component Wrapper for Theater Movies Section
 * Fetches data on server for better SEO and performance
 */
export default async function TheaterMoviesWrapper() {
    let movies: TheaterMovie[] = [];

    try {
        // Get popular movies (page 1)
        const popularMovies = await serverApi.getPopularMovies(1);

        // Take first 5 movies
        const topMovies = popularMovies.slice(0, 5);

        // Map movies directly as getPopularMovies now includes all necessary details
        movies = topMovies.map((movie: any) => ({
            id: movie.externalId || movie.id,
            title: movie.title,
            subtitle: movie.originalTitle !== movie.title ? movie.originalTitle : undefined,
            backdropUrl: movie.backdropUrl,
            trailerUrl: movie.trailerUrl,
            posterUrl: movie.posterUrl || '',
            year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
            duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
            rating: movie.rating,
            genres: movie.genres,
        }));

        // Server-side logging
        // console.log('[Server] Theater movies loaded:', moviesWithDetails.map(m => ({
        //     title: m.title,
        //     hasTrailer: !!m.trailerUrl,
        //     hasBackdrop: !!m.backdropUrl,
        //     trailerUrl: m.trailerUrl,
        // })));
    } catch (error) {
        console.error('[Server] Failed to fetch theater movies:', error);
    }

    return <TheaterMoviesSection movies={movies} />;
}
