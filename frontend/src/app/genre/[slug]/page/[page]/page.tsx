import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';
import { GENRE_NAMES } from '@/shared/constants/taxonomy-names';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

interface GenrePaginationPageProps {
    params: Promise<{ slug: string; page: string }>;
}


export default async function GenrePaginationPage({ params }: GenrePaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const page = parseInt(pageStr);

    // Validate genre slug and page
    if (!GENRE_NAMES[slug] || isNaN(page) || page < 1) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        genres: [slug],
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
        <MoviesFilterPage
            initialMovies={movies as any}
            initialPage={page}
            initialTotalPages={initialTotalPages}
            initialTotal={initialTotal}
            pageTitle={`Phim ${GENRE_NAMES[slug]}`}
            baseUrl={`/genre/${slug}`}
            initialFilters={{
                genres: [slug], // Pre-select genre
            }}
            spotlightColor="purple"
            useRoutePagination={true}
        />
    );
}

export async function generateMetadata({ params }: GenrePaginationPageProps) {
    const { slug, page: pageStr } = await params;
    const genreName = GENRE_NAMES[slug] || slug;

    return {
        title: `Phim ${genreName} - Trang ${pageStr} - Movie Streaming`,
        description: `Xem phim ${genreName} mới nhất, chất lượng cao, vietsub nhanh nhất (Trang ${pageStr})`,
    };
}
