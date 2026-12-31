import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_CACHE, MOVIE_CATALOG_WRITER, MovieCachePort, MovieCatalogWriterPort } from '@/modules/movie/domain';
import { AppError, toFilmInfo } from '@/shared/domain';
import {
  CMS_VIDEO,
  CmsVideoPort,
  EXCLUSIVE_LINK_REPOSITORY,
  ExclusiveLink,
  ExclusiveLinkRepositoryPort,
} from '../../domain';
import { fromCms } from '../services/cms-errors';
import { ExclusiveMovieFactory } from '../services/exclusive-movie.factory';

/**
 * Brings the details an admin changed in the CMS to the movie on the web. One that KKPhim has too keeps KKPhim's title,
 * pictures and cast; it gets only what KKPhim does not know: age rating, scores and awards.
 */
@Injectable()
export class RefreshExclusiveMovieUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    private readonly factory: ExclusiveMovieFactory,
  ) {}

  async execute(linkId: string): Promise<ExclusiveLink> {
    const link = await this.links.findById(linkId);
    if (!link) throw new AppError(404, 'LINK_NOT_FOUND', 'Không tìm thấy liên kết');
    const cmsMovie = await fromCms(this.cms.getMovie(link.cmsMovieId));
    if (!cmsMovie) throw new NotFoundException('Không tìm thấy phim này trong CMS');
    await this.links.saveInfo(link.id, toFilmInfo(cmsMovie.info));
    await this.factory.refresh(link.movieId, link.movie.slug ?? cmsMovie.slug, cmsMovie);
    await this.catalog.refreshLanguages(link.movieId);
    await this.cache.clear();
    return (await this.links.findById(linkId)) ?? link;
  }
}
