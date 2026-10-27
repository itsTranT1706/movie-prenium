import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { MovieRecord, MovieSourcePort, SourceListItem, SourceMovie, Taxon } from '../../domain/catalog';
import { KKPhimMovieProvider } from './kkphim-movie.provider';

const TV_TYPES = ['series', 'hoathinh', 'tvshows'];

interface NamedSlug { name?: string; slug?: string }
/** The fields of a KKPhim list or detail item this source reads. */
interface KkItem {
  name: string; slug: string; origin_name?: string; type?: string; poster_url?: string; thumb_url?: string; year?: number;
  quality?: string; lang?: string; time?: string; episode_current?: string; content?: string; status?: string;
  category?: NamedSlug[]; country?: NamedSlug[]; trailer_url?: string; actor?: string[]; director?: string[];
  tmdb?: { type?: 'tv' | 'movie' | null; id?: string | null; vote_average?: number };
  modified?: { time?: string };
}

const has = (v?: string | null) => !!v && v.trim() !== '';
const taxa = (list?: NamedSlug[]): Taxon[] =>
  (list ?? []).filter((c) => has(c.name)).map((c) => ({ name: c.name!.trim(), slug: c.slug?.trim() ?? '' }));
const people = (list?: string[]) => (list ?? []).map((n) => n?.trim()).filter((n): n is string => !!n && n.toLowerCase() !== 'đang cập nhật');

/** Minutes from KKPhim's free text ("120 phút", "45 phút/tập", "1 giờ 30 phút"); undefined when it holds no number. */
export function parseDurationMinutes(text?: string | null): number | undefined {
  if (!text) return undefined;
  const hours = text.match(/(\d+)\s*(giờ|h)/i);
  const minutes = text.match(/(\d+)\s*(phút|p\b|min)/i);
  if (hours || minutes) return (hours ? parseInt(hours[1], 10) * 60 : 0) + (minutes ? parseInt(minutes[1], 10) : 0);
  const bare = text.match(/(\d+)/);
  return bare ? parseInt(bare[1], 10) : undefined;
}

function mediaTypeOf(item: KkItem): 'movie' | 'tv' {
  if (item.tmdb?.type) return item.tmdb.type === 'tv' ? 'tv' : 'movie';
  return TV_TYPES.includes(item.type ?? '') ? 'tv' : 'movie';
}

function isComplete(item: KkItem): boolean {
  return item.status === 'completed' || item.status === 'complete' || /hoàn\s*tất|hoan\s*tat|full/i.test(item.episode_current || '');
}

function toRecord(item: KkItem): MovieRecord {
  const year = item.year && item.year > 0 ? item.year : undefined;
  const rating = item.tmdb?.vote_average;
  return {
    slug: item.slug,
    tmdbId: item.tmdb?.id ? String(item.tmdb.id) : undefined,
    title: item.name,
    originalTitle: has(item.origin_name) ? item.origin_name : undefined,
    mediaType: mediaTypeOf(item),
    kind: has(item.type) ? item.type : undefined,
    description: has(item.content) ? item.content!.trim() : undefined,
    year,
    releaseDate: year ? new Date(year, 0, 1) : undefined,
    duration: parseDurationMinutes(item.time),
    rating: rating && rating > 0 ? rating : undefined,
    trailerUrl: has(item.trailer_url) ? item.trailer_url : undefined,
    backdrops: [],
    posters: [],
    genres: taxa(item.category),
    countries: taxa(item.country),
    castNames: people(item.actor),
    directors: people(item.director),
    cast: [],
    quality: item.quality || undefined,
    lang: item.lang || undefined,
    episodeCurrent: item.episode_current || undefined,
    status: isComplete(item) ? 'complete' : 'ongoing',
    provider: 'kkphim',
    modifiedAt: new Date(item.modified?.time || Date.now()),
  };
}

/** MovieSourcePort over KKPhim: the detail API plus its "recently updated" list. */
@Injectable()
export class KkphimMovieSource implements MovieSourcePort {
  private readonly baseUrl: string;
  private readonly cdnImageUrl: string;

  constructor(
    private readonly kkphim: KKPhimMovieProvider,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('kkphim.baseUrl') || 'https://phimapi.com';
    this.cdnImageUrl = this.configService.get<string>('kkphim.cdnImageUrl') || 'https://phimimg.com';
  }

  async fetch(slug: string, options: { withImages?: boolean } = {}): Promise<SourceMovie | null> {
    const raw = await this.kkphim.getRawMovieDetail(slug);
    if (!raw) return null;
    const images = options.withImages === false ? null : await this.kkphim.getMovieImages(slug).catch(() => null);
    return {
      record: toRecord(raw as unknown as KkItem),
      images: {
        poster: raw.poster_url || undefined,
        backdrop: raw.thumb_url || undefined,
        posters: images?.posters ?? [],
        backdrops: images?.backdrops ?? [],
      },
    };
  }

  /** Returns [] on a non-ok response; network errors propagate to the caller. */
  async recentlyUpdated(page: number): Promise<SourceListItem[]> {
    const response = await this.httpService.axiosRef.get(`${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`, { timeout: 15000 });
    const items: KkItem[] = response.data?.status ? response.data.items ?? [] : [];
    return items.map((item) => {
      const poster = this.cdnUrl(item.poster_url);
      const backdrop = this.cdnUrl(item.thumb_url);
      const record = toRecord(item);
      // Shown until the full ingest re-hosts the pictures, so a card is never blank.
      record.posterUrl = poster;
      record.backdropUrl = backdrop;
      return {
        slug: item.slug,
        name: item.name,
        kind: item.type,
        episodeCurrent: item.episode_current,
        lang: item.lang,
        status: item.status,
        tmdbId: record.tmdbId,
        modifiedAt: record.modifiedAt!,
        stub: { record, images: { poster, backdrop, posters: [], backdrops: [] } },
      };
    });
  }

  private cdnUrl(path?: string): string | undefined {
    if (!path) return undefined;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${this.cdnImageUrl}/${path.startsWith('/') ? path.substring(1) : path}`;
  }
}
