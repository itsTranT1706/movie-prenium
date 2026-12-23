import BaseApiClient from '@/shared/lib/api/base-client';

export interface AppSettings {
    allowSignup: boolean;
    sessionDays: number;
    movieSyncEnabled: boolean;
    movieSyncSchedule: 'env' | '15m' | '1h' | '6h' | '1d';
    watchReminderEnabled: boolean;
    pushEnabled: boolean;
    newEpisodeAlerts: boolean;
    backupSchedule: 'off' | 'daily' | 'weekly';
    backupChunkMb: number;
}

export interface SettingsResponse {
    settings: AppSettings;
    status: {
        cronEnvEnabled: boolean;
        movieSyncCronEnv: string;
        pushConfigured: boolean;
        telegramConfigured: boolean;
        lastBackup: { status: 'RUNNING' | 'SUCCESS' | 'FAILED'; startedAt: string; errorMessage: string | null } | null;
    };
}

class SettingsService extends BaseApiClient {
    getSettings() {
        return this.request<SettingsResponse>('/admin/settings');
    }

    updateSettings(patch: Partial<AppSettings>) {
        return this.request<SettingsResponse>('/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) });
    }
}

export const settingsService = new SettingsService();
