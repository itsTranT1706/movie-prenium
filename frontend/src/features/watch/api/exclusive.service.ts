import BaseApiClient from '@/shared/lib/api/base-client';
import type { ExclusiveEpisode, ExclusiveEpisodes } from '../lib/exclusive-sources';

export interface ExclusivePlayback {
    /** Signed playlist address, valid for 6 hours. */
    url: string;
    urlExpiresAt: string;
    protection: 'aes128' | 'drm';
    drm: {
        licenseUrl: string;
        token: string;
        expiresAt: string;
        /** Best quality with a key, by Widevine level; null when one key opens every quality. */
        maxQuality?: { l1: number; l3: number } | null;
    } | null;
    watermark: string | null;
}

class ExclusiveService extends BaseApiClient {
    /** Episodes we host ourselves, without any playback address. Null when there are none for this account. */
    async getEpisodes(slug: string): Promise<ExclusiveEpisodes | null> {
        const result = await this.request<{ episodes: ExclusiveEpisode[] }>(`/movies/${encodeURIComponent(slug)}/exclusive`);
        if (result.success && result.data) return { status: 'ok', episodes: result.data.episodes };
        return result.status === 404 ? null : { status: 'unavailable' };
    }

    getPlayback(slug: string, sourceId: string) {
        return this.request<ExclusivePlayback>(`/movies/${encodeURIComponent(slug)}/exclusive/${encodeURIComponent(sourceId)}/playback`, { method: 'POST' });
    }
}

export const exclusiveService = new ExclusiveService();
