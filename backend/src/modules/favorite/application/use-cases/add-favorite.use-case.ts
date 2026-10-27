import { Inject, Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Movie } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import {
  Favorite,
  FAVORITE_REPOSITORY,
  FavoriteRepositoryPort,
} from '../../domain';
import {
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  MOVIE_SYNC_PORT,
  MovieSyncPort,
} from '@/modules/movie/domain';

export interface AddFavoriteInput {
  userId: string;
  movieId: string; // Can be internal UUID or externalId
  externalId?: string; // Optional externalId if movieId is not UUID
  movieData?: any; // Optional movie data to create if not exists
  notifyWhenAvailable?: boolean;
}

@Injectable()
export class AddFavoriteUseCase {
  private readonly logger = new Logger(AddFavoriteUseCase.name);

  constructor(
    @Inject(FAVORITE_REPOSITORY)
    private readonly favoriteRepository: FavoriteRepositoryPort,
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

  async execute(input: AddFavoriteInput): Promise<Result<Favorite>> {
    this.logger.log(
      `Adding favorite - userId: ${input.userId}, movieId: ${input.movieId}, externalId: ${input.externalId}`,
    );

    // Try to find movie by internal UUID first
    let movie = await this.catalog.findById(input.movieId);
    if (movie) {
      this.logger.log(
        `Found movie by internal UUID: ${movie.id} - ${movie.title}`,
      );
    }

    // If not found by UUID, try externalId
    if (!movie && input.externalId) {
      movie = await this.catalog.findByExternalId(input.externalId);
      if (movie) {
        this.logger.log(
          `Found movie by externalId (from input): ${movie.id} - ${movie.title}`,
        );
      }
    }
    // If not found by externalId, try using movieId as externalId
    if (!movie) {
      movie = await this.catalog.findByExternalId(input.movieId);
      if (movie) {
        this.logger.log(
          `Found movie by externalId (from movieId): ${movie.id} - ${movie.title}`,
        );
      }
    }

    // If still not found, try using movieId as slug
    if (!movie) {
      movie = await this.findBySlug(input.movieId);
      if (movie) {
        this.logger.log(
          `Found movie by slug (from movieId): ${movie.id} - ${movie.title}`,
        );
      }
    }

    // If still not found, try using externalId as slug
    if (!movie && input.externalId) {
      movie = await this.findBySlug(input.externalId);
      if (movie) {
        this.logger.log(
          `Found movie by slug (from externalId): ${movie.id} - ${movie.title}`,
        );
      }
    }

    // Still not in the database: the sync cron has not ingested it yet. Client-supplied movieData is never stored,
    // so a request can not add or enrich movie rows with data of its own.
    if (!movie) {
      const slug = this.slugCandidate(input);
      const syncedId = slug ? await this.movieSync.findIdBySlug(slug) : null;
      if (syncedId) {
        movie = await this.catalog.findById(syncedId);
      }
    }

    // If still no movie found, return error
    if (!movie) {
      this.logger.warn(`Movie not found and no movieData provided`);
      return Result.fail(new Error('Movie not found.'));
    }

    // IMPORTANT: Check if already favorited using the internal movie.id
    // This ensures we check against the actual movie record, not the input movieId
    this.logger.log(
      `Checking if movie ${movie.id} is already favorited by user ${input.userId}`,
    );
    const existing = await this.favoriteRepository.findByUserAndMovie(
      input.userId,
      movie.id, // Use the resolved internal movie.id
    );

    if (existing) {
      this.logger.warn(
        `Movie ${movie.id} already in favorites for user ${input.userId}`,
      );
      // Return a specific error message for duplicate favorites
      return Result.fail(new Error('Movie already in favorites'));
    }

    // Create new favorite with the internal movie.id
    const favorite = Favorite.create(uuidv4(), {
      userId: input.userId,
      movieId: movie.id, // Always use internal movie.id
      createdAt: new Date(),
      notifyWhenAvailable: input.notifyWhenAvailable ?? false,
    });

    await this.favoriteRepository.save(favorite);
    this.logger.log(
      `Successfully added favorite: ${favorite.id} for movie ${movie.id}`,
    );
    return Result.ok(favorite);
  }

  /** The slug to look the movie up by in the database: an explicit slug from the client, else an id that looks like a slug. */
  private slugCandidate(input: AddFavoriteInput): string | undefined {
    const explicit = input.movieData?.slug;
    if (typeof explicit === 'string' && this.isSlug(explicit)) return explicit;
    return [input.movieId, input.externalId].find((v): v is string => !!v && this.isSlug(v));
  }

  private isSlug(id: string): boolean {
    // If it's a UUID, it's not a slug
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(id)) return false;

    // If it is numeric (TMDB ID), it's not a slug
    if (/^\d+$/.test(id)) return false;

    // Otherwise, if it has letters/dashes/digits, it's a slug
    return true;
  }
}
