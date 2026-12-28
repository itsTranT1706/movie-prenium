import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_CACHE, MovieCachePort } from '@/modules/movie/domain';
import { EXCLUSIVE_LINK_REPOSITORY, ExclusiveLinkRepositoryPort } from '../../domain';

/** The catalog movie stays; one that only the CMS had is hidden until it is linked again. */
@Injectable()
export class RemoveExclusiveLinkUseCase {
  constructor(
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
  ) {}

  async execute(id: string): Promise<void> {
    await this.links.delete(id);
    await this.cache.clear();
  }
}
