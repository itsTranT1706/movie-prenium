import BaseApiClient from '@/shared/lib/api/base-client';

export interface ScheduledRelease {
    id: string;
    /** The movie or show it belongs to; a reminder is set on this. */
    titleKey: string;
    kind: 'episode' | 'movie';
    /** YYYY-MM-DD */
    date: string;
    /** HH:MM in Vietnam; null when only the day is known. */
    time: string | null;
    title: string;
    originalTitle: string | null;
    season: number | null;
    episode: number | null;
    /** Differs from `episode` when several come out together. */
    lastEpisode: number | null;
    episodeName: string | null;
    posterUrl: string | null;
    backdropUrl: string | null;
    genres: string[];
    /** Null while the catalog does not have it. */
    movie: {
        id: string;
        slug: string | null;
        externalId: string | null;
        posterUrl: string | null;
        backdropUrl: string | null;
        isExclusive: boolean;
        isFavorite: boolean;
    } | null;
    isReminded: boolean;
    isFollowed: boolean;
}

export interface ReleaseSchedule {
    /** Today in Vietnam. */
    today: string;
    items: ScheduledRelease[];
}

class ScheduleService extends BaseApiClient {
    async getSchedule(from: string, to: string): Promise<ReleaseSchedule> {
        const response = await this.request<ReleaseSchedule>(`/release-schedule?from=${from}&to=${to}`);
        if (!response.success || !response.data) throw new Error(response.error || 'Không tải được lịch chiếu');
        return response.data;
    }

    async setReminder(titleKey: string, isOn: boolean): Promise<void> {
        const response = await this.request(`/release-schedule/reminders/${encodeURIComponent(titleKey)}`, {
            method: isOn ? 'PUT' : 'DELETE',
        });
        if (!response.success) throw new Error(response.error || 'Không lưu được lời nhắc');
    }
}

export const scheduleService = new ScheduleService();
