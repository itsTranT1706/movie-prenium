import { Inject, Injectable } from '@nestjs/common';
import { isDeepStrictEqual } from 'util';
import { MOVIE_CACHE, MOVIE_CATALOG_WRITER, MovieCachePort, MovieCatalogWriterPort } from '@/modules/movie/domain';
import { toFilmInfo } from '@/shared/domain';
import { CMS_VIDEO, CmsVideoPort, EXCLUSIVE_LINK_REPOSITORY, ExclusiveLinkRepositoryPort } from '../../domain';
import { hostedVideoOf } from '../services/exclusive-movie.factory';

/**
 * Follows the videos of the CMS: sound tracks, quality, number of episodes, and the scores kept with them. Titles and
 * pictures change only when an admin asks for it (RefreshExclusiveMovieUseCase).
 */
@Injectable()
export class SyncExclusiveMoviesUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
  ) {}

  /** How many movies changed. Throws when the CMS cannot be reached. */
  async execute(): Promise<number> {
    if (!this.cms.enabled) return 0;
    let changed = 0;
    try {
      for (const link of await this.links.findActive()) {
        const movie = await this.cms.getMovie(link.cmsMovieId);
        // Without a video for now, or deleted: what to do with it is for an admin to decide.
        if (!movie) continue;
        const info = toFilmInfo(movie.info);
        const hasNewInfo = movie.info !== undefined && !isDeepStrictEqual(info, link.info);
        if (hasNewInfo) await this.links.saveInfo(link.id, info);
        const hasNewVideo = await this.catalog.updateHostedVideo(link.movieId, hostedVideoOf(movie));
        const hasNewLanguages = await this.catalog.refreshLanguages(link.movieId);
        if (hasNewInfo || hasNewVideo || hasNewLanguages) changed++;
      }
    } finally {
      // Also when the CMS went off halfway: the movies before that did change.
      if (changed) await this.cache.clear();
    }
    return changed;
  }
}
