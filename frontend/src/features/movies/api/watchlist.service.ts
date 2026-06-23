import BaseApiClient from '@/shared/lib/api/base-client';

export interface Watchlist {
    id: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    coverImage: string | null;
    createdAt: string;
    updatedAt?: string;
    movieCount?: number;
    previewMovies?: string[];
}

export interface WatchlistMovie {
    id: string;
    addedAt: string;
    note: string | null;
    movie: {
        id: string;
        externalId: string;
        title: string;
        mediaType: string;
        description: string | null;
        posterUrl: string | null;
        backdropUrl: string | null;
        releaseDate: string | null;
        duration: number | null;
        rating: number | null;
        genres: string[];
        slug: string | null;
    } | null;
}

export interface WatchlistsResponseData {
    watchlists: Watchlist[];
    totalCount: number;
    page: number;
    limit: number;
}

export interface WatchlistDetailResponseData {
    watchlist: Watchlist;
    movies: WatchlistMovie[];
    totalMovies: number;
    page: number;
    limit: number;
}

class WatchlistService extends BaseApiClient {
    async getWatchlists(page = 1, limit = 10) {
        return this.request<WatchlistsResponseData>(`/watchlists?page=${page}&limit=${limit}`);
    }

    async createWatchlist(data: { name: string; description?: string; isPublic?: boolean; coverImage?: string }) {
        const response = await this.request<{ success: boolean; data: Watchlist; message: string }>('/watchlists', {
            method: 'POST',
            body: JSON.stringify(data),
        });

        if (!response.success && response.error) {
            throw new Error(response.error);
        }

        return response;
    }

    async updateWatchlist(id: string, data: { name?: string; description?: string; isPublic?: boolean; coverImage?: string }) {
        const response = await this.request<{ success: boolean; data: Watchlist; message: string }>(`/watchlists/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });

        if (!response.success && response.error) {
            throw new Error(response.error);
        }

        return response;
    }

    async deleteWatchlist(id: string) {
        const response = await this.request<{ success: boolean; message: string }>(`/watchlists/${id}`, {
            method: 'DELETE',
        });

        if (!response.success && response.error) {
            throw new Error(response.error);
        }

        return response;
    }

    async getWatchlistDetails(id: string, page = 1, limit = 20) {
        return this.request<WatchlistDetailResponseData>(`/watchlists/${id}?page=${page}&limit=${limit}`);
    }

    async getPublicWatchlist(id: string, page = 1, limit = 20) {
        return this.request<WatchlistDetailResponseData>(`/watchlists/public/${id}?page=${page}&limit=${limit}`);
    }

    async getWatchlistsContainingMovie(movieId: string) {
        return this.request<string[]>(`/watchlists/containing-movie/${movieId}`);
    }

    async addMovieToWatchlist(watchlistId: string, movieId: string, movieData?: any, note?: string) {
        const response = await this.request<{ success: boolean; message: string }>(`/watchlists/${watchlistId}/movies`, {
            method: 'POST',
            body: JSON.stringify({ movieId, movieData, note }),
        });

        if (!response.success && response.error) {
            throw new Error(response.error);
        }

        return response;
    }

    async removeMovieFromWatchlist(watchlistId: string, movieId: string) {
        const response = await this.request<{ success: boolean; message: string }>(`/watchlists/${watchlistId}/movies/${movieId}`, {
            method: 'DELETE',
        });

        if (!response.success && response.error) {
            throw new Error(response.error);
        }

        return response;
    }
}

export const watchlistService = new WatchlistService();
export default WatchlistService;
