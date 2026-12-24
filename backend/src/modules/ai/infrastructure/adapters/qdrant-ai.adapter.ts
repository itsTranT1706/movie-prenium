import { Injectable, Logger } from '@nestjs/common';
import { AIRecommendationPort, RecommendationContext, AIRecommendation } from '../../domain/ports/ai-recommendation.port';
import { Movie } from '../../../movie/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { QdrantService } from '../../../movie/infrastructure/services/qdrant.service';

@Injectable()
export class QdrantAIAdapter implements AIRecommendationPort {
  private readonly logger = new Logger(QdrantAIAdapter.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly qdrantService: QdrantService,
  ) {}

  async getPersonalizedRecommendations(
    userId: string,
    context?: RecommendationContext,
  ): Promise<AIRecommendation[]> {
    this.logger.debug(`Fetching personalized recommendations for user ${userId}`);
    const limit = 10; // Default limit

    try {
      // 1. Fetch user embedding from PostgreSQL
      const userResult = await this.prisma.$queryRaw<{ userEmbedding: string }[]>`
        SELECT "userEmbedding"::text FROM users WHERE id = ${userId}
      `;

      if (!userResult || userResult.length === 0 || !userResult[0].userEmbedding) {
        this.logger.debug(`User ${userId} has no embedding. Returning empty.`);
        return [];
      }

      // Parse the string back to a number array
      const embeddingStr = userResult[0].userEmbedding;
      const embeddingArray = JSON.parse(embeddingStr) as number[];

      // 2. Query Qdrant for similar movies
      const similarMoviesData = await this.qdrantService.search(embeddingArray, limit);
      
      if (!similarMoviesData || similarMoviesData.length === 0) {
        return [];
      }

      const movieIds = similarMoviesData.map(m => m.id);

      // 3. Fetch full movie details from PostgreSQL
      const movies = await this.prisma.movie.findMany({
        where: {
          id: { in: movieIds },
          exclusiveOnly: false,
        }
      });

      // 4. Sort movies to match the Qdrant ranking order and map to AIRecommendation
      const sortedRecommendations = similarMoviesData
        .map(qdrantMovie => {
          const dbMovie = movies.find(m => m.id === qdrantMovie.id);
          if (!dbMovie) return null;
          
          return {
            movie: dbMovie as unknown as Movie,
            score: qdrantMovie.score,
            reason: 'Dựa trên lịch sử xem phim của bạn',
          };
        })
        .filter(Boolean) as AIRecommendation[];

      return sortedRecommendations;

    } catch (error: any) {
      this.logger.error(`Error fetching recommendations from Qdrant: ${error.message}`, error.stack);
      return [];
    }
  }

  async findSimilarByEmbedding(movieId: string, limit?: number): Promise<Movie[]> {
    // Stub implementation for now
    return [];
  }

  async explainRecommendation(userId: string, movieId: string): Promise<string> {
    return 'Gợi ý này dựa trên những bộ phim bạn đã xem và yêu thích.';
  }
}
