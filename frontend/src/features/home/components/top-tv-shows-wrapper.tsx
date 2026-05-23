import { MovieRow } from '@/features/movies';
import { serverApi } from '@/shared/lib/api/server';

export async function TopTVShowsWrapper() {
    const movies = await serverApi.getTopRatedMovies(1, 'tv');

    if (!movies || movies.length === 0) {
        return null;
    }

    // Map to compatible movie format if needed, but serverApi should return compatible Movie type
    // Ensuring quality badge is present if missing (optional)
    const mappedMovies = movies.map(movie => ({
        ...movie,
        quality: movie.quality || 'HD',
        isNew: new Date(movie.releaseDate || '').getFullYear() === new Date().getFullYear(),
        duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
    }));

    return (
        <MovieRow
            title="Top TV Shows"
            movies={mappedMovies.slice(0, 10)}
            href="/tv/top-rated"
            fluid
        />
    );
}
