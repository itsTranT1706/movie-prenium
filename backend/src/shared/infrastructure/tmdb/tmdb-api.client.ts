import { Injectable } from '@nestjs/common';
import { TMDBConfigService } from './tmdb.config';
import type {
  TmdbCollection,
  TmdbCredit,
  TmdbCredits,
  TmdbCrewMember,
  TmdbImages,
  TmdbMovie,
  TmdbPage,
  TmdbPerson,
  TmdbShow,
  TmdbVideo,
} from './tmdb.types';

const TIMEOUT_MS = 8000;
const LANGUAGE = 'vi-VN,en-US';
const YOUTUBE_WATCH_URL = 'https://www.youtube.com/watch?v=';

type Id = number | string;
type Params = Record<string, string | number>;
type MediaType = 'movie' | 'tv';

/** Carries the status only: the address of a TMDB request holds our API key. */
export class TmdbApiError extends Error {
  constructor(
    readonly endpoint: string,
    readonly status: number,
  ) {
    super(`TMDB answered ${status} for ${endpoint}`);
  }
}

/** The part of the TMDB API we use. Every method throws when TMDB fails or takes too long. */
@Injectable()
export class TMDBApiClient {
  constructor(private readonly config: TMDBConfigService) {}

  searchMovies(query: string): Promise<TmdbPage<TmdbMovie>> {
    return this.get('/search/movie', { query });
  }

  getPopularPeople(page = 1): Promise<TmdbPage<TmdbPerson>> {
    return this.get('/person/popular', { page });
  }

  getMovieDetails(id: Id): Promise<TmdbMovie> {
    return this.get(`/movie/${id}`);
  }

  getTVShowDetails(id: Id): Promise<TmdbShow> {
    return this.get(`/tv/${id}`);
  }

  getImages(type: MediaType, id: Id): Promise<TmdbImages> {
    return this.get(`/${type}/${id}/images`, { include_image_language: 'en,vi,null' });
  }

  getCredits(type: MediaType, id: Id): Promise<TmdbCredits> {
    return this.get(`/${type}/${id}/credits`);
  }

  /** The crew of every episode of a season. TMDB credits the directors of a show there, not on the show. */
  async getSeasonCrew(id: Id, season: number): Promise<TmdbCrewMember[]> {
    const { episodes } = await this.get<{ episodes?: { crew?: TmdbCrewMember[] }[] }>(`/tv/${id}/season/${season}`);
    return (episodes ?? []).flatMap((episode) => episode.crew ?? []);
  }

  /** Address of the trailer on YouTube, an official one first. No language: most trailers exist in English only. */
  async getTrailerUrl(type: MediaType, id: Id): Promise<string | undefined> {
    const { results } = await this.get<{ results: TmdbVideo[] }>(`/${type}/${id}/videos`, {}, null);
    const trailers = results.filter((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
    const best = trailers.find((v) => v.official) ?? trailers[0];
    return best && `${YOUTUBE_WATCH_URL}${best.key}`;
  }

  async getPersonCredits(id: Id): Promise<TmdbCredit[]> {
    return (await this.get<{ cast?: TmdbCredit[] }>(`/person/${id}/combined_credits`)).cast ?? [];
  }

  getPersonDetails(id: Id, language = LANGUAGE): Promise<TmdbPerson> {
    return this.get(`/person/${id}`, {}, language);
  }

  getCollection(id: Id): Promise<TmdbCollection> {
    return this.get(`/collection/${id}`);
  }

  private async get<T>(endpoint: string, params: Params = {}, language: string | null = LANGUAGE): Promise<T> {
    const url = new URL(this.config.baseUrl + endpoint);
    url.searchParams.set('api_key', this.config.apiKey);
    if (language) url.searchParams.set('language', language);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));

    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new TmdbApiError(endpoint, response.status);
    return (await response.json()) as T;
  }
}
