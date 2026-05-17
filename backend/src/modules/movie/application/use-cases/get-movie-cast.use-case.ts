import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  MovieProviderPort,
  MOVIE_PROVIDER,
  MovieRepositoryPort,
  MOVIE_REPOSITORY,
} from '../../domain';
import { MovieCastDTO } from '../dtos/movie-cast.dto';
import { TMDBMovieProvider } from '../../infrastructure/adapters/tmdb-movie.provider';
import { KKPhimMovieProvider } from '../../infrastructure/adapters';
import { PrismaService } from '@/shared/infrastructure/prisma';

@Injectable()
export class GetMovieCastUseCase {
  private readonly logger = new Logger(GetMovieCastUseCase.name);

  constructor(
    private readonly kkphimProvider: KKPhimMovieProvider,
    private readonly tmdbProvider: TMDBMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  async execute(movieId: string): Promise<Result<MovieCastDTO[]>> {
    try {
      this.logger.debug(`Fetching cast for movie: ${movieId}`);

      // 1. Resolve TMDB ID (check KKPhim and DB)
      const tmdbId = await this.resolveTmdbId(movieId);
      
      if (tmdbId) {
        const mediaType = await this.detectMediaType(movieId);
        const tmdbCast = await this.tmdbProvider.getMovieCast(tmdbId, mediaType);
        
        if (tmdbCast && tmdbCast.length > 0) {
          return Result.ok(tmdbCast);
        }
      }

      // 2. Fallback to source names from KKPhim
      const kkMovie = await this.kkphimProvider.getMovieDetails(movieId);
      const sourceNames = kkMovie ? this.normalizeCastToStringArray(kkMovie.cast) : [];
      
      return Result.ok(this.buildFallbackCast(sourceNames));
    } catch (error) {
      this.logger.error(`Failed to get cast for movie ${movieId}: ${error.message}`);
      return Result.fail(error as Error);
    }
  }

  private normalizeCastToStringArray(cast: unknown): string[] {
    if (Array.isArray(cast)) {
      return cast
        .filter((n): n is string => typeof n === 'string')
        .map((n) => n.trim())
        .filter(Boolean);
    }
    if (typeof cast === 'string' && cast.trim()) {
      return cast.split(',').map((n) => n.trim()).filter(Boolean);
    }
    return [];
  }

  private async resolveTmdbId(movieId: string): Promise<string | null> {
    const isNumeric = (s: any) => s && /^\d+$/.test(String(s));
    if (isNumeric(movieId)) return String(movieId);

    // 1. Try KKPhim
    try {
      const kkMovie = await this.kkphimProvider.getMovieDetails(movieId);
      if (kkMovie?.externalId && isNumeric(kkMovie.externalId)) {
        return String(kkMovie.externalId);
      }
    } catch (e) {}

    // 2. Try DB
    try {
      const dbMovie = await this.movieRepository.findBySlug(movieId);
      if (dbMovie?.externalId && isNumeric(dbMovie.externalId)) {
        return String(dbMovie.externalId);
      }
    } catch (e) {}

    return null;
  }

  private async detectMediaType(movieId: string): Promise<'movie' | 'tv'> {
    try {
      const kk = await this.kkphimProvider.getMovieDetails(movieId);
      if (kk?.mediaType) return kk.mediaType === 'tv' ? 'tv' : 'movie';
    } catch (e) {}
    return 'movie';
  }

  private buildFallbackCast(names: string[]): MovieCastDTO[] {
    return names.map(
      (name, index) =>
        new MovieCastDTO({
          id: index,
          name,
          originalName: name,
          character: 'Actor',
          profileUrl: null,
          order: index,
        }),
    );
  }
}
