import BaseApiClient from '@/shared/lib/api/base-client';

export interface ActorSyncStatus {
    jobId: string;
    status: 'RUNNING' | 'SUCCESS' | 'FAILED';
    totalActors: number;
    processedActors: number;
    linkedMovies: number;
    startedAt: string;
    completedAt: string | null;
    error: string | null;
}

/** Must match DELETE_ACTORS_PHRASE in the backend. */
export const DELETE_ACTORS_PHRASE = 'XOA DIEN VIEN';

class ActorSyncService extends BaseApiClient {
    start(pages: number) {
        return this.request<ActorSyncStatus>('/admin/actors/sync', { method: 'POST', body: JSON.stringify({ pages }) });
    }

    getStatus() {
        return this.request<ActorSyncStatus | null>('/admin/actors/sync');
    }

    deleteAll(phrase: string) {
        return this.request<{ deleted: number }>(`/admin/actors?confirm=${encodeURIComponent(phrase)}`, { method: 'DELETE' });
    }
}

export const actorSyncService = new ActorSyncService();
