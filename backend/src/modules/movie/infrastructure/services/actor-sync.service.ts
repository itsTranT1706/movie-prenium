import { Inject, Injectable, Logger } from '@nestjs/common';
import { ACTOR_REPOSITORY, IActorRepository } from '../../domain/ports/actor.repository.port';
import { ACTOR_MOVIE_MATCHER, ActorMovieMatcherPort } from '../../domain/ports/actor-movie-matcher.port';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';
import { ImageService } from '@/modules/image/image.service';

@Injectable()
export class ActorSyncService {
  private readonly logger = new Logger(ActorSyncService.name);

  constructor(
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
    @Inject(ACTOR_MOVIE_MATCHER) private readonly matcher: ActorMovieMatcherPort,
    private readonly tmdbClient: TMDBApiClient,
    private readonly imageService: ImageService,
  ) {}

  /**
   * Sync và link movies cho một actor cụ thể bằng externalId (TMDB ID)
   * Dùng cả matching bằng externalId AND originalTitle
   */
  async syncActorMovies(actorExternalId: string): Promise<{ linkedCount: number; byExternalId: number; byTitle: number }> {
    const actor = await this.actors.findByExternalId(actorExternalId);
    if (!actor) {
      this.logger.warn(`Actor ${actorExternalId} not found in DB`);
      return { linkedCount: 0, byExternalId: 0, byTitle: 0 };
    }

    const credits = await this.tmdbClient.getPersonMovieCredits(actorExternalId);
    if (!credits?.cast?.length) {
      this.logger.warn(`No credits found for actor ${actorExternalId}`);
      return { linkedCount: 0, byExternalId: 0, byTitle: 0 };
    }

    const { matchedByExternalId, matchedByTitle, movieIds } = await this.matchMovies(credits.cast);

    if (movieIds.length > 0) {
      await this.actors.setMovies(actor.id, movieIds);
      this.logger.log(`Synced actor ${actorExternalId}: ${movieIds.length} movies (${matchedByExternalId.length} by externalId, ${matchedByTitle.length} by title)`);
    }

    return { linkedCount: movieIds.length, byExternalId: matchedByExternalId.length, byTitle: matchedByTitle.length };
  }

