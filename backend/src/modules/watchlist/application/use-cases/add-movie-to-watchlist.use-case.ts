import { Inject, Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import {
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
  Movie,
} from '@/modules/movie/domain';
import { toStoredImagePath, withoutTmdbLink } from '@/shared/infrastructure/cdn/cdn.util';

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
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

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
    let movie = await this.movieRepository.findById(input.movieId);
    if (!movie && input.externalId) {
      movie = await this.movieRepository.findByExternalId(input.externalId);
    }
    if (!movie) {
      movie = await this.movieRepository.findByExternalId(input.movieId);
    }
    if (!movie) {
      movie = await this.movieRepository.findBySlug(input.movieId);
    }
    if (!movie && input.externalId) {
      movie = await this.movieRepository.findBySlug(input.externalId);
    }

    // If movieData is provided, create new movie
    if (!movie && input.movieData) {
      const rawExternalId =
        input.movieData.externalId || input.externalId || input.movieId;
      const isInputSlug = this.isSlug(rawExternalId);
      const resolvedSlug =
        input.movieData.slug || (isInputSlug ? rawExternalId : undefined);

      // Strictly validate externalId: must be numeric (TMDB ID)
      let resolvedExternalId = input.movieData.externalId || input.externalId;
      if (resolvedExternalId && !/^\d+$/.test(resolvedExternalId)) {
        resolvedExternalId = undefined;
      }

      // If still no externalId and the movieId is numeric, use it
      if (!resolvedExternalId && /^\d+$/.test(input.movieId)) {
        resolvedExternalId = input.movieId;
      }

      const newMovie = Movie.create(uuidv4(), {
        externalId: resolvedExternalId,
        slug: resolvedSlug,
        title: input.movieData.title,
        originalTitle: input.movieData.originalTitle,
        mediaType: input.movieData.mediaType || 'movie',
        description: input.movieData.description,
        posterUrl: toStoredImagePath(withoutTmdbLink(input.movieData.posterUrl)),
        backdropUrl: toStoredImagePath(withoutTmdbLink(input.movieData.backdropUrl)),
        trailerUrl: input.movieData.trailerUrl,
        releaseDate: input.movieData.releaseDate
          ? new Date(input.movieData.releaseDate)
          : undefined,
        duration: input.movieData.duration,
        rating: input.movieData.rating,
        genres: input.movieData.genres || [],
        imdbId: input.movieData.imdbId,
        originalLanguage: input.movieData.originalLanguage,
        provider: input.movieData.provider || 'tmdb',
        streamUrl: input.movieData.streamUrl,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      movie = await this.movieRepository.save(newMovie);
    }

    if (!movie) {
      return Result.fail(
        new Error('Không tìm thấy phim để thêm và không có dữ liệu để tạo.'),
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

  private isSlug(id: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(id)) return false;
    if (/^\d+$/.test(id)) return false;
    return true;
  }
}
