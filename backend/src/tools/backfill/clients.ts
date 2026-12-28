import { fetchJson, RateLimiter } from './http';
import { KkDetail, TmdbDetail } from './merge';
import { TmdbSearchHit } from './match';
import { TmdbLogo } from './logo';

export interface TmdbFull extends TmdbDetail {
  id: number;
  title?: string;
  name?: string;
  seasons?: { air_date?: string }[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  images?: {
    logos?: TmdbLogo[];
    backdrops?: { file_path: string; iso_639_1: string | null; vote_average?: number }[];
    posters?: { file_path: string; iso_639_1: string | null; vote_average?: number }[];
  };
  credits?: {
    cast?: {
      id: number;
      name: string;
      original_name?: string;
      profile_path?: string | null;
      known_for_department?: string;
      order?: number;
    }[];
  };
  production_companies?: { id: number; name: string; logo_path?: string | null; origin_country?: string }[];
}

export class KkphimClient {
  constructor(private readonly baseUrl = 'https://phimapi.com') {}
  detail(slug: string) {
    return fetchJson<{ status?: boolean; movie?: KkDetail & { slug: string; name: string } }>(
      `${this.baseUrl}/phim/${encodeURIComponent(slug)}`,
    ).then((r) => (r?.movie ? { movie: r.movie } : null));
  }
}

export class TmdbClient {
  private readonly rl: RateLimiter;
  private readonly base: string;
  constructor(private readonly o: { apiKey: string; baseUrl?: string; ratePerSec?: number }) {
    this.base = (o.baseUrl ?? 'https://api.tmdb.org/3').replace(/\/$/, '');
    this.rl = new RateLimiter(o.ratePerSec ?? 30);
  }
  private async get<T>(path: string, q: Record<string, string> = {}): Promise<T | null> {
    await this.rl.wait();
    const u = new URL(this.base + path);
    u.searchParams.set('api_key', this.o.apiKey);
    for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
    return fetchJson<T>(u.toString());
  }
  details(type: 'movie' | 'tv', id: string | number) {
    return this.get<TmdbFull>(`/${type}/${id}`, {
      language: 'vi-VN',
      append_to_response: 'images,videos,credits,external_ids',
      include_image_language: 'vi,en,null',
      include_video_language: 'vi,en,null',
    });
  }
  async search(type: 'movie' | 'tv', query: string): Promise<TmdbSearchHit[]> {
    return (
      (await this.get<{ results?: TmdbSearchHit[] }>(`/search/${type}`, { query, language: 'en-US' }))?.results ?? []
    );
  }
  async findByImdb(imdbId: string) {
    const r = await this.get<{ movie_results?: { id: number }[]; tv_results?: { id: number }[] }>(`/find/${imdbId}`, {
      external_source: 'imdb_id',
    });
    if (r?.movie_results?.[0]) return { type: 'movie' as const, id: r.movie_results[0].id };
    if (r?.tv_results?.[0]) return { type: 'tv' as const, id: r.tv_results[0].id };
    return null;
  }
}
