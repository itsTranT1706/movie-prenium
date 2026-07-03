import BaseApiClient from '@/shared/lib/api/base-client';
import { Movie, MovieWithSources, StreamSource, MovieCast, ActorProfile, UnifiedSearchResponse, PaginatedResponse } from '@/types';
import { parseWatchUrlId } from '@/shared/lib/utils/movie-url';

class MovieService extends BaseApiClient {
    async searchMovies(query: string, page = 1, limit?: number) {
        const limitParam = limit ? `&limit=${limit}` : '';
        return this.request<PaginatedResponse<Movie>>(`/movies/search?q=${encodeURIComponent(query)}&page=${page}${limitParam}`);
    }

    async searchActors(query: string, page = 1, limit = 4) {
        return this.request<PaginatedResponse<any>>(`/movies/search/actors?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
    }

    async searchCompanies(query: string, page = 1, limit = 4) {
        return this.request<PaginatedResponse<any>>(`/movies/search/companies?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
    }

    async searchUnified(query: string) {
        return this.request<UnifiedSearchResponse>(`/movies/search/unified?q=${encodeURIComponent(query)}`);
    }

    async getPopularMovies(page = 1) {
        return this.request<Movie[]>(`/movies/popular?page=${page}`);
    }

    async getCinemaMovies(page = 1, limit = 24) {
        return this.request<Movie[]>(`/movies/cinema?page=${page}&limit=${limit}`);
    }

    async getMovieStreams(
        tmdbId: string,
        mediaType: 'movie' | 'tv' = 'movie',
        originalName?: string
    ) {
        const params = new URLSearchParams({ mediaType });
        if (originalName) params.append('originalName', originalName);
        return this.request<StreamSource[]>(`/movies/${tmdbId}/streams?${params.toString()}`);
    }

    async getMoviesByGenre(genre: string, page = 1) {
        return this.request<Movie[]>(`/movies/genre/${genre}?page=${page}`);
    }

    async getMoviesByCountry(country: string, page = 1) {
        return this.request<Movie[]>(`/movies/country/${country}?page=${page}`);
    }

    async getMoviesByType(type: string, page = 1, limit?: number) {
        const params = new URLSearchParams({ page: String(page) });
        if (limit) params.append('limit', String(limit));
        return this.request<Movie[]>(`/movies/type/${type}?${params.toString()}`);
    }

    async getTrendingMovies(timeWindow: 'day' | 'week' = 'week') {
        return this.request<Movie[]>(`/movies/trending?timeWindow=${timeWindow}`);
    }

    async getUpcomingMovies(page = 1) {
        return this.request<Movie[]>(`/movies/upcoming?page=${page}`);
    }

    async getMovieDetails(slug: string, preview?: boolean) {
        const parsedSlug = parseWatchUrlId(slug);
        const params = new URLSearchParams();
        if (preview) params.append('preview', 'true');
        
        const queryString = params.toString();
        return this.request<MovieWithSources>(`/movies/${parsedSlug}${queryString ? `?${queryString}` : ''}`);
    }

    async getMovieCast(id: string) {
        const parsedId = parseWatchUrlId(id);
        return this.request<MovieCast[]>(`/movies/${parsedId}/cast`);
    }

    async getMoviesByActor(actorId: string) {
        const parsedActorId = parseWatchUrlId(actorId);
        return this.request<Movie[]>(`/movies/actor/${parsedActorId}`);
    }

    async getActorProfile(actorId: string) {
        const parsedActorId = parseWatchUrlId(actorId);
        return this.request<ActorProfile>(`/movies/actor/${parsedActorId}/profile`);
    }

    async getActors(page = 1, limit = 24, search = '') {
        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
            search,
        });
        return this.request<any>(`/movies/actors/list?${params.toString()}`);
    }

    async getProductionCompanies(page = 1, limit = 24, search = '') {
        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
            search,
        });
        return this.request<any>(`/movies/production-companies/list?${params.toString()}`);
    }

    async getMoviesByProductionCompany(companyId: string) {
        return this.request<any>(`/movies/production-company/${companyId}`);
    }

    async filterMovies(filters: {
        search?: string;
        genres?: string[];
        countries?: string[];
        yearFrom?: number;
        yearTo?: number;
        year?: number;
        languages?: string[];
        type?: string;
        sort?: string;
        rating?: string;
        page?: number;
        limit?: number;
    }) {
        const params = new URLSearchParams();

        if (filters.search) params.append('search', filters.search);
        if (filters.genres?.length) params.append('genres', filters.genres.join(','));
        if (filters.countries?.length) params.append('countries', filters.countries.join(','));
        if (filters.yearFrom) params.append('yearFrom', filters.yearFrom.toString());
        if (filters.yearTo) params.append('yearTo', filters.yearTo.toString());
        if (filters.year) params.append('year', filters.year.toString());
        if (filters.languages?.length) params.append('languages', filters.languages.join(','));
        if (filters.type) params.append('type', filters.type);
        if (filters.sort) params.append('sort', filters.sort);
        if (filters.rating) params.append('rating', filters.rating);
        if (filters.page) params.append('page', filters.page.toString());
        if (filters.limit) params.append('limit', filters.limit.toString());

        return this.request<Movie[]>(`/movies/filter?${params.toString()}`);
    }

    async reactToMovie(id: string, reaction: string, score: number, review?: string) {
        return this.request(`/movies/reactions/${id}`, {
            method: 'POST',
            body: JSON.stringify({ reaction, score, review }),
        });
    }

    async getReactionStats(id: string) {
        return this.request<{
            totalVotes: number;
            averageScore: number;
            distribution: { positive: number; mixed: number };
            counts: Record<string, number>;
            reviews: {
                id: string;
                userId: string;
                userName: string;
                userAvatar?: string;
                reaction: string;
                score: number;
                review: string;
                createdAt: string;
            }[];
        }>(`/movies/reactions/${id}/stats`);
    }

    async getMyReaction(id: string) {
        return this.request<{ reaction: string; score: number } | null>(`/movies/reactions/${id}/my-reaction`);
    }
}


export const movieService = new MovieService();
export default MovieService;
