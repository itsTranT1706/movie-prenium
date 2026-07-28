import { Injectable, Logger, Inject } from '@nestjs/common';
import { Movie } from '@/modules/movie/domain';
import { RecommendationEnginePort } from '../../domain';
import { AIRecommendationPort, AI_RECOMMENDATION } from '../../../ai/domain';

@Injectable()
export class SimpleRecommendationEngine implements RecommendationEnginePort {
  private readonly logger = new Logger(SimpleRecommendationEngine.name);

  constructor(
    @Inject(AI_RECOMMENDATION)
    private readonly aiRecommendation: AIRecommendationPort,
  ) {}

  async getRecommendationsForUser(
    userId: string,
    limit = 10,
  ): Promise<Movie[]> {
    this.logger.log(
      `[RecommendationEngine] Getting recommendations for user: ${userId}, limit: ${limit}`,
    );
    try {
      // 1. Try to get personalized recommendations from AI (Qdrant)
      const aiRecommendations = await this.aiRecommendation.getPersonalizedRecommendations(
        userId,
      );

      // 2. If AI returns results, map them to Movie[] and use them
      if (aiRecommendations && aiRecommendations.length > 0) {
        // Take up to 'limit' movies
        return aiRecommendations.slice(0, limit).map(rec => rec.movie);
      }

      // 3. Fallback Logic: Return empty array for new users (no vector)
      // Frontend will hide the recommendation row.
      this.logger.log(`[RecommendationEngine] No personalized recommendations for user ${userId}, returning empty.`);
      return [];
    } catch (error) {
      this.logger.error(
        `[RecommendationEngine] Error getting recommendations for user ${userId}:`,
        error,
      );
      return [];
    }
  }

  async getSimilarMovies(movieId: string, limit = 10): Promise<Movie[]> {
    this.logger.log(
      `[SIMPLE] Getting similar movies for: ${movieId}, limit: ${limit}`,
    );
    // TODO: Implement similarity logic
    // - Based on genre matching
    // - Based on director/cast
    // - Based on tags
    return [];
  }

  async getTrendingMovies(limit = 10): Promise<Movie[]> {
    this.logger.log(`[SIMPLE] Getting trending movies, limit: ${limit}`);
    // TODO: Implement trending logic
    // - Based on recent views
    // - Based on recent favorites
    // - Based on ratings
    return [];
  }
}
