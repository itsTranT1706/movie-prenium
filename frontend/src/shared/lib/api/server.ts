/**
 * Server-side API client for React Server Components
 * Fetches data on the server to reduce client-side API calls
 */
import { parseWatchUrlId } from '@/shared/lib/utils/movie-url';
import { CuratedMovie } from '@/types';
import type { ExclusiveEpisode, ExclusiveEpisodes } from '@/features/watch/lib/exclusive-sources';
import { getServerSession } from '@/shared/lib/auth/get-server-session';
import type { FilmInfo } from '@/shared/lib/film-info';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const API_PREFIX = '/api/v1';
const BASE_URL = API_BASE_URL + API_PREFIX;
const SERVER_API_KEY = process.env.SERVER_API_KEY || '';

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    pagination?: {
        total: number;
        page: number;
        totalPages: number;
        limit?: number;
    };
}

interface Movie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    originalTitle?: string;
    mediaType?: 'movie' | 'tv';
    description?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    backdrops?: string[];
    posters?: string[];
    releaseDate?: string;
    duration?: number;
    rating?: number;
    genres?: string[];
    quality?: string;
    episodeCurrent?: string;
    trailerUrl?: string;
    lang?: string;
    provider?: string;
    subtitle?: string;
    isExclusive?: boolean;
    info?: FilmInfo;
}

interface TopBanner {
    id: string;
    externalId?: string;
    title: string;
    originalTitle?: string;
    mediaType?: 'MOVIE' | 'TV';
    description?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    trailerUrl?: string;
    releaseDate?: string;
    duration?: number;
    rating?: number;
    genres?: string[];
    order: number;
    isActive: boolean;
}

/** The blog home is open to everyone; all other data here is premium. */
const isPublicEndpoint = (endpoint: string) => /^\/reviews(\/|\?|$)/.test(endpoint);

/**
 * SERVER_API_KEY makes the backend skip its own PRO/ADMIN check, so the check has to happen here, before the key is
 * used. proxy.ts alone is not enough: it decides by URL, and a URL it does not recognise still renders a page.
 */
async function mayUseServerKey(endpoint: string): Promise<boolean> {
    return isPublicEndpoint(endpoint) || (await getServerSession()).isActivated;
}

/**
 * Server-side fetch with error handling
 */
