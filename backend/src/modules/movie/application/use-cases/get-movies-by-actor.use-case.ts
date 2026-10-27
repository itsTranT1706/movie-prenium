import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { ACTOR_REPOSITORY, IActorRepository, Movie } from '../../domain';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class GetMoviesByActorUseCase {
  constructor(
    @Inject(ACTOR_REPOSITORY)
    private readonly actorRepository: IActorRepository,
  ) {}

  async execute(actorId: string): Promise<Result<Movie[]>> {
    try {
      const actor = await this.actorRepository.findByExternalIdWithMovies(
        actorId,
        { provider: 'kkphim', newestFirst: true },
      );

      if (!actor) {
        return Result.ok([]);
      }

      // Map Prisma Movie model back to domain Movie objects
      const movies = actor.movies.map((m) =>
        Movie.create(m.id, {
          externalId: m.externalId || undefined,
          slug: m.slug || undefined,
          title: m.title,
          originalTitle: m.originalTitle || undefined,
          mediaType: m.mediaType as any,
          description: m.description || undefined,
          posterUrl: m.posterUrl || undefined,
          backdropUrl: m.backdropUrl || undefined,
          logoUrl: m.logoUrl || undefined,
          backdrops: m.backdrops,
          posters: m.posters,
          trailerUrl: m.trailerUrl || undefined,
          releaseDate: m.releaseDate || undefined,
          duration: m.duration || undefined,
          rating: m.rating || undefined,
          genres: m.genres,
          quality: m.quality || undefined,
          lang: m.lang || undefined,
          episodeCurrent: m.episodeCurrent || undefined,
          provider: m.provider,
          streamUrl: m.streamUrl || undefined,
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
        }),
      );

      return Result.ok(movies);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
