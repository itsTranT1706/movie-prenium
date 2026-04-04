import {
  Controller,
  Get,
  Query,
  Param,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Public } from '@/modules/auth/infrastructure/decorators/public.decorator';
import {
  SearchMoviesUseCase,
  GetPopularMoviesUseCase,
  GetTopRatedMoviesUseCase,
  GetMovieStreamsUseCase,
  GetCinemaMoviesUseCase,
  GetMoviesByGenreUseCase,
  GetMoviesByCountryUseCase,
  GetTrendingMoviesUseCase,
  GetUpcomingMoviesUseCase,
  GetMovieDetailsUseCase,
  FilterMoviesUseCase,
  GetMovieCastUseCase,
  GetMoviesByActorUseCase,
  GetActorProfileUseCase,
} from '../../application';
import { KKPhimMovieProvider, TMDBMovieProvider } from '../adapters';

@Public()
@Controller('movies')
export class MovieController {
  constructor(
    private readonly searchMoviesUseCase: SearchMoviesUseCase,
    private readonly getPopularMoviesUseCase: GetPopularMoviesUseCase,
    private readonly getTopRatedMoviesUseCase: GetTopRatedMoviesUseCase,
    private readonly getMovieStreamsUseCase: GetMovieStreamsUseCase,
    private readonly getCinemaMoviesUseCase: GetCinemaMoviesUseCase,
    private readonly getMoviesByGenreUseCase: GetMoviesByGenreUseCase,
    private readonly getMoviesByCountryUseCase: GetMoviesByCountryUseCase,
    private readonly getTrendingMoviesUseCase: GetTrendingMoviesUseCase,
    private readonly getUpcomingMoviesUseCase: GetUpcomingMoviesUseCase,
    private readonly getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private readonly filterMoviesUseCase: FilterMoviesUseCase,
    private readonly getMovieCastUseCase: GetMovieCastUseCase,
    private readonly getMoviesByActorUseCase: GetMoviesByActorUseCase,
    private readonly getActorProfileUseCase: GetActorProfileUseCase,
    private readonly kkphimProvider: KKPhimMovieProvider,
    private readonly tmdbProvider: TMDBMovieProvider,
  ) { }

