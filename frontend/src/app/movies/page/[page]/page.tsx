import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
const MoviesUnifiedPage = MoviesFilterPage;
import { serverApi } from '@/shared/lib/api/server';
import { notFound } from 'next/navigation';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

export default async function MoviesPaginationPage({ params }: { params: Promise<{ page: string }> }) {
    const { page: pageStr } = await params;
    const page = parseInt(pageStr);
    
    if (isNaN(page) || page < 1) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        page,
        limit: 18,
    });

    const movies = movieData.map((movie) => ({
        id: movie.id,
        externalId: movie.externalId,
        slug: movie.slug,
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
        isExclusive: movie.isExclusive,
        info: movie.info,
    }));

    return (
        <MoviesUnifiedPage
            initialMovies={movies as any}
            initialPage={page}
            initialTotalPages={initialTotalPages}
            initialTotal={initialTotal}
            pageTitle="Phim Mới Cập Nhật"
            baseUrl="/movies"
            spotlightColor="orange"
            initialFilters={{}}
            useRoutePagination={true}
        />
    );
}
