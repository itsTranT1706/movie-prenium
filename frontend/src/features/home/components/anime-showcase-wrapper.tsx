import { serverApi } from '@/shared/lib/api/server';
import AnimeShowcaseSection from './anime-showcase-section';
import { ageLabel } from '@/shared/lib/film-info';

// Cache anime data for 5 minutes to reduce API calls
export const revalidate = 300;

export default async function AnimeShowcaseWrapper() {
    let movies: any[] = [];

    try {
        // Fetch animated movies with more items to ensure we get good ones
        const response = await serverApi.filterMovies({
            type: 'hoat-hinh',
            limit: 20
        });

        // Filter Japanese anime
        const allAnime = response.movies || [];
        const japaneseAnime = allAnime.filter((m: any) => {
            const countries: string[] = m.country || [];
            return countries.some((c: string) =>
                c.toLowerCase().includes('nhật') ||
                c.toLowerCase().includes('nhat') ||
                c.toLowerCase().includes('japan')
            );
        });

        console.log('[AnimeShowcase] Found Japanese anime:', japaneseAnime.length);

        // Take first 8 for detail fetching
        const selectedMovies = japaneseAnime.slice(0, 8);

        // Use the movies directly from the list API, avoiding 8 extra getMovieDetails calls
        movies = selectedMovies.map((m: any) => ({
            ...m,
            description: m.description || m.content || '',
            logoUrl: '', // Fallback to text logo in UI
            backdropUrl: m.backdropUrl || m.posterUrl || '',
            rating: m.rating || 0,
            genres: m.genres || m.category?.map((c: any) => c.name) || [],
            duration: m.time || m.duration,
            id: m.id,
            externalId: m.externalId,
            slug: m.slug,
        }));

    } catch (error) {
        console.error('[AnimeShowcaseWrapper] Failed to fetch anime movies:', error);
    }

    if (!movies || movies.length === 0) return null;

    // Take only first 8 movies with complete data
    const displayMovies = movies.slice(0, 8);

    // Map to required format
    const formattedMovies = displayMovies.map((m: any) => {
        // Priority: slug (for KKPhim) > externalId (TMDB ID) > id
        const movieId = m.slug || m.externalId || m.id;

        console.log('[AnimeShowcase] Formatting movie:', {
            title: m.title,
            slug: m.slug,
            externalId: m.externalId,
            id: m.id,
            finalId: movieId
        });

        return {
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
            ageRating: ageLabel({ isExclusive: m.isExclusive, info: m.info }, '13+') ?? '',
            quality: m.quality || 'HD',
            episodeCurrent: m.episodeCurrent,
            duration: m.duration,
            genres: m.genres || []
        };
    });

    return <AnimeShowcaseSection movies={formattedMovies} />;
}
