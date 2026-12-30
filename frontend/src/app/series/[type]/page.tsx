import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

interface SeriesPageProps {
    params: Promise<{ type: string }>;
}

const SERIES_NAMES: Record<string, string> = {
    'phim-bo': 'Phim Bộ',
    'phim-le': 'Phim Lẻ',
    'tv-shows': 'TV Shows',
    'hoat-hinh': 'Hoạt Hình',
    'phim-chieu-rap': 'Phim Chiếu Rạp'
};

export default async function SeriesTypeRootPage({ params }: SeriesPageProps) {
    const { type } = await params;

    // Validate type slug
    if (!SERIES_NAMES[type]) {
        notFound();
    }

    const limit = 18;
    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        type: type,
        page: 1,
        limit,
    });

    const movies = movieData.map((movie: any) => ({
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
            pageTitle={SERIES_NAMES[type]}
            baseUrl={`/series/${type}`}
            initialFilters={{
                type: type,
            }}
            useRoutePagination={true}
        />
    );
}

export async function generateMetadata({ params }: SeriesPageProps) {
    const { type } = await params;
    const typeName = SERIES_NAMES[type] || type;

    return {
        title: `${typeName} - Movie Streaming`,
        description: `Xem ${typeName} mới nhất, chất lượng cao, vietsub nhanh nhất`,
    };
}
