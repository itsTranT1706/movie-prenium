import type { ActorProfile } from '../entities/actor-profile.entity';
import type { MovieCastMember } from '../entities/movie-cast.entity';
import type { MovieCollection } from '../entities/movie-collection.entity';
import type { Movie } from '../entities/movie.entity';

/** Facts about movies from TMDB. A failed lookup answers null or an empty list: TMDB only ever adds to a movie. */
export interface MovieMetadataPort {
  getMovieDetails(id: string): Promise<Movie | null>;
  getTVShowDetails(id: string): Promise<Movie | null>;
  getMovieCast(id: string, type?: 'movie' | 'tv'): Promise<MovieCastMember[]>;
  /** Names of the directors, each once. Those of a show are known per season. */
  getDirectors(id: string, type: 'movie' | 'tv', season?: number): Promise<string[]>;
  /** Films and shows of an actor that have pictures to show. */
  getMoviesByActor(actorId: string): Promise<Movie[]>;
  getActorProfile(actorId: string, language?: string): Promise<ActorProfile | null>;
  /** The series of films [movieId] is part of; null when it stands alone. */
  collectionOf(movieId: string): Promise<MovieCollection | null>;
}

export const MOVIE_METADATA = Symbol('MOVIE_METADATA');
