import { Inject, Injectable, Logger } from '@nestjs/common';
import { MOVIE_VECTORS, MovieVectorsPort } from '@/modules/movie/domain';
import { RecommendedMovie, TASTE_REPOSITORY, TasteRepositoryPort } from '../../domain';

/** Movies closest in meaning to what a user watched and liked (see UserEmbeddingService). */
@Injectable()
export class GetRecommendationsUseCase {
  private readonly logger = new Logger(GetRecommendationsUseCase.name);

  constructor(
    @Inject(TASTE_REPOSITORY) private readonly tastes: TasteRepositoryPort,
    @Inject(MOVIE_VECTORS) private readonly vectors: MovieVectorsPort,
  ) {}

  /** Empty for a new user or while the vector store is down: the clients then hide the row. */
  async execute(userId: string, limit: number): Promise<RecommendedMovie[]> {
    try {
      const taste = await this.tastes.findTaste(userId);
      const matches = taste ? await this.vectors.search(taste, limit) : [];
      if (!matches.length) return [];
      const movies = new Map((await this.tastes.findMovies(matches.map((m) => m.id))).map((m) => [m.id, m]));
      return matches.flatMap(({ id }) => movies.get(id) ?? []);
    } catch (error) {
      this.logger.error(`No recommendations for ${userId}`, (error as Error).stack);
      return [];
    }
  }
}
