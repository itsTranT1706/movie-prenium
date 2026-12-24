import BaseApiClient from '@/shared/lib/api/base-client';

export interface ExclusivePlayback {
    /** Signed playlist address, valid for 6 hours. */
    url: string;
    urlExpiresAt: string;
    protection: 'aes128' | 'drm';
    drm: { licenseUrl: string; token: string; expiresAt: string } | null;
    watermark: string | null;
}

class ExclusiveService extends BaseApiClient {
    getPlayback(slug: string, sourceId: string) {
        return this.request<ExclusivePlayback>(`/movies/${encodeURIComponent(slug)}/exclusive/${encodeURIComponent(sourceId)}/playback`, { method: 'POST' });
    }
}

export const exclusiveService = new ExclusiveService();
