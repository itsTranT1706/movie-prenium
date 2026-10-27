import { Injectable, Inject, Logger } from '@nestjs/common';
import {
  CURATED_MOVIE_REPOSITORY,
  ICuratedMovieRepository,
  CuratedMovie,
} from '../domain';
import { MOVIE_SYNC_PORT, MovieSyncPort } from '@/modules/movie/domain';

@Injectable()
export class BulkAddCuratedMoviesUseCase {
  private readonly logger = new Logger(BulkAddCuratedMoviesUseCase.name);

  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY)
    private readonly repository: ICuratedMovieRepository,
    @Inject(MOVIE_SYNC_PORT)
    private readonly movieSyncService: MovieSyncPort,
  ) {}

  async execute(movies: any[]) {
    try {
      // Find current max order for this listKey to append
      const listKey = movies[0]?.listKey;
      if (!listKey) return { isFailure: false, value: [] };

      const existingMovies = await this.repository.findByListKey(
        listKey,
        false,
      );
      let nextOrder =
        existingMovies.length > 0
          ? Math.max(...existingMovies.map((m) => m.order || 0)) + 1
          : 0;

      const results: CuratedMovie[] = [];
      let skippedCount = 0;

      for (const movieData of movies) {
        // externalId must be purely numeric (TMDB ID) — otherwise discard
        const externalId =
          movieData.externalId && /^\d+$/.test(String(movieData.externalId))
            ? String(movieData.externalId)
            : undefined;

        // Check if already exists in this list to avoid duplicates
        const lookupId = externalId || movieData.slug;
        if (!lookupId) continue;

        const existing = externalId
          ? await this.repository.findByExternalId(listKey, externalId)
          : null;
        if (!existing) {
          // Sync movie to movies table if slug exists
          let movieId: string | null = null;
          if (movieData.slug) {
            try {
              movieId = await this.movieSyncService.findIdBySlug(movieData.slug);
            } catch (e: any) {
              this.logger.warn(
                `Failed to sync movie ${movieData.slug}: ${e.message}`,
              );
            }
          }

          const created = await this.repository.create({
            externalId,
            movieId: movieId || undefined,
            listKey,
            order: nextOrder++,
            isActive: movieData.isActive,
            ageRating: movieData.ageRating,
            category: movieData.category,
          });
          results.push(created);
        } else {
          skippedCount++;
        }
      }

      return {
        isFailure: false,
        value: {
          added: results,
          addedCount: results.length,
          skippedCount,
        },
      };
    } catch (error: any) {
      return {
        isFailure: true,
        error: {
          message: error.message || 'Failed to bulk add curated movies',
        },
      };
    }
  }
}
