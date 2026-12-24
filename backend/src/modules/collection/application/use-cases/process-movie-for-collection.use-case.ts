import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service';
import { CollectionGroupingService } from '@/shared/domain/utils/collection-grouping.service';
import { PrismaCollectionRepository } from '../../infrastructure/adapters/prisma-collection.repository';
import { TMDBApiClient } from '../../../../shared/infrastructure/tmdb/tmdb-api.client';
import { TMDBConfigService } from '../../../../shared/infrastructure/tmdb/tmdb.config';
import { ImageService } from '@/modules/image/image.service';
import type { Movie } from '@prisma/client';

@Injectable()
export class ProcessMovieForCollectionUseCase {
  private readonly logger = new Logger(ProcessMovieForCollectionUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionRepo: PrismaCollectionRepository,
    private readonly tmdbClient: TMDBApiClient,
    private readonly tmdbConfig: TMDBConfigService,
    private readonly imageService: ImageService,
  ) {}

  async execute(movieId: string): Promise<void> {
    const movie = await this.prisma.movie.findUnique({
      where: { id: movieId },
    });

    if (!movie) {
      this.logger.warn(`Movie with id ${movieId} not found`);
      return;
    }

    try {
      if (movie.mediaType === 'TV') {
        await this.processTvSeries(movie);
      } else if (movie.mediaType === 'MOVIE') {
        await this.processMovie(movie);
      }
    } catch (error) {
      this.logger.error(
        `Failed to process movie ${movie.id} for collection`,
        error,
      );
    }
  }

  private async processTvSeries(movie: Movie): Promise<void> {
    let collectionId: string | null = null;
    let seasonOrder = 1; // Default to 1 if we can't parse

    const titleToParse = movie.originalTitle || movie.title;
    const { baseName, seasonNumber } =
      CollectionGroupingService.parseTitle(titleToParse);
    seasonOrder = seasonNumber || 1;

    // Use name-based grouping as primary
    const existingByName = await this.collectionRepo.findByName(baseName);

    if (existingByName) {
      collectionId = existingByName.id;
    } else {
      // Create a new collection
      const newCollection = await this.collectionRepo.upsert({
        name: baseName,
        slug: CollectionGroupingService.generateSlug(baseName),
        posterUrl: movie.posterUrl || undefined,
        backdropUrl: movie.backdropUrl || undefined,
        description: movie.description || undefined,
        tmdbId: movie.externalId ? `tv-${movie.externalId}` : undefined,
      });
      collectionId = newCollection.id;
    }

    // Now, add the movie to the collection
    if (collectionId) {
      await this.collectionRepo.addMovieToCollection(
        collectionId,
        movie.id,
        seasonOrder,
      );
      this.logger.log(
        `Added TV series ${movie.title} to collection ${baseName} (Season ${seasonOrder})`,
      );
    }
  }

