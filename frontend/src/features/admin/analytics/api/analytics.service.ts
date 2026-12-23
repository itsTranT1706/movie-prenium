import BaseApiClient from '@/shared/lib/api/base-client';

export type AnalyticsRange = 7 | 30 | 90;

/** `change` is a percentage, null while the previous period is not fully recorded. */
export interface Kpi {
    value: number | null;
    change: number | null;
}

export interface AnalyticsReport {
    range: AnalyticsRange;
    /** When the first view was recorded; null before that. */
    collectingSince: string | null;
    kpis: { views: Kpi; viewers: Kpi; avgWatchedSeconds: Kpi; returningRate: Kpi };
    daily: { date: string; views: number; previous: number | null }[];
    hourly: { hour: number; views: number }[];
    topMovies: { id: string; title: string; mediaType: 'MOVIE' | 'TV'; views: number; hours: number; completion: number | null }[];
    genres: { name: string; share: number }[];
    platforms: { platform: string; share: number }[];
}

export interface HourlyViews {
    date: string;
    collectingSince: string | null;
    hours: { hour: number; views: number }[];
}

export interface OnlineReport {
    online: number;
    watching: number;
    platforms: { platform: string; count: number }[];
    /** An account counts as online for this many minutes after its last request. */
    windowMinutes: number;
}

export const PLATFORM_LABEL: Record<string, string> = {
    app: 'Ứng dụng di động',
    web_mobile: 'Web di động',
    web_desktop: 'Web máy tính',
    tv: 'Smart TV',
    unknown: 'Không xác định',
};

class AnalyticsService extends BaseApiClient {
    getReport(range: AnalyticsRange) {
        return this.request<AnalyticsReport>(`/admin/analytics?range=${range}`);
    }

    getOnline() {
        return this.request<OnlineReport>('/admin/analytics/online');
    }

    getHourly() {
        return this.request<HourlyViews>('/admin/analytics/hourly');
    }
}

export const analyticsService = new AnalyticsService();
