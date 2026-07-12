import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';
import { TMDBMovieProvider } from '@/modules/movie/infrastructure/adapters';
import {
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
} from '@/modules/movie/domain/ports/movie.repository.port';

@Injectable()
export class GetReviewDetailUseCase {
  private readonly logger = new Logger(GetReviewDetailUseCase.name);

  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly tmdbProvider: TMDBMovieProvider,
  ) {}

  async execute(
    slug: string,
  ): Promise<Result<{ post: ReviewPost; movieData?: any }>> {
    try {
      const post = await this.reviewRepository.findBySlug(slug);

      if (!post) {
        return Result.fail(new Error('Review not found'));
      }

      let movieData: any = null;

      // Enrich with local movie data if slug exists
      if (post.movieSlug) {
        const localMovie = await this.movieRepository.findBySlug(
          post.movieSlug,
        );
        if (localMovie) {
          movieData = { ...localMovie.getProps(), source: 'local' };
        }
      }

      // Further enrich with TMDB if tmdbId exists and we don't have enough data
      if (post.tmdbId) {
        try {
          const tmdbMovie = await this.tmdbProvider.getMovieDetails(
            post.tmdbId.toString(),
          );
          if (tmdbMovie) {
            movieData = {
              ...(movieData || {}),
              ...tmdbMovie.getProps(),
              tmdbRating: tmdbMovie.rating,
              source: movieData ? 'hybrid' : 'tmdb',
            };
          }
        } catch (e) {
          this.logger.warn(
            `TMDB enrichment failed for review ${slug}: ${e.message}`,
          );
        }
      }

      return Result.ok({ post, movieData });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