  private async processMovie(movie: Movie): Promise<void> {
    let tmdbMovieDetail: any = null;

    // 1. Fetch belongs_to_collection from TMDB
    if (movie.externalId) {
      try {
        tmdbMovieDetail = await this.tmdbClient.getMovieDetails(
          movie.externalId,
        );
      } catch (err) {
        this.logger.warn(
          `Failed to fetch TMDB movie details for externalId: ${movie.externalId}`,
        );
      }
    }

    // Fallback: Search TMDB
    if (!tmdbMovieDetail && movie.originalTitle) {
      const year = movie.releaseDate
        ? new Date(movie.releaseDate).getFullYear()
        : null;
      if (year) {
        try {
          const searchResult = await this.tmdbClient.searchMovies(
            movie.originalTitle,
            1,
          );
          const results = searchResult.results ?? [];
          const bestMatch = results.find((r: any) => {
            const ry = r.release_date
              ? new Date(r.release_date).getFullYear()
              : null;
            return ry !== null && Math.abs(ry - year) <= 1;
          });
          if (bestMatch) {
            tmdbMovieDetail = await this.tmdbClient.getMovieDetails(
              bestMatch.id,
            );
          }
        } catch (err) {
          this.logger.warn(
            `Failed to search and fetch TMDB details for query: ${movie.originalTitle}`,
          );
        }
      }
    }

    if (!tmdbMovieDetail || !tmdbMovieDetail.belongs_to_collection) {
      return;
    }

    const belongsTo = tmdbMovieDetail.belongs_to_collection;
    const tmdbCollectionId = String(belongsTo.id);

    // 2. Fetch full collection data from TMDB
    let tmdbCollection: any = null;
    try {
      tmdbCollection = await this.tmdbClient.getCollection(tmdbCollectionId);
    } catch (err) {
      this.logger.error(`Failed to fetch TMDB collection: ${tmdbCollectionId}`);
      return;
    }

    if (!tmdbCollection) return;

    // 3. Upsert Collection in Local DB
    const targetSlug = CollectionGroupingService.generateSlug(
      tmdbCollection.name,
    );
    // The database stores our own image paths only: re-host the TMDB pictures (undefined when that fails).
    const posterSrc = this.tmdbConfig.getImageUrl(tmdbCollection.poster_path);
    const backdropSrc = this.tmdbConfig.getImageUrl(tmdbCollection.backdrop_path, 'w1280');
    const collection = await this.collectionRepo.upsert({
      tmdbId: `col-${tmdbCollectionId}`,
      name: tmdbCollection.name,
      slug: targetSlug,
      posterUrl: posterSrc
        ? (await this.imageService.rehostToKey(posterSrc, `collections/poster/${tmdbCollectionId}.webp`)) ?? undefined
        : undefined,
      backdropUrl: backdropSrc
        ? (await this.imageService.rehostToKey(backdropSrc, `collections/backdrop/${tmdbCollectionId}.webp`)) ?? undefined
        : undefined,
      description: tmdbCollection.overview || undefined,
    });

    // 4. Link current movie to collection
    const currentMoviePart = tmdbCollection.parts?.find(
      (p: any) => String(p.id) === movie.externalId,
    );
    const currentMovieOrder = currentMoviePart?.release_date
      ? new Date(currentMoviePart.release_date).getFullYear()
      : movie.releaseDate
        ? new Date(movie.releaseDate).getFullYear()
        : 0;

    await this.collectionRepo.addMovieToCollection(
      collection.id,
      movie.id,
      currentMovieOrder,
    );
    this.logger.log(
      `Added movie ${movie.title} to collection ${tmdbCollection.name} (Year order: ${currentMovieOrder})`,
    );

    // 5. Try to find and link other collection parts already existing in local DB
    if (tmdbCollection.parts && tmdbCollection.parts.length > 0) {
      for (const part of tmdbCollection.parts) {
        if (String(part.id) === movie.externalId) continue;

        const releaseYear = part.release_date
          ? new Date(part.release_date).getFullYear()
          : null;
        let localMovie = await this.prisma.movie.findFirst({
          where: { externalId: String(part.id), mediaType: 'MOVIE', exclusiveOnly: false },
          select: { id: true },
        });

        if (!localMovie && part.original_title && releaseYear) {
          localMovie = await this.prisma.movie.findFirst({
            where: {
              originalTitle: part.original_title,
              exclusiveOnly: false,
              releaseDate: {
                gte: new Date(`${releaseYear - 1}-07-01`),
                lt: new Date(`${releaseYear + 2}-01-01`),
              },
            },
            select: { id: true },
          });
        }

        if (localMovie && localMovie.id !== movie.id) {
          const order = releaseYear || 0;
          await this.collectionRepo.addMovieToCollection(
            collection.id,
            localMovie.id,
            order,
          );
          this.logger.log(
            `Linked existing local part ${part.title} to collection ${tmdbCollection.name} (Year order: ${order})`,
          );
        }
      }
    }
  }
}
