import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  TMDBApiClient,
  TMDBConfigService,
  TmdbCredit,
  TmdbImage,
  TmdbImages,
  TmdbMovie,
  TmdbShow,
} from '@/shared/infrastructure/tmdb';
import { isLatin } from '@/shared/utils/is-latin';
import { ActorProfile, Movie, MovieCastMember, MovieCollection, MovieMetadataPort, MovieProps } from '../../domain';

const NO_IMAGES: TmdbImages = { backdrops: [], logos: [], posters: [] };
const dateOf = (text?: string | null) => (text ? new Date(text) : undefined);

@Injectable()
export class TMDBMovieProvider implements MovieMetadataPort {
  private readonly logger = new Logger(TMDBMovieProvider.name);

  constructor(
    private readonly client: TMDBApiClient,
    private readonly config: TMDBConfigService,
  ) {}

  getMovieDetails(id: string): Promise<Movie | null> {
    return this.orElse(null, async () => {
      const [movie, extras] = await Promise.all([this.client.getMovieDetails(id), this.extras('movie', id)]);
      return this.fromMovie(movie, extras.images, extras.trailerUrl);
    });
  }

  getTVShowDetails(id: string): Promise<Movie | null> {
    return this.orElse(null, async () => {
      const [show, extras] = await Promise.all([this.client.getTVShowDetails(id), this.extras('tv', id)]);
      return this.fromShow(show, extras.images, extras.trailerUrl);
    });
  }

  getMovieCast(id: string, type: 'movie' | 'tv' = 'movie'): Promise<MovieCastMember[]> {
    return this.orElse([], async () =>
      (await this.client.getCredits(type, id)).cast.map(
        (member) =>
          new MovieCastMember({
            id: member.id,
            name: member.name,
            originalName: member.original_name,
            character: member.character,
            profileUrl: this.config.getImageUrl(member.profile_path) ?? null,
            order: member.order,
          }),
      ),
    );
  }

  getDirectors(id: string, type: 'movie' | 'tv', season = 1): Promise<string[]> {
    return this.orElse([], async () => {
      const crew =
        type === 'tv' ? await this.client.getSeasonCrew(id, season) : (await this.client.getCredits(type, id)).crew;
      const directors = crew.filter((member) => member.job === 'Director');
      return [...new Set(directors.map(({ name, original_name }) => (isLatin(name) ? name : original_name || name)))];
    });
  }

  getMoviesByActor(actorId: string): Promise<Movie[]> {
    return this.orElse([], async () =>
      (await this.client.getPersonCredits(actorId))
        .filter((credit) => credit.poster_path && credit.backdrop_path)
        .map((credit) => this.fromCredit(credit)),
    );
  }

  getActorProfile(actorId: string, language = 'vi-VN'): Promise<ActorProfile | null> {
    return this.orElse(null, async () => {
      const person = await this.client.getPersonDetails(actorId, language);
      return new ActorProfile({
        id: person.id,
        name: person.name,
        biography: person.biography,
        birthday: person.birthday,
        deathday: person.deathday,
        placeOfBirth: person.place_of_birth,
        profileUrl: this.config.getImageUrl(person.profile_path) ?? null,
        knownForDepartment: person.known_for_department,
        movies: [],
      });
    });
  }

  collectionOf(movieId: string): Promise<MovieCollection | null> {
    return this.orElse(null, async () => {
      const link = (await this.client.getMovieDetails(movieId)).belongs_to_collection;
      if (!link) return null;
      const collection = await this.client.getCollection(link.id);
      return new MovieCollection({
        id: collection.id,
        name: collection.name,
        overview: collection.overview ?? undefined,
        posterPath: this.config.getImageUrl(collection.poster_path),
        backdropPath: this.config.getImageUrl(collection.backdrop_path, 'w1280'),
        parts: (collection.parts ?? []).map((part) => this.fromMovie(part)),
      });
    });
  }

  /** Pictures and trailer. A movie without them is still worth having, so their failure is not its failure. */
  private async extras(type: 'movie' | 'tv', id: string) {
    const [images, trailerUrl] = await Promise.all([
      this.orElse(NO_IMAGES, () => this.client.getImages(type, id)),
      this.orElse(undefined, () => this.client.getTrailerUrl(type, id)),
    ]);
    return { images, trailerUrl };
  }

  private async orElse<T>(fallback: T, load: () => Promise<T>): Promise<T> {
    try {
      return await load();
    } catch (error) {
      this.logger.warn((error as Error).message);
      return fallback;
    }
  }

  private fromMovie(movie: TmdbMovie, images = NO_IMAGES, trailerUrl?: string): Movie {
    return this.create(movie, images, {
      title: movie.title,
      originalTitle: movie.original_title || undefined,
      mediaType: 'movie',
      releaseDate: dateOf(movie.release_date),
      duration: movie.runtime || undefined,
      trailerUrl,
    });
  }

  private fromShow(show: TmdbShow, images = NO_IMAGES, trailerUrl?: string): Movie {
    const runtimes = show.episode_run_time ?? [];
    return this.create(show, images, {
      title: show.name,
      originalTitle: show.original_name || undefined,
      mediaType: 'tv',
      releaseDate: dateOf(show.first_air_date),
      duration: runtimes.length ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length) : undefined,
      trailerUrl,
    });
  }

  private fromCredit(credit: TmdbCredit): Movie {
    return credit.media_type === 'movie' ? this.fromMovie(credit) : this.fromShow(credit);
  }

  private create(
    raw: TmdbMovie | TmdbShow,
    images: TmdbImages,
    props: Pick<MovieProps, 'title' | 'originalTitle' | 'mediaType' | 'releaseDate' | 'duration' | 'trailerUrl'>,
  ): Movie {
    const now = new Date();
    const all = (list: TmdbImage[], size?: string) =>
      list.flatMap((i) => this.config.getImageUrl(i.file_path, size) ?? []);
    return Movie.create(randomUUID(), {
      ...props,
      externalId: String(raw.id),
      imdbId: raw.imdb_id || undefined,
      originalLanguage: raw.original_language || undefined,
      description: raw.overview || undefined,
      posterUrl: this.config.getImageUrl(raw.poster_path),
      backdropUrl: this.config.getImageUrl(raw.backdrop_path, 'w1280'),
      logoUrl: this.config.getImageUrl(bestLogo(images.logos)?.file_path),
      backdrops: all(images.backdrops, 'w780'),
      posters: all(images.posters),
      rating: raw.vote_average || undefined,
      genres: raw.genres?.map((g) => g.name) ?? [],
      provider: 'tmdb',
      createdAt: now,
      updatedAt: now,
    });
  }
}

/** English logos look best on our pages; then Vietnamese, then one without text. */
function bestLogo(logos: TmdbImage[]): TmdbImage | undefined {
  return (
    logos.find((l) => l.iso_639_1 === 'en') ??
    logos.find((l) => l.iso_639_1 === 'vi') ??
    logos.find((l) => !l.iso_639_1) ??
    logos[0]
  );
}
