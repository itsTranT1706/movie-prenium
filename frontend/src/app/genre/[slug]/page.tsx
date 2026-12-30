import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';
import { GENRE_NAMES } from '@/shared/constants/taxonomy-names';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

interface GenrePageProps {
    params: Promise<{ slug: string }>;
}


export default async function GenrePage({ params }: GenrePageProps) {
    const { slug } = await params;

    // Validate genre slug
    if (!GENRE_NAMES[slug]) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        genres: [slug],
        page: 1,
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
            initialPage={1}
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

export async function generateMetadata({ params }: GenrePageProps) {
    const { slug } = await params;
    const genreName = GENRE_NAMES[slug] || slug;

    return {
        title: `Phim ${genreName} - Movie Streaming`,
        description: `Xem phim ${genreName} mới nhất, chất lượng cao, vietsub nhanh nhất`,
    };
}