  @Get('search')
  @Public()
  async searchMovies(@Query('q') query: string, @Query('page') page = 1) {
    const result = await this.searchMoviesUseCase.execute({
      query,
      page: Number(page),
    });

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('filter')
  @Public()
  async filterMovies(
    @Query('search') search?: string,
    @Query('genres') genres?: string,
    @Query('countries') countries?: string,
    @Query('yearFrom') yearFrom?: string,
    @Query('yearTo') yearTo?: string,
    @Query('languages') languages?: string,
    @Query('type') type?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 18,
  ) {
    const filters = {
      search: search || undefined,
      genres: genres ? genres.split(',').filter(Boolean) : undefined,
      countries: countries ? countries.split(',').filter(Boolean) : undefined,
      yearFrom: yearFrom ? parseInt(yearFrom) : undefined,
      yearTo: yearTo ? parseInt(yearTo) : undefined,
      languages: languages ? languages.split(',').filter(Boolean) : undefined,
      type: type || undefined,
      page: Number(page),
      limit: Number(limit),
    };

    const result = await this.filterMoviesUseCase.execute(filters);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const { movies, total, page: currentPage, totalPages } = result.value;

    return {
      success: true,
      data: movies.map((movie) => this.toResponse(movie)),
      pagination: {
        total,
        page: currentPage,
        totalPages,
        limit: Number(limit),
      },
    };
  }

  @Get('popular')
  @Public()
  async getPopularMovies(
    @Query('page') page = 1,
    @Query('mediaType') mediaType: 'movie' | 'tv' = 'movie',
  ) {
    const result = await this.getPopularMoviesUseCase.execute(
      Number(page),
      mediaType,
    );

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('top-rated')
  @Public()
  async getTopRatedMovies(
    @Query('page') page = 1,
    @Query('mediaType') mediaType: 'movie' | 'tv' = 'movie',
  ) {
    const result = await this.getTopRatedMoviesUseCase.execute(
      Number(page),
      mediaType,
    );

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('cinema')
  @Public()
  async getCinemaMovies(@Query('page') page = 1, @Query('limit') limit = 24) {
    const movies = await this.getCinemaMoviesUseCase.execute(
      Number(page),
      Number(limit),
    );

    return {
      success: true,
      data: movies.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('anime/trending')
  @Public()
  async getAnimeTrending(@Query('page') page = 1) {
    const movies = await this.tmdbProvider.getAnimeShows(Number(page));

    return {
      success: true,
      data: movies.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('genre/:genre')
  @Public()
  async getMoviesByGenre(
    @Param('genre') genre: string,
    @Query('page') page = 1,
  ) {
    const result = await this.getMoviesByGenreUseCase.execute(
      genre,
      Number(page),
    );

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('country/:country')
  @Public()
  async getMoviesByCountry(
    @Param('country') country: string,
    @Query('page') page = 1,
  ) {
    const result = await this.getMoviesByCountryUseCase.execute(
      country,
      Number(page),
    );

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('trending')
  @Public()
  async getTrendingMovies(
    @Query('timeWindow') timeWindow: 'day' | 'week' = 'week',
  ) {
    const result = await this.getTrendingMoviesUseCase.execute(timeWindow);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('upcoming')
  @Public()
  async getUpcomingMovies(@Query('page') page = 1) {
    const result = await this.getUpcomingMoviesUseCase.execute(Number(page));

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('type/:type')
  @Public()
  async getMoviesByType(@Param('type') type: string, @Query('page') page = 1) {
    try {
      const { movies, totalPages, currentPage } =
        await this.kkphimProvider.getMoviesByType(type, Number(page));

      return {
        success: true,
        data: movies.map((movie) => this.toResponse(movie)),
        pagination: {
          total: movies.length,
          page: currentPage,
          totalPages,
          limit: 24,
        },
      };
    } catch (error) {
      throw new HttpException(
        'Failed to fetch movies by type',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Helper to extract TMDB ID from identifier string if it contains the .tmdb. flag
   * Allows URLs like 'zootopia-2.tmdb.2n9c' to resolve directly to TMDB ID '12345'
   */
  private extractId(identifier: string): string {
    const tmdbMatch = identifier.match(/(.+)\.tmdb\.([0-9a-z]+)$/i);
    if (tmdbMatch) {
      const hashId = tmdbMatch[2];
      const numericId = parseInt(hashId, 36);
      return isNaN(numericId) ? identifier : String(numericId);
    }
    return identifier;
  }

  @Get(':id/streams')
  @Public()
  async getMovieStreams(@Param('id') id: string) {
    const tmdbId = this.extractId(id);
    const result = await this.getMovieStreamsUseCase.execute(tmdbId);

    if (result.isFailure) {
      throw new HttpException('Streaming not available', HttpStatus.NOT_FOUND);
    }

    return {
      success: true,
      data: result.value.map((source) => ({
        provider: source.provider,
        serverName: source.serverName,
        quality: source.quality,
        language: source.language,
        episodes: source.episodes.map((ep) => ({
          episodeNumber: ep.episodeNumber,
          title: ep.title,
          slug: ep.slug,
          streamUrl: ep.streamUrl,
          embedUrl: ep.embedUrl,
        })),
      })),
    };
  }

  @Get(':id')
  @Public()
  async getMovieDetails(
    @Param('id') id: string,
    @Query('preview') preview?: string,
  ) {
    const isPreview = preview === 'true';
    const tmdbId = this.extractId(id);
    const result = await this.getMovieDetailsUseCase.execute(tmdbId, {
      preview: isPreview,
    });

    if (result.isFailure) {
      const errorMessage = result.error.message || 'Movie not found';
      if (errorMessage.includes('Too many requests')) {
        throw new HttpException(
          'Too many requests. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (errorMessage.includes('not found')) {
        throw new HttpException('Movie not found', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    if (!result.value) {
      throw new HttpException('Movie not found', HttpStatus.NOT_FOUND);
    }

    const { movie, sources } = result.value;

    if (isPreview) {
      return {
        success: true,
        data: this.toPreviewResponse(movie),
      };
    }

    return {
      success: true,
      data: {
        ...this.toResponse(movie),
        sources: sources.map((source) => ({
          provider: source.provider,
          serverName: source.serverName,
          quality: source.quality,
          language: source.language,
          episodes: source.episodes.map((ep) => ({
            episodeNumber: ep.episodeNumber,
            title: ep.title,
            slug: ep.slug,
            streamUrl: ep.streamUrl,
            embedUrl: ep.embedUrl,
          })),
        })),
      },
    };
  }

  @Get(':id/cast')
  @Public()
  async getMovieCast(@Param('id') id: string) {
    const tmdbId = this.extractId(id);
    const result = await this.getMovieCastUseCase.execute(tmdbId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value,
    };
  }

  @Get('actor/:actorId')
  @Public()
  async getMoviesByActor(@Param('actorId') actorId: string) {
    const result = await this.getMoviesByActorUseCase.execute(actorId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toResponse(movie)),
    };
  }

  @Get('actor/:actorId/profile')
  @Public()
  async getActorProfile(@Param('actorId') actorId: string) {
    const result = await this.getActorProfileUseCase.execute(actorId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const profile = result.value;

    return {
      success: true,
      data: {
        ...profile,
        movies: profile.movies.map((movie) => this.toResponse(movie)),
      },
    };
  }

  private toPreviewResponse(movie: any) {
    const releaseDate = movie.releaseDate instanceof Date ? movie.releaseDate : 
                       (movie.releaseDate ? new Date(movie.releaseDate) : null);
    
    return {
      id: movie.id,
      externalId: movie.externalId,
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      description: movie.description,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      logoUrl: movie.logoUrl,
      trailerUrl: movie.trailerUrl,
      releaseDate: movie.releaseDate,
      year: releaseDate ? releaseDate.getFullYear() : undefined,
      duration: movie.duration,
      rating: movie.rating,
      genres: movie.genres,
      quality: movie.quality,
      episodeCurrent: movie.episodeCurrent,
    };
  }

  private toResponse(movie: any) {
    const releaseDate = movie.releaseDate instanceof Date ? movie.releaseDate : 
                       (movie.releaseDate ? new Date(movie.releaseDate) : null);

    return {
      id: movie.id,
      externalId: movie.externalId,
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      mediaType: movie.mediaType,
      description: movie.description,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      logoUrl: movie.logoUrl,
      backdrops: movie.backdrops || [],
      posters: movie.posters || [],
      trailerUrl: movie.trailerUrl,
      releaseDate: movie.releaseDate,
      year: releaseDate ? releaseDate.getFullYear() : undefined,
      duration: movie.duration,
      rating: movie.rating,
      genres: movie.genres,
      cast: movie.cast,
      director: movie.director,
      country: movie.country,
      quality: movie.quality,
      lang: movie.lang,
      episodeCurrent: movie.episodeCurrent,
      provider: movie.provider,
    };
  }
}
