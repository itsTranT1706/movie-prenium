import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { MOVIE_PROVIDER, MovieProviderPort } from '../../domain';
import { TMDBMovieProvider } from '../../infrastructure/adapters';
import { ActorProfileDTO } from '../dtos/actor-profile.dto';

@Injectable()
export class GetActorProfileUseCase {
  constructor(
    private readonly tmdbProvider: TMDBMovieProvider,
  ) {}

  async execute(actorId: string): Promise<Result<ActorProfileDTO>> {
    try {
      if (!this.tmdbProvider.getActorProfile) {
        return Result.fail(
          new Error('Provider does not support fetching actor profile'),
        );
      }

      const profile = await this.tmdbProvider.getActorProfile(actorId);
      if (!profile) {
        return Result.fail(new Error('Actor not found'));
      }

      return Result.ok(profile);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
