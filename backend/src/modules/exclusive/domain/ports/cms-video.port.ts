/** What the backend needs from the CMS that stores our own videos. */
export interface CmsTaxon {
  name: string;
  slug: string;
}

export interface CmsMovieSummary {
  id: string;
  slug: string;
  name: string;
  originName: string | null;
  year: number | null;
  tmdbId: string | null;
  tmdbType: string | null;
  posterUrl: string | null;
  hostedEpisodes: number;
}

export interface CmsSource {
  id: string;
  serverName: string;
  protection: 'aes128' | 'drm';
}
export interface CmsEpisode {
  id: string;
  name: string;
  number: number | null;
  /** At the CMS. A CMS that was not updated yet does not send it. */
  thumbUrl?: string | null;
  sources: CmsSource[];
}

export interface CmsMovie extends CmsMovieSummary {
  /** single | series | hoathinh | tvshows */
  type: string | null;
  overview: string | null;
  runtime: number | null;
  releaseDate: string | null;
  seasonNumber: number | null;
  voteAverage: number | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  /** A CMS that was not updated yet does not send it. */
  trailerUrl?: string | null;
  /** Read with toFilmInfo. A CMS that was not updated yet does not send it. */
  info?: unknown;
  genres: CmsTaxon[];
  countries: CmsTaxon[];
  episodes: CmsEpisode[];
}

export interface CmsLicense {
  licenseUrl: string;
  token: string;
  expiresAt: string;
  /** Best quality (lines) with a key, for Widevine L1 and L3 devices; null when one key opens every quality. */
  maxQuality?: { l1: number; l3: number } | null;
}

export interface CmsPlayback {
  /** Signed playlist address, valid until urlExpiresAt. */
  url: string;
  urlExpiresAt: string;
  protection: 'aes128' | 'drm';
  drm: CmsLicense | null;
}

export interface CmsPage {
  items: CmsMovieSummary[];
  page: number;
  pageSize: number;
  total: number;
}

/** The CMS is off, unreachable, slow or misconfigured. Nothing about the cause may reach a user. */
export class CmsUnavailableError extends Error {
  constructor(reason: string) {
    super(`CMS unavailable: ${reason}`);
  }
}

/** Every method throws CmsUnavailableError when the CMS cannot answer; "not there" is null. */
export interface CmsVideoPort {
  readonly enabled: boolean;
  listMovies(query: { search?: string; page?: number }): Promise<CmsPage>;
  getMovie(cmsMovieId: string): Promise<CmsMovie | null>;
  /** What comes out from one day (YYYY-MM-DD) to another. Null at a CMS that was not updated yet. */
  schedule(from: string, to: string): Promise<unknown[] | null>;
  playback(sourceId: string): Promise<CmsPlayback | null>;
  /** Null when the source is gone or is not a DRM video. */
  offlineLicense(sourceId: string): Promise<(CmsLicense & { licenseDurationSec: number }) | null>;
}

export const CMS_VIDEO = Symbol('CMS_VIDEO');
