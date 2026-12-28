import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_INGEST, MovieIngestPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { ShownBanner, shownBanner, TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';

const fail = (message: string) => Result.fail<never>(new Error(message));

/** Fetches the movie of a banner from the source again. The banner shows the new texts by itself. */
@Injectable()
export class RefreshTopBannerUseCase {
  constructor(
    @Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort,
    @Inject(MOVIE_INGEST) private readonly source: MovieIngestPort,
  ) {}

  async execute(id: string): Promise<Result<ShownBanner>> {
    const banner = await this.banners.findById(id);
    if (!banner) return fail('Top banner not found');
    if (!banner.slug) return fail('Banner has no slug to fetch from source');
    const movie = await this.source.ingest(banner.slug);
    if (!movie) return fail(`Could not find "${banner.slug}" on any provider`);
    return Result.ok(shownBanner(await this.banners.update(id, { movieId: movie.id })));
  }
}
