import { Inject, Injectable } from '@nestjs/common';
import { Movie } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '@/modules/movie/domain';

export interface GetWatchlistsContainingMovieInput {
  userId: string;
  movieId: string; // Internal ID, external ID, or slug
}

@Injectable()
export class GetWatchlistsContainingMovieUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
    @Inject(MOVIE_CATALOG_READER)
    private readonly catalog: MovieCatalogReaderPort,
  ) {}

  /** A movie by exact slug (never read as a TMDB id, unlike catalog.find). */
  private async findBySlug(slug: string): Promise<Movie | null> {
    const id = await this.catalog.findIdBySlug(slug);
    return id ? this.catalog.findById(id) : null;
  }

  async execute(
    input: GetWatchlistsContainingMovieInput,
  ): Promise<Result<string[]>> {
    // Resolve internal movie ID
    let resolvedMovieId = input.movieId;
    let movie = await this.catalog.findById(input.movieId);
    if (!movie) {
      movie = await this.catalog.findByExternalId(input.movieId);
    }
    if (!movie) {
      movie = await this.findBySlug(input.movieId);
    }
    if (movie) {
      resolvedMovieId = movie.id;
    } else {
      // If the movie is not in our DB, then it cannot be in any watchlist
      return Result.ok([]);
    }

    const listIds =
      await this.watchlistRepository.findWatchlistsContainingMovie(
        input.userId,
        resolvedMovieId,
      );
    return Result.ok(listIds);
  }
}