async function serverFetch<T>(endpoint: string, options?: { revalidate?: number | false; timeoutMs?: number }): Promise<ApiResponse<T>> {
    // Outside the try: Next signals "this page is per-request" by throwing from cookies().
    if (!(await mayUseServerKey(endpoint))) return { success: false, error: 'HTTP 404: Not Found' };

    try {
        const url = `${BASE_URL}${endpoint}`;
        const revalidate = options?.revalidate !== undefined ? options.revalidate : 60;

        const response = await fetch(url, {
            next: revalidate === false ? undefined : { revalidate },
            cache: revalidate === false ? 'no-store' : undefined,
            signal: options?.timeoutMs ? AbortSignal.timeout(options.timeoutMs) : undefined,
            headers: {
                'Content-Type': 'application/json',
                'x-server-api-key': SERVER_API_KEY,
            },
        });

        if (!response.ok) {
            console.error(`[Server API] HTTP ${response.status} for ${endpoint}`);
            return {
                success: false,
                error: `HTTP ${response.status}: ${response.statusText}`,
            };
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error(`[Server API] Error for ${endpoint}:`, error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
}

/**
 * Server API Client
 */
export const serverApi = {
    /**
     * Get popular movies
     */
    async getPopularMovies(page: number = 1, mediaType: 'movie' | 'tv' = 'movie'): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/popular?page=${page}&mediaType=${mediaType}`);
        return result.data || [];
    },

    /**
     * Get trending movies
     */
    async getTrendingMovies(timeWindow: 'day' | 'week' = 'week'): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/trending?timeWindow=${timeWindow}`);
        return result.data || [];
    },

    /**
     * Get upcoming movies
     */
    async getUpcomingMovies(page: number = 1): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/upcoming?page=${page}`);
        return result.data || [];
    },

    /**
     * Get top rated movies
     */
    async getTopRatedMovies(page: number = 1, mediaType: 'movie' | 'tv' = 'movie'): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/top-rated?page=${page}&mediaType=${mediaType}`);
        return result.data || [];
    },

    /**
     * Get movies by genre
     */
    async getMoviesByGenre(genreSlug: string, page: number = 1): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/genre/${genreSlug}?page=${page}`);
        return result.data || [];
    },

    /**
     * Get movies by country
     */
    async getMoviesByCountry(countrySlug: string, page: number = 1): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/country/${countrySlug}?page=${page}`);
        return result.data || [];
    },

    /**
     * Get movies by type (phim-bo, phim-le, hoat-hinh, tv-shows)
     */
    async getMoviesByType(type: string, page: number = 1, limit?: number): Promise<{ movies: Movie[], totalPages: number, page: number, total: number }> {
        const queryParams = new URLSearchParams({ page: String(page) });
        if (limit) queryParams.append('limit', String(limit));
        
        const result = await serverFetch<Movie[]>(`/movies/type/${type}?${queryParams.toString()}`);
        return {
            movies: result.data || [],
            totalPages: result.pagination?.totalPages || 1,
            page: result.pagination?.page || page,
            total: result.pagination?.total || 0
        };
    },

    /**
     * Get trending Japanese Anime Shows
     */
    async getAnimeTrending(page: number = 1): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/anime/trending?page=${page}`);
        return result.data || [];
    },

    /**
     * Get movie details
     */
    async getMovieDetails(movieId: string): Promise<Movie | null> {
        const slug = parseWatchUrlId(movieId);
        const result = await serverFetch<Movie>(`/movies/${slug}`, { revalidate: 1800 });
        return result.data || null;
    },

    /**
     * Search movies
     */
    async searchMovies(query: string): Promise<Movie[]> {
        const result = await serverFetch<Movie[]>(`/movies/search?q=${encodeURIComponent(query)}`);
        return result.data || [];
    },

    /**
     * Filter movies
     */
    async filterMovies(filters: Record<string, any>): Promise<{ movies: Movie[], total: number, page: number, totalPages: number }> {
        const queryParams = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                queryParams.append(key, String(value));
            }
        });

        const result = await serverFetch<any>(`/movies/filter?${queryParams.toString()}`);
        return {
            movies: result.data || [],
            total: result.pagination?.total || 0,
            page: result.pagination?.page || 1,
            totalPages: result.pagination?.totalPages || 0
        };
    },

    /** Movies we host ourselves ("Đặc quyền"), newest link first. */
    async getExclusiveMovies(page: number = 1): Promise<{ movies: Movie[], totalPages: number, page: number, total: number }> {
        const result = await serverFetch<Movie[]>(`/movies/exclusive?page=${page}`, { revalidate: false });
        return { movies: result.data || [], totalPages: result.pagination?.totalPages || 1, page: result.pagination?.page || page, total: result.pagination?.total || 0 };
    },

    /** Episodes we host ourselves, without any playback address. Null when the movie has none (any more). */
    async getExclusiveEpisodes(slug: string): Promise<ExclusiveEpisodes | null> {
        const result = await serverFetch<{ episodes: ExclusiveEpisode[] }>(`/movies/${encodeURIComponent(slug)}/exclusive`, { revalidate: false, timeoutMs: 4000 });
        if (result.data) return { status: 'ok', episodes: result.data.episodes };
        return result.error?.startsWith('HTTP 404') ? null : { status: 'unavailable' };
    },

    /**
     * Get top banners for hero section
     * Note: This endpoint uses /api/top-banners (no /v1 prefix)
     */
    async getTopBanners(): Promise<TopBanner[]> {
        if (!(await mayUseServerKey('/top-banners'))) return [];
        try {
            const url = `${BASE_URL}/top-banners`;
            const response = await fetch(url, {
                next: { revalidate: 900 }, // Cache 15 phút - banners không đổi thường xuyên
                headers: { 
                    'Content-Type': 'application/json',
                    'x-server-api-key': SERVER_API_KEY,
                },
            });

            if (!response.ok) {
                console.error(`[Server API] HTTP ${response.status} for top-banners`);
                return [];
            }

            const data = await response.json();
            return data.data || [];
        } catch (error) {
            console.error('[Server API] Error fetching top banners:', error);
            return [];
        }
    },

    /**
     * Get Watch Together Room
     */
    async getRoom(roomId: string): Promise<any> {
        const result = await serverFetch<any>(`/watch-together/rooms/${roomId}`);
        // Helper to handle both wrapped and unwrapped and error cases
        const room = result as any;
        if (room && room.id) return room;
        return result.data || null;
    },

    /**
     * Get movie cast
     * @param id - TMDB ID or External ID of the movie
     */
    async getMovieCast(id: string): Promise<any[]> {
        const slug = parseWatchUrlId(id);
        const result = await serverFetch<any[]>(`/movies/${slug}/cast`, { revalidate: 86400 });
        return result.data || [];
    },

    /**
     * Get actor profile
     */
    async getActorProfile(actorId: string): Promise<any | null> {
        const parsedActorId = parseWatchUrlId(actorId);
        const result = await serverFetch<any>(`/movies/actor/${parsedActorId}/profile`, { revalidate: 86400 });
        return result.data || null;
    },

    /**
     * Get movies by production company
     */
    async getMoviesByProductionCompany(companyId: string): Promise<any | null> {
        const result = await serverFetch<any>(`/movies/production-company/${companyId}`, { revalidate: 86400 });
        return result.data || null;
    },

    /**
     * Get actors list
     */
    async getActorsList(page: number = 1, limit: number = 24, search?: string): Promise<{ data: any[], pagination: any }> {
        let url = `/movies/actors/list?page=${page}&limit=${limit}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const result = await serverFetch<any[]>(url, { revalidate: 86400 });
        return {
            data: result.data || [],
            pagination: result.pagination
        };
    },

    /**
     * Get production companies list
     */
    async getProductionCompaniesList(page: number = 1, limit: number = 24, search?: string): Promise<{ data: any[], pagination: any }> {
        let url = `/movies/production-companies/list?page=${page}&limit=${limit}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const cache = search ? false : 86400;
        const result = await serverFetch<any[]>(url, { revalidate: cache });
        return {
            data: result.data || [],
            pagination: result.pagination
        };
    },

    /**
     * Get movie collection (parts/seasons)
     * @param id - ID of the movie
     */
    async getMovieCollection(id: string): Promise<any | null> {
        // Backend endpoint expects movie ID, wait, is it movie ID or slug?
        // Let's use the raw id passed from page parameter
        const result = await serverFetch<any>(`/collections/movie/${id}`);
        return result.data || null;
    },

    /**
     * Get curated movies by listKey (e.g., THEATER)
     */
    async getCuratedMovies(listKey: string, activeOnly: boolean = true, limit?: number, page?: number): Promise<{ movies: CuratedMovie[], total: number }> {
        let url = `/curated-movies?listKey=${listKey}&activeOnly=${activeOnly}`;
        if (limit) url += `&limit=${limit}`;
        if (page) url += `&page=${page}`;
        
        const result = await serverFetch<CuratedMovie[]>(url, { revalidate: 600 });
        const flattenCuratedMovie = (item: any): CuratedMovie => {
            if (!item) return item;
            const movie = item.movie;
            if (!movie) return item;
            return {
                ...movie,
                ...item,
            };
        };
        
        return {
            movies: (result.data || []).map(flattenCuratedMovie),
            total: result.pagination?.total || (result.data?.length || 0)
        };
    },

    /**
     * Get country sections (combined)
     */
    async getCountrySections(): Promise<{ korea: CuratedMovie[], china: CuratedMovie[], usuk: CuratedMovie[] }> {
        const result = await serverFetch<any>('/curated-movies/sections/countries', { revalidate: 600 });
        const data = result.data || { korea: [], china: [], usuk: [] };
        
        const flattenCuratedMovie = (item: any): CuratedMovie => {
            if (!item) return item;
            const movie = item.movie;
            if (!movie) return item;
            return {
                ...movie,
                ...item,
            };
        };

        return {
            korea: (data.korea || []).map(flattenCuratedMovie),
            china: (data.china || []).map(flattenCuratedMovie),
            usuk: (data.usuk || []).map(flattenCuratedMovie),
        };
    },

    /**
     * Get all active curated lists
     */
    async getCuratedLists(): Promise<any[]> {
        const result = await serverFetch<any[]>('/curated-lists?activeOnly=true', { revalidate: 1800 });
        return result.data || [];
    },

    /**
     * Generic request for server-side fetching
     */
    async request<T>(endpoint: string): Promise<ApiResponse<T>> {
        return serverFetch<T>(endpoint);
    }
};

export default serverApi;
