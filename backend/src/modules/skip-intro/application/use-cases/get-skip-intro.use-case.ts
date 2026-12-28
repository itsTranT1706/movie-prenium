import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntro, SkipIntroRepositoryPort } from '../../domain';

@Injectable()
export class GetSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(movieId: string, episodeNumber?: number): Promise<SkipIntro | null> {
    const movie = await this.movies.find(movieId);
    return movie && this.entries.findApproved(movie.id, episodeNumber ?? null);
  }
}
