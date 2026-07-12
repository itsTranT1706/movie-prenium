import { Movie } from '../entities/movie.entity';
import { ActorProfileDTO } from '../../application/dtos/actor-profile.dto';

/**
 * Movie Provider Port - Abstraction for external movie APIs
 *
 * TODAY: TMDB, OMDB, or other third-party APIs
 * TOMORROW: Self-hosted movie database
 *
 * This port ensures we are PROVIDER-AGNOSTIC
 */
export interface MovieProviderPort {
  searchMovies(query: string): Promise<Movie[]>;
  searchMoviesWithCount?(
    query: string,
    page?: number,
  ): Promise<{ items: Movie[]; total: number }>;
  getMovieDetails(externalId: string): Promise<Movie | null>;
  getMovieDetailsByTmdbId?(
    tmdbId: string,
    mediaType: 'movie' | 'tv',
  ): Promise<Movie | null>;
  getPopularMovies(page?: number, mediaType?: 'movie' | 'tv'): Promise<Movie[]>;
  getTopRatedMovies(
    page?: number,
    mediaType?: 'movie' | 'tv',
  ): Promise<Movie[]>;
  getMoviesByGenre(
    genre: string,
    page?: number,
  ): Promise<
    Movie[] | { movies: Movie[]; totalPages: number; currentPage: number }
  >;
  getTrendingMovies(timeWindow?: 'day' | 'week'): Promise<Movie[]>;
  getUpcomingMovies(page?: number): Promise<Movie[]>;
  getCinemaMovies?(page?: number, limit?: number): Promise<Movie[]>;
  getMovieCast?(id: string, mediaType?: 'movie' | 'tv'): Promise<any[]>;
  getMoviesByActor?(actorId: string): Promise<Movie[]>;
  getActorProfile?(actorId: string): Promise<any | null>;
  getMovieCollection?(collectionId: number): Promise<any | null>;
  belongsToCollection?(
    movieId: string,
  ): Promise<{ id: number; name: string } | null>;
}

export const MOVIE_PROVIDER = Symbol('MOVIE_PROVIDER');
