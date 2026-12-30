import { MoviesFilterPage } from '@/features/movies/components/movies-filter-page';
const MoviesUnifiedPage = MoviesFilterPage;
import { serverApi } from '@/shared/lib/api/server';
import { FILTER_DEFAULTS } from '@/shared/constants/filter-options';


// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default async function MoviesPage({ searchParams }: { searchParams: Promise<any> }) {
    const resolvedParams = await searchParams;
    const page = resolvedParams?.page ? parseInt(resolvedParams.page) : 1;
    const search = resolvedParams?.search || undefined;
    const genres = resolvedParams?.genres || undefined;
    const countries = resolvedParams?.countries || undefined;
    const yearFrom = resolvedParams?.yearFrom ? parseInt(resolvedParams.yearFrom) : undefined;
    const yearTo = resolvedParams?.yearTo ? parseInt(resolvedParams.yearTo) : undefined;
    const languages = resolvedParams?.languages || undefined;
    const sort = resolvedParams?.sort || undefined;
    const rating = resolvedParams?.rating ? parseFloat(resolvedParams.rating) : undefined;
    const type = resolvedParams?.type || undefined;

    // Fetch newly updated movies on server
    const { movies: movieData, totalPages: initialTotalPages, total: initialTotal } = await serverApi.filterMovies({
        page,
        limit: 18,
        search,
        genres,
        countries,
        yearFrom,
        yearTo,
        languages,
        sort,
        rating,
        type
    });

    // Map to the format expected by MoviesUnifiedPage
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
            initialFilters={{
                search,
                genres: genres ? genres.split(',') : [],
                countries: countries ? countries.split(',') : [],
                yearRange: [yearFrom || FILTER_DEFAULTS.YEAR_FROM, yearTo || FILTER_DEFAULTS.YEAR_TO],
                languages: languages ? languages.split(',') : [],
                sort,
                rating,
                type,
            } as any}
            useRoutePagination={true}
        />
    );
}
