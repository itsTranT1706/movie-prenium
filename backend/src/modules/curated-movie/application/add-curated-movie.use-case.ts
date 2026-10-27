import { Injectable, Inject, Logger } from '@nestjs/common';
import {
  CURATED_MOVIE_REPOSITORY,
  ICuratedMovieRepository,
  CuratedMovie,
} from '../domain';
import { MOVIE_SYNC_PORT, MovieSyncPort } from '@/modules/movie/domain';

export interface AddCuratedMovieInput {
  listKey: string;
  externalId?: string;
  slug?: string;
  order?: number;
  isActive?: boolean;
  ageRating?: string;
  category?: string;
}

@Injectable()
export class AddCuratedMovieUseCase {
  private readonly logger = new Logger(AddCuratedMovieUseCase.name);

  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY)
    private readonly repository: ICuratedMovieRepository,
    @Inject(MOVIE_SYNC_PORT)
    private readonly movieSyncService: MovieSyncPort,
  ) {}

  private sanitizeExternalId(id?: string): string | null | undefined {
    if (!id) return undefined;
    // externalId must be purely numeric (TMDB ID) — otherwise discard
    return /^\d+$/.test(id) ? id : undefined;
  }

  async execute(input: AddCuratedMovieInput) {
    try {
      const externalId = this.sanitizeExternalId(input.externalId);

      // Check if movie already exists in this specific list
      if (externalId) {
        const existing = await this.repository.findByExternalId(
          input.listKey,
          externalId,
        );
        if (existing) {
          return {
            isFailure: true,
            error: {
              message: `Movie already exists in the ${input.listKey} list`,
            },
          };
        }
      }

      // If no externalId, dedup by slug
      if (!externalId && input.slug) {
        const existingBySlug = await this.repository.findBySlug(input.slug);
        if (existingBySlug?.listKey === input.listKey) {
          return {
            isFailure: true,
            error: {
              message: `Movie with slug "${input.slug}" already exists in the ${input.listKey} list`,
            },
          };
        }
      }

      // Link to an existing movies row (written by the sync cron) if slug provided
      let movieId: string | null = null;
      if (input.slug) {
        movieId = await this.movieSyncService.findIdBySlug(input.slug);
        if (movieId) {
          this.logger.log(
            `Linked curated movie to movies table: ${input.slug} → ${movieId}`,
          );
        }
      }

      const movie = await this.repository.create({
        externalId,
        movieId: movieId || undefined,
        listKey: input.listKey,
        order: input.order,
        isActive: input.isActive,
        ageRating: input.ageRating,
        category: input.category,
      });

      return { isFailure: false, value: movie };
    } catch (error: any) {
      this.logger.error(`Failed to add curated movie: ${error.message}`);
      return {
        isFailure: true,
        error: {
          message: error.message || 'Failed to add movie to curated list',
        },
      };
    }
  }
}
