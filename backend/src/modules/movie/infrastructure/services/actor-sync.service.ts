import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { TMDBApiClient } from '@/shared/infrastructure/tmdb';

@Injectable()
export class ActorSyncService {
  private readonly logger = new Logger(ActorSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tmdbClient: TMDBApiClient,
  ) {}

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
          const profileUrl = profilePath
            ? `https://image.tmdb.org/t/p/w500${profilePath}`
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
          const actor = await this.prisma.actor.upsert({
            where: { externalId },
            update: {
              name,
              profileUrl,
              knownForDepartment,
            },
            create: {
              externalId,
              name,
              profileUrl,
              knownForDepartment,
            },
          });

          processedActors++;

          // 2. Fetch actor movie credits (combined_credits)
          this.logger.debug(
            `Fetching credits for actor: ${name} (${externalId})`,
          );
          const credits =
            await this.tmdbClient.getPersonMovieCredits(externalId);

          if (credits && credits.cast && credits.cast.length > 0) {
            // Strictly match using original titles from TMDB (original_title for movies, original_name for TV shows)
            const movieMap = new Map<string, number>(); // Map original title -> release year
            credits.cast.forEach((c: any) => {
              const title = c.original_title || c.original_name;
              const dateStr = c.release_date || c.first_air_date;
              if (title && dateStr) {
                const year = new Date(dateStr).getFullYear();
                if (!isNaN(year) && year >= 2000) {
                  // Chỉ lấy phim từ năm 2000 trở đi
                  movieMap.set(title.toLowerCase(), year);
                }
              }
            });

            const originalTitles = Array.from(movieMap.keys());

            if (originalTitles.length > 0) {
              // 3. Find matching movies in local DB by originalTitle candidates
              const candidates = await this.prisma.movie.findMany({
                where: {
                  originalTitle: {
                    in: originalTitles,
                    mode: 'insensitive',
                  },
                },
                select: {
                  id: true,
                  originalTitle: true,
                  releaseDate: true,
                },
              });

              // Filter candidates where release year matches (allowing ±1 year difference for release date variances)
              const matchedMovies = candidates.filter((movie) => {
                if (!movie.originalTitle || !movie.releaseDate) return false;

                const dbYear = new Date(movie.releaseDate).getFullYear();
                const tmdbYear = movieMap.get(
                  movie.originalTitle.toLowerCase(),
                );

                if (dbYear && tmdbYear) {
                  return Math.abs(dbYear - tmdbYear) <= 1;
                }
                return false;
              });

              if (matchedMovies.length > 0) {
                const movieConnects = matchedMovies.map((m) => ({ id: m.id }));

                // 4. Update Actor relationship with matched Movies
                await this.prisma.actor.update({
                  where: { id: actor.id },
                  data: {
                    movies: {
                      set: movieConnects, // Connect only these matched movies
                    },
                  },
                });

                linkedMoviesCount += matchedMovies.length;
                this.logger.debug(
                  `Linked actor ${name} to ${matchedMovies.length} movies in database`,
                );
              }
            }
          }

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
