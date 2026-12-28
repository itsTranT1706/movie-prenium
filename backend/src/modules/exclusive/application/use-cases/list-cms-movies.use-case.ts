import { Inject, Injectable } from '@nestjs/common';
import { CMS_VIDEO, CmsVideoPort, EXCLUSIVE_LINK_REPOSITORY, ExclusiveLinkRepositoryPort } from '../../domain';
import { ListCmsMoviesDto } from '../dto/exclusive.dto';
import { fromCms } from '../services/cms-errors';

/** A page of CMS movies, each with its link or, when it has none, the catalog movie of the same slug. */
@Injectable()
export class ListCmsMoviesUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
  ) {}

  async execute(query: ListCmsMoviesDto) {
    const page = await fromCms(this.cms.listMovies(query));
    const [links, sameSlug] = await Promise.all([
      this.links.findByCmsMovies(page.items.map((item) => item.id)),
      this.links.findCatalogMovies(page.items.map((item) => item.slug)),
    ]);
    const linkOf = new Map(links.map((link) => [link.cmsMovieId, link]));
    const bySlug = new Map(sameSlug.map((movie) => [movie.slug, movie]));
    return {
      ...page,
      items: page.items.map((item) => {
        const link = linkOf.get(item.id) ?? null;
        return { ...item, link, suggestion: link ? null : (bySlug.get(item.slug) ?? null) };
      }),
    };
  }
}
