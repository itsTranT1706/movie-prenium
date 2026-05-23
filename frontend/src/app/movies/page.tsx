import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
const MoviesUnifiedPage = MoviesFilterPage;
import { serverApi } from '@/shared/lib/api/server';


// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default async function MoviesPage() {
    // Fetch newly updated movies on server
    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        page: 1,
        limit: 18
    });

    // Map to the format expected by MoviesUnifiedPage
    const movies = movieData.map((movie) => ({
        id: movie.id,
        externalId: movie.externalId,
        title: movie.title,
        posterUrl: movie.posterUrl || '',
        backdropUrl: movie.backdropUrl,
        trailerUrl: movie.trailerUrl,
        rating: movie.rating || 0,
        year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
        quality: movie.quality || 'HD',
        genres: movie.genres || [],
        duration: movie.duration,
        mediaType: movie.mediaType || 'movie',
        lang: movie.lang,
        episodeCurrent: movie.episodeCurrent,
    }));

    return (
        <MoviesUnifiedPage
            initialMovies={movies as any}
            initialTotalPages={initialTotalPages}
            initialTotal={initialTotal}
            pageTitle="Phim Mới Cập Nhật"
            baseUrl="/movies"
            spotlightColor="cyan"
        />
    );
}
