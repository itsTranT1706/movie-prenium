import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_CACHE, MOVIE_CATALOG_WRITER, MovieCachePort, MovieCatalogWriterPort } from '@/modules/movie/domain';
import { AppError, toFilmInfo } from '@/shared/domain';
import {
  CMS_VIDEO,
  CmsVideoPort,
  EXCLUSIVE_LINK_REPOSITORY,
  ExclusiveLink,
  ExclusiveLinkRepositoryPort,
} from '../../domain';
import { LinkMovieDto } from '../dto/exclusive.dto';
import { fromCms } from '../services/cms-errors';
import { ExclusiveMovieFactory } from '../services/exclusive-movie.factory';

/** Links a movie of our CMS to one of the catalog, or to a new one made from it. */
@Injectable()
export class LinkCmsMovieUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    private readonly factory: ExclusiveMovieFactory,
  ) {}

  async execute(input: LinkMovieDto, adminId?: string): Promise<ExclusiveLink> {
    const cmsMovie = await fromCms(this.cms.getMovie(input.cmsMovieId));
    if (!cmsMovie) throw new NotFoundException('Không tìm thấy phim này trong CMS');
    // Before a movie is made for it, not only when the link is written.
    if ((await this.links.findByCmsMovies([cmsMovie.id])).length) {
      throw new AppError(409, 'ALREADY_LINKED', 'Phim đã được liên kết');
    }
    if (input.movieId && !(await this.links.isInCatalog(input.movieId))) {
      throw new BadRequestException('Phim được chọn không có trong danh mục');
    }
    const movieId = input.movieId ?? (await this.factory.create(cmsMovie, !!input.createAnyway));
    const info = toFilmInfo(cmsMovie.info);
    const link = await this.links.create({ cmsMovieId: cmsMovie.id, movieId, linkedBy: adminId, info });
    await this.catalog.refreshLanguages(movieId);
    await this.cache.clear();
    return link;
  }
}
