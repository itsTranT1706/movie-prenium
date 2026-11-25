import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { ACTOR_REPOSITORY, IActorRepository, Movie } from '../../domain';
import { actorMovieToDomain } from './actor-movie.mapper';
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
      const movies = actor.movies.map(actorMovieToDomain);

      return Result.ok(movies);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
