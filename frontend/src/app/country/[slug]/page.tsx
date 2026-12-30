import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
import { notFound } from 'next/navigation';
import { serverApi } from '@/shared/lib/api/server';
import { COUNTRY_NAMES } from '@/shared/constants/taxonomy-names';

// Rendered per request, for PRO/ADMIN sessions only. The movie data itself is still cached (see serverFetch).
export const dynamic = 'force-dynamic';

interface CountryPageProps {
    params: Promise<{ slug: string }>;
}


export default async function CountryPage({ params }: CountryPageProps) {
    const { slug } = await params;

    // Validate country slug
    if (!COUNTRY_NAMES[slug]) {
        notFound();
    }

    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        countries: [slug],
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
            pageTitle={`Phim ${COUNTRY_NAMES[slug]}`}
            baseUrl={`/country/${slug}`}
            initialFilters={{
                countries: [slug], // Pre-select country
            }}
            useRoutePagination={true}
        />
    );
}

export async function generateMetadata({ params }: CountryPageProps) {
    const { slug } = await params;
    const countryName = COUNTRY_NAMES[slug] || slug;

    return {
        title: `Phim ${countryName} - Movie Streaming`,
        description: `Xem phim ${countryName} mới nhất, chất lượng cao, vietsub nhanh nhất`,
    };
}
