import { Injectable } from '@nestjs/common';
import { MovieRecord, MovieSourcePort, SourceListItem, SourceMovie, Taxon } from '../../domain';
import { KkItem, KkphimClient } from './kkphim.client';

const TV_TYPES = ['series', 'hoathinh', 'tvshows'];

const has = (v?: string | null) => !!v && v.trim() !== '';
const taxa = (list?: KkItem['category']): Taxon[] =>
  (list ?? []).filter((c) => has(c.name)).map((c) => ({ name: c.name!.trim(), slug: c.slug?.trim() ?? '' }));
const people = (list?: string[]) =>
  (list ?? []).map((n) => n?.trim()).filter((n): n is string => !!n && n.toLowerCase() !== 'đang cập nhật');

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
  return (
    item.status === 'completed' ||
    item.status === 'complete' ||
    /hoàn\s*tất|hoan\s*tat|full/i.test(item.episode_current || '')
  );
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
  constructor(private readonly kkphim: KkphimClient) {}

  async fetch(slug: string, { withImages = true } = {}): Promise<SourceMovie | null> {
    const detail = await this.kkphim.detail(slug);
    if (!detail) return null;
    const gallery = withImages ? await this.kkphim.images(slug) : null;
    return {
      record: toRecord(detail.movie),
      images: {
        ...this.mainImages(detail.movie),
        posters: gallery?.posters ?? [],
        backdrops: gallery?.backdrops ?? [],
      },
    };
  }

  async recentlyUpdated(page: number): Promise<SourceListItem[]> {
    return (await this.kkphim.recentlyUpdated(page)).map((item) => {
      const images = this.mainImages(item);
      const record = toRecord(item);
      // Shown until the full ingest re-hosts the pictures, so a card is never blank.
      record.posterUrl = images.poster;
      record.backdropUrl = images.backdrop;
      return {
        slug: item.slug,
        name: item.name,
        kind: item.type,
        episodeCurrent: item.episode_current,
        lang: item.lang,
        status: item.status,
        tmdbId: record.tmdbId,
        modifiedAt: record.modifiedAt!,
        stub: { record, images: { ...images, posters: [], backdrops: [] } },
      };
    });
  }

  private mainImages(item: KkItem) {
    return { poster: this.kkphim.imageUrl(item.poster_url), backdrop: this.kkphim.imageUrl(item.thumb_url) };
  }
}
