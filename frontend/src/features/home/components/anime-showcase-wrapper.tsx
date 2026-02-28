import { serverApi } from '@/shared/lib/api/server';
import AnimeShowcaseSection from './anime-showcase-section';

export default async function AnimeShowcaseWrapper() {
    let movies: any[] = [];

    try {
        // Fetch animated movies (hoat-hinh) with a larger limit, then filter by Japan client-side.
        // KKPhim API's /danh-sach/hoat-hinh does not reliably support the ?country= param,
        // so we fetch more results and filter manually.
        const response = await serverApi.filterMovies({
            type: 'hoat-hinh',
            limit: 48
        });

        // Filter to only include Japanese titles (country array contains "Nhật Bản")
        const allAnime = response.movies || [];
        movies = allAnime
            .filter((m: any) => {
                const countries: string[] = m.country || [];
                return countries.some((c: string) =>
                    c.toLowerCase().includes('nhật') || c.toLowerCase().includes('nhat') || c.toLowerCase().includes('japan')
                );
            })
            .slice(0, 12);

        // Fetch details for the first 12 movies to get description and logoUrl
        if (movies.length > 0) {
            movies = await Promise.all(
                movies.map(async (m) => {
                    // Try to fetch full details using the appropriate identifier
                    // The backend typically expects the externalId/slug for TMDB mapping
                    const searchId = m.externalId || m.slug || m.id;
                    try {
                        const detail = await serverApi.getMovieDetails(searchId);
                        // Merge the detailed data with the search result
                        return detail ? { ...m, ...detail, id: m.id } : m;
                    } catch (err) {
                        return m;
                    }
                })
            );
        }

    } catch (error) {
        console.error('[AnimeShowcaseWrapper] Failed to fetch anime movies:', error);
    }

    if (!movies || movies.length === 0) return null;

    // Map to required format
    const formattedMovies = movies.map(m => ({
        id: m.id,
        externalId: m.externalId,
        slug: m.slug,
        title: m.title,
        description: m.description || '',
        logoUrl: (m.logoUrl && m.logoUrl !== m.posterUrl) ? m.logoUrl : '',
        posterUrl: m.posterUrl || '',
        backdropUrl: m.backdropUrl || m.posterUrl || '',
        year: m.releaseDate ? new Date(m.releaseDate).getFullYear() : (m.year || new Date().getFullYear()),
        rating: m.rating || 0,
        ageRating: '13+', // Defaulting or map if available from API
        quality: m.quality || 'HD',
        episodeCurrent: m.episodeCurrent,
        duration: m.duration,
        genres: m.genres || []
    }));

    return <AnimeShowcaseSection movies={formattedMovies} />;
}
