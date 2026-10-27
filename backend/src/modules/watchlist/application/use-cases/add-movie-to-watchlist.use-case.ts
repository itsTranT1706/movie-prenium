import { Inject, Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Movie } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import {
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  MOVIE_SYNC_PORT,
  MovieSyncPort,
} from '@/modules/movie/domain';

export interface AddMovieToWatchlistInput {
  watchlistId: string;
  userId: string;
  movieId: string;
  externalId?: string;
  movieData?: any;
  note?: string;
}

@Injectable()
export class AddMovieToWatchlistUseCase {
  private readonly logger = new Logger(AddMovieToWatchlistUseCase.name);

  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
    @Inject(MOVIE_CATALOG_READER)
    private readonly catalog: MovieCatalogReaderPort,
    @Inject(MOVIE_SYNC_PORT)
    private readonly movieSync: MovieSyncPort,
  ) {}

  /** A movie by exact slug (never read as a TMDB id, unlike catalog.find). */
  private async findBySlug(slug: string): Promise<Movie | null> {
    const id = await this.catalog.findIdBySlug(slug);
    return id ? this.catalog.findById(id) : null;
  }

  async execute(input: AddMovieToWatchlistInput): Promise<Result<{ movieId: string }>> {
    const watchlist = await this.watchlistRepository.findByIdAndUser(
      input.watchlistId,
      input.userId,
    );
    if (!watchlist) {
      return Result.fail(
        new Error('Không tìm thấy danh sách xem phim hoặc bạn không có quyền.'),
      );
    }

    // Check movie limit (max 20)
    const movieCount = await this.watchlistRepository.countMoviesInWatchlist(
      input.watchlistId,
    );
    if (movieCount >= 20) {
      return Result.fail(
        new Error('Danh sách xem phim này đã đạt giới hạn tối đa 20 phim.'),
      );
    }

    // Resolve movie (same logic as add-favorite)
    let movie = await this.catalog.findById(input.movieId);
    if (!movie && input.externalId) {
      movie = await this.catalog.findByExternalId(input.externalId);
    }
    if (!movie) {
      movie = await this.catalog.findByExternalId(input.movieId);
    }
    if (!movie) {
      movie = await this.findBySlug(input.movieId);
    }
    if (!movie && input.externalId) {
      movie = await this.findBySlug(input.externalId);
    }

    // Still not in the database: the sync cron has not ingested it yet. Client-supplied movieData is never stored.
    if (!movie) {
      const slug = this.slugCandidate(input);
      const syncedId = slug ? await this.movieSync.findIdBySlug(slug) : null;
      if (syncedId) {
        movie = await this.catalog.findById(syncedId);
      }
    }

    if (!movie) {
      return Result.fail(
        new Error('Không tìm thấy phim để thêm.'),
      );
    }

    // Check if movie is already in watchlist
    const exists = await this.watchlistRepository.isMovieInWatchlist(
      input.watchlistId,
      movie.id,
    );
    if (exists) {
      return Result.fail(new Error('Phim đã có sẵn trong danh sách này.'));
    }

    await this.watchlistRepository.addMovie(
      input.watchlistId,
      movie.id,
      input.note,
    );
    return Result.ok({ movieId: movie.id });
  }

  /** The slug to look the movie up by in the database: an explicit slug from the client, else an id that looks like a slug. */
  private slugCandidate(input: AddMovieToWatchlistInput): string | undefined {
    const explicit = input.movieData?.slug;
    if (typeof explicit === 'string' && this.isSlug(explicit)) return explicit;
    return [input.movieId, input.externalId].find((v): v is string => !!v && this.isSlug(v));
  }

  private isSlug(id: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(id)) return false;
    if (/^\d+$/.test(id)) return false;
    return true;
  }
}