  /** Matches TMDB filmography entries to catalog movies: by TMDB id, then by original title within one year. */
  private async matchMovies(cast: any[]): Promise<{
    matchedByExternalId: { id: string }[];
    matchedByTitle: { id: string }[];
    movieIds: string[];
  }> {
    const tmdbIds: string[] = [];
    const movieMap = new Map<string, number>(); // original title -> release year

    cast.forEach((c: any) => {
      if (c.id) tmdbIds.push(String(c.id));
      const title = c.original_title || c.original_name;
      const dateStr = c.release_date || c.first_air_date;
      if (title && dateStr) {
        const year = new Date(dateStr).getFullYear();
        if (!isNaN(year)) {
          movieMap.set(title.toLowerCase(), year);
        }
      }
    });

    const [matchedByExternalId, matchedByTitle] = await Promise.all([
      this.matcher.findIdsByTmdbIds(tmdbIds),
      this.matcher
        .findByOriginalTitles(Array.from(movieMap.keys()))
        .then((candidates) =>
          candidates.filter((movie) => {
            if (!movie.originalTitle || !movie.releaseDate) return false;
            const dbYear = new Date(movie.releaseDate).getFullYear();
            const tmdbYear = movieMap.get(movie.originalTitle.toLowerCase());
            return dbYear && tmdbYear ? Math.abs(dbYear - tmdbYear) <= 1 : false;
          }),
        ),
    ]);

    const seen = new Set<string>();
    const movieIds = [...matchedByExternalId, ...matchedByTitle]
      .filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      })
      .map((m) => m.id);

    return { matchedByExternalId, matchedByTitle, movieIds };
  }

  /**
   * Temporary debug method to get movies from TMDB for a specific actor
   */
  async debugActorMovies(actorExternalId: string): Promise<any> {
    try {
      const credits =
        await this.tmdbClient.getPersonMovieCredits(actorExternalId);
      return {
        actorId: actorExternalId,
        moviesCount: credits?.cast?.length || 0,
        movies:
          credits?.cast?.map((c: any) => ({
            id: c.id,
            title: c.title,
            original_title: c.original_title,
            name: c.name,
            original_name: c.original_name,
            media_type: c.media_type,
          })) || [],
      };
    } catch (error) {
      this.logger.error(`Debug failed: ${error.message}`);
      return { error: error.message };
    }
  }

  /**
   * Syncs popular actors and maps their movies
   */
  async syncPopularActors(
    limitPages = 1,
    onProgress?: (progress: { processedActors: number; linkedMovies: number }) => Promise<void>,
  ): Promise<{ processedActors: number; linkedMovies: number }> {
    this.logger.log(`Starting actor sync. Pages to fetch: ${limitPages}`);
    let processedActors = 0;
    let linkedMoviesCount = 0;

    try {
      for (let page = 1; page <= limitPages; page++) {
        this.logger.log(`Fetching popular actors from TMDB - Page ${page}`);
        const response = await this.tmdbClient.getPopularPeople(page);

        if (!response || !response.results || response.results.length === 0) {
          this.logger.warn(`No popular actors found on page ${page}`);
          break;
        }

        const popularActors = response.results;

        for (const actorData of popularActors) {
          const externalId = String(actorData.id);
          let name = actorData.original_name || actorData.name;
          const profilePath = actorData.profile_path;
          // The database stores our own photo path only: re-host the TMDB picture (null when that fails).
          const profileUrl = profilePath
            ? await this.imageService.rehostActorPhoto(externalId, `https://image.tmdb.org/t/p/w500${profilePath}`)
            : null;
          const knownForDepartment = actorData.known_for_department || null;

          // Nếu phát hiện tên có chữ tượng hình phi-Latinh
          if (
            name &&
            /[^\u0020-\u007E\u00A0-\u00FF\u0100-\u017F\u0180-\u024F\u1E00-\u1EFF\u0300-\u036F]/.test(
              name,
            )
          ) {
            try {
              let details = await this.tmdbClient.getPersonDetails(externalId, {
                language: 'vi-VN',
              });

              if (details) {
                // Nếu tên tiếng Việt chứa chữ phi-Latinh hoặc rỗng, gọi lại bằng en-US
                if (
                  !details.name ||
                  /[^\u0020-\u007E\u00A0-\u00FF\u0100-\u017F\u0180-\u024F\u1E00-\u1EFF\u0300-\u036F]/.test(
                    details.name,
                  )
                ) {
                  details = await this.tmdbClient.getPersonDetails(externalId, {
                    language: 'en-US',
                  });
                }

                if (
                  details.name &&
                  !/[^\u0020-\u007E\u00A0-\u00FF\u0100-\u017F\u0180-\u024F\u1E00-\u1EFF\u0300-\u036F]/.test(
                    details.name,
                  )
                ) {
                  name = details.name;
                } else if (details.also_known_as) {
                  const latinName = details.also_known_as.find(
                    (n: string) =>
                      n &&
                      !/[^\u0020-\u007E\u00A0-\u00FF\u0100-\u017F\u0180-\u024F\u1E00-\u1EFF\u0300-\u036F]/.test(
                        n,
                      ),
                  );
                  if (latinName) name = latinName;
                }
              }
            } catch {
              // Lỗi lấy chi tiết thì bỏ qua, giữ tên gốc
            }
          }

          // 1. Upsert Actor in Database
          const actor = await this.actors.upsertByExternalId({
            externalId,
            name,
            profileUrl,
            knownForDepartment,
          });

          processedActors++;

          // 2. Fetch actor movie credits (combined_credits)
          this.logger.debug(
            `Fetching credits for actor: ${name} (${externalId})`,
          );
          const credits =
            await this.tmdbClient.getPersonMovieCredits(externalId);

          if (credits && credits.cast && credits.cast.length > 0) {
            const { matchedByExternalId, matchedByTitle, movieIds } =
              await this.matchMovies(credits.cast);

            if (movieIds.length > 0) {
              await this.actors.setMovies(actor.id, movieIds);

              linkedMoviesCount += movieIds.length;
              this.logger.debug(
                `Linked actor ${name} to ${movieIds.length} movies in database (${matchedByExternalId.length} by externalId, ${matchedByTitle.length} by title)`,
              );
            }
          }

          await onProgress?.({ processedActors, linkedMovies: linkedMoviesCount });

          // Delay 3500ms để bảo vệ Supabase DB
          await new Promise((resolve) => setTimeout(resolve, 3500));
        }
      }

      this.logger.log(
        `Actor sync completed. Processed actors: ${processedActors}, Linked movies: ${linkedMoviesCount}`,
      );
      return { processedActors, linkedMovies: linkedMoviesCount };
    } catch (error) {
      this.logger.error(
        `Failed to sync popular actors: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
