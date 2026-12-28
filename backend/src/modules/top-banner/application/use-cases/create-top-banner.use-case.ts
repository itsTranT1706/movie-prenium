import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { ShownBanner, shownBanner, TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';
import { CreateTopBannerDto } from '../dto/top-banner.dto';
import { imageProblem, toBannerChanges } from '../services/banner-fields';

const fail = (message: string) => Result.fail<never>(new Error(message));

@Injectable()
export class CreateTopBannerUseCase {
  constructor(
    @Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(dto: CreateTopBannerDto): Promise<Result<ShownBanner>> {
    const problem = imageProblem(dto);
    if (problem) return fail(problem);
    if (dto.externalId && (await this.banners.existsByExternalId(dto.externalId))) {
      return fail('Banner with this externalId already exists');
    }
    const banner = await this.banners.create({
      ...toBannerChanges(dto),
      title: dto.title,
      externalId: dto.externalId || null,
      movieId: (await this.movies.find(dto.slug))?.id,
    });
    return Result.ok(shownBanner(banner));
  }
}
