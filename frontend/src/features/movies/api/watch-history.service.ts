import BaseApiClient from '@/shared/lib/api/base-client';

export interface WatchHistoryItem {
    id: string;
    userId: string;
    movieId: string;
    episodeNumber?: number;
    serverName?: string;
    serverDisplayName?: string;
    firstWatchedAt: string;
    lastWatchedAt: string;
    completed: boolean;
    movie?: any;
}

class WatchHistoryService extends BaseApiClient {
    /**
     * Add or update watch history
     */
    async addWatchHistory(movieId: string, episodeNumber?: number, movieData?: any, serverName?: string, serverDisplayName?: string) {
        const payload = { movieId, episodeNumber, serverName, movieData, serverDisplayName };
        return this.request<WatchHistoryItem>('/watch-history', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    /**
     * Update watch progress (cached in Redis, flushed to Postgres)
     */
    async updateProgress(payload: {
        movieId: string;
        episodeNumber?: number;
        watchedTime: number;
        duration: number;
        serverName?: string;
        serverDisplayName?: string;
        flush?: boolean;
    }) {
        return this.request<{ success: boolean }>('/watch-history/progress', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    /**
     * Mark as completed
     */
    async markCompleted(movieId: string, episodeNumber?: number) {
        return this.request<WatchHistoryItem>('/watch-history/complete', {
            method: 'PATCH',
            body: JSON.stringify({ movieId, episodeNumber }),
        });
    }

    /**
     * Get continue watching list
     */
    async getContinueWatching(limit = 20) {
        const response = await this.request<WatchHistoryItem[]>(`/watch-history/continue?limit=${limit}`);
        // Handle ApiResponse wrapper
        if (response && typeof response === 'object' && 'data' in response) {
            return (response as any).data || [];
        }
        return Array.isArray(response) ? response : [];
    }

    /**
     * Get full watch history
     */
    async getHistory(limit = 20, offset = 0) {
        const response = await this.request<WatchHistoryItem[]>(
            `/watch-history?limit=${limit}&offset=${offset}`
        );
        // Handle ApiResponse wrapper
        if (response && typeof response === 'object' && 'data' in response) {
            return (response as any).data || [];
        }
        return Array.isArray(response) ? response : [];
    }

    /**
     * Remove from watch history
     */
    async removeWatchHistory(movieId: string, episodeNumber?: number) {
        return this.request('/watch-history', {
            method: 'DELETE',
            body: JSON.stringify({ movieId, episodeNumber }),
        });
    }
}

export const watchHistoryService = new WatchHistoryService();
export default WatchHistoryService;
