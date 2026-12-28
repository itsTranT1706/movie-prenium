import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { ShownBanner, shownBanner, TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';
import { UpdateTopBannerDto } from '../dto/top-banner.dto';
import { imageProblem, toBannerChanges } from '../services/banner-fields';

const fail = (message: string) => Result.fail<never>(new Error(message));

@Injectable()
export class UpdateTopBannerUseCase {
  constructor(
    @Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(id: string, dto: UpdateTopBannerDto): Promise<Result<ShownBanner>> {
    const problem = imageProblem(dto);
    if (problem) return fail(problem);
    const existing = await this.banners.findById(id);
    if (!existing) return fail('Top banner not found');
    // Also links a banner made before its movie was in the catalog.
    const relink = dto.slug || (!existing.movieId && existing.slug);
    const movieId = relink ? ((await this.movies.find(relink))?.id ?? null) : undefined;
    return Result.ok(shownBanner(await this.banners.update(id, { ...toBannerChanges(dto), movieId })));
  }
}
