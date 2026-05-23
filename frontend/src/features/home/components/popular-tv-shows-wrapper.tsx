import { MovieRow } from '@/features/movies';
import { serverApi } from '@/shared/lib/api/server';

export async function PopularTVShowsWrapper() {
    const movies = await serverApi.getPopularMovies(1, 'tv');

    if (!movies || movies.length === 0) {
        return null;
    }

    // Map to compatible movie format if needed
    const mappedMovies = movies.map(movie => ({
        ...movie,
        quality: movie.quality || 'HD',
        isNew: new Date(movie.releaseDate || '').getFullYear() === new Date().getFullYear(),
        duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
    }));

    return (
        <MovieRow
            title="Popular TV Shows"
            movies={mappedMovies.slice(0, 10)}
            href="/tv/popular"
            fluid
        />
    );
}
