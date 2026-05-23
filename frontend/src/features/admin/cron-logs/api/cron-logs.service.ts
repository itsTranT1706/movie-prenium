import BaseApiClient from '@/shared/lib/api/base-client';

export interface CronJobLog {
    id: string;
    jobName: string;
    status: 'RUNNING' | 'SUCCESS' | 'FAILED';
    startedAt: string;
    completedAt: string | null;
    durationMs: number | null;
    processedCount: number;
    alertCount: number;
    errorMessage: string | null;
}

class CronLogsService extends BaseApiClient {
    async getLogs() {
        return this.request<CronJobLog[]>('/movies/sync/logs');
    }

    async forceSync() {
        return this.request<{
            success: boolean;
            processed: number;
            alerts: number;
        }>('/movies/sync/force');
    }
}

export const cronLogsService = new CronLogsService();
export default CronLogsService;
