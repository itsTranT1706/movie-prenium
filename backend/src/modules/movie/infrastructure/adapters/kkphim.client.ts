import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const TIMEOUT_MS = 15_000;

interface NamedSlug {
  name?: string;
  slug?: string;
}

/** The fields we read of a KKPhim list or detail item. */
export interface KkItem {
  name: string;
  slug: string;
  origin_name?: string;
  type?: string;
  poster_url?: string;
  thumb_url?: string;
  year?: number;
  quality?: string;
  lang?: string;
  time?: string;
  episode_current?: string;
  content?: string;
  status?: string;
  category?: NamedSlug[];
  country?: NamedSlug[];
  trailer_url?: string;
  actor?: string[];
  director?: string[];
  tmdb?: { type?: 'tv' | 'movie' | null; id?: string | null; vote_average?: number };
  modified?: { time?: string };
}

export interface KkServer {
  server_name: string;
  server_data: { name: string; slug: string; link_m3u8?: string; link_embed?: string }[];
}

export interface KkDetail {
  movie: KkItem;
  episodes: KkServer[];
}

interface KkImages {
  success: boolean;
  data?: {
    image_sizes?: { backdrop?: { original?: string }; poster?: { original?: string } };
    images?: { type: string; file_path?: string }[];
  };
}

/** KKPhim (phimapi.com), a public API. Answers null or an empty list when it has nothing. */
@Injectable()
export class KkphimClient {
  private readonly logger = new Logger(KkphimClient.name);
  private readonly baseUrl: string;
  private readonly cdnImageUrl: string;

  constructor(
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    this.baseUrl = config.get<string>('kkphim.baseUrl', 'https://phimapi.com');
    this.cdnImageUrl = config.get<string>('kkphim.cdnImageUrl', 'https://phimimg.com');
  }

  detail(slug: string): Promise<KkDetail | null> {
    return this.loadDetail(`/phim/${encodeURIComponent(slug)}`);
  }

  detailByTmdbId(type: 'movie' | 'tv', tmdbId: string): Promise<KkDetail | null> {
    return this.loadDetail(`/tmdb/${type}/${encodeURIComponent(tmdbId)}`);
  }

  /** Pictures of higher quality than those in the detail: TMDB's, at their full size. */
  async images(slug: string): Promise<{ backdrops: string[]; posters: string[] } | null> {
    const body = await this.tryGet<KkImages>(`/v1/api/phim/${encodeURIComponent(slug)}/images`);
    if (!body?.success || !body.data) return null;
    const { image_sizes: sizes, images = [] } = body.data;
    const pick = (type: string, base?: string) =>
      base ? images.filter((i) => i.type === type && i.file_path).map((i) => base + i.file_path) : [];
    return {
      backdrops: pick('backdrop', sizes?.backdrop?.original),
      posters: pick('poster', sizes?.poster?.original),
    };
  }

  /** One page of the movies changed last. A network failure is thrown: "nothing new" and "no answer" differ. */
  async recentlyUpdated(page: number): Promise<KkItem[]> {
    const body = await this.get<{ status?: boolean; items?: KkItem[] }>(`/danh-sach/phim-moi-cap-nhat-v3?page=${page}`);
    return (body.status && body.items) || [];
  }

  /** List items hold a bare path, detail items a full address. */
  imageUrl(path?: string): string | undefined {
    if (!path) return undefined;
    return /^https?:\/\//.test(path) ? path : `${this.cdnImageUrl}/${path.replace(/^\//, '')}`;
  }

  private async loadDetail(path: string): Promise<KkDetail | null> {
    const body = await this.tryGet<Partial<KkDetail> & { status?: boolean }>(path);
    return body?.status && body.movie ? { movie: body.movie, episodes: body.episodes ?? [] } : null;
  }

  private async tryGet<T>(path: string): Promise<T | null> {
    try {
      return await this.get<T>(path);
    } catch (error) {
      this.logger.warn(`KKPhim failed for ${path}: ${(error as Error).message}`);
      return null;
    }
  }

  private async get<T>(path: string): Promise<T> {
    return (await this.http.axiosRef.get<T>(this.baseUrl + path, { timeout: TIMEOUT_MS })).data;
  }
}
