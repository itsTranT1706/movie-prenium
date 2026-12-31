import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CmsLicense,
  CmsMovie,
  CmsPage,
  CmsPlayback,
  CmsUnavailableError,
  CmsVideoPort,
} from '../../domain/ports/cms-video.port';

export const CMS_TIMEOUT_MS = Symbol('CMS_TIMEOUT_MS');

/** Talks to the CMS's backend-only API (`/phephim/*`). */
@Injectable()
export class HttpCmsVideoAdapter implements CmsVideoPort {
  private readonly base: string;
  private readonly key: string;

  constructor(
    config: ConfigService,
    @Optional() @Inject(CMS_TIMEOUT_MS) private readonly timeoutMs = 8000,
  ) {
    this.base = (config.get<string>('CMS_BASE_URL') ?? '').trim().replace(/\/+$/, '');
    this.key = (config.get<string>('CMS_SERVICE_KEY') ?? '').trim();
  }

  get enabled(): boolean {
    return this.base !== '' && this.key !== '';
  }

  async listMovies({ search, page = 1 }: { search?: string; page?: number }): Promise<CmsPage> {
    const params = new URLSearchParams({ page: String(page) });
    if (search?.trim()) params.set('search', search.trim());
    const result = await this.call<CmsPage>('GET', `movies?${params}`);
    if (!result) throw new CmsUnavailableError('no movie list');
    return result;
  }

  getMovie(id: string) {
    return this.call<CmsMovie>('GET', `movies/${encodeURIComponent(id)}`);
  }

  async schedule(from: string, to: string) {
    const result = await this.call<{ items?: unknown }>('GET', `schedule?${new URLSearchParams({ from, to })}`);
    return Array.isArray(result?.items) ? (result.items as unknown[]) : null;
  }

  playback(sourceId: string) {
    return this.call<CmsPlayback>('POST', `playback/${encodeURIComponent(sourceId)}`);
  }

  offlineLicense(sourceId: string) {
    return this.call<CmsLicense & { licenseDurationSec: number }>(
      'POST',
      `offline-license/${encodeURIComponent(sourceId)}`,
    );
  }

  private async call<T>(method: 'GET' | 'POST', path: string): Promise<T | null> {
    if (!this.enabled) throw new CmsUnavailableError('not configured');
    let status: number;
    let body: unknown;
    try {
      const res = await fetch(`${this.base}/phephim/${path}`, {
        method,
        // The second header skips the HTML page ngrok's free plan puts in front of a tunnel.
        headers: { 'x-service-key': this.key, 'ngrok-skip-browser-warning': '1' },
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      status = res.status;
      // Anything but JSON did not come from the CMS (a tunnel or proxy page), so it says nothing about the movie.
      body = await res.json();
    } catch (error) {
      throw new CmsUnavailableError((error as Error).name);
    }
    if (status === 404 || status === 409) return null;
    if (status !== 200) throw new CmsUnavailableError(`status ${status}`);
    return body as T;
  }
}
