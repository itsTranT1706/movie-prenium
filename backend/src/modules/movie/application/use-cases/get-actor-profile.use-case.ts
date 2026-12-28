import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ACTOR_REPOSITORY, ActorProfile, IActorRepository, MOVIE_METADATA, MovieMetadataPort } from '../../domain';

const OUR_MOVIES = { provider: 'kkphim', newestFirst: true } as const;

@Injectable()
export class GetActorProfileUseCase {
  constructor(
    @Inject(MOVIE_METADATA) private readonly metadata: MovieMetadataPort,
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
  ) {}

  /** The person from TMDB (or what we know when it does not answer), with the films of ours they play in. */
  async execute(actorId: string): Promise<ActorProfile> {
    const [person, actor] = await Promise.all([
      this.metadata.getActorProfile(actorId),
      this.actors.findByExternalIdWithMovies(actorId, OUR_MOVIES),
    ]);
    if (!person && !actor) throw new NotFoundException('Actor not found');
    return new ActorProfile({
      ...(person ?? {
        id: Number(actorId) || 0,
        biography: '',
        birthday: null,
        deathday: null,
        placeOfBirth: null,
        profileUrl: actor!.profileUrl,
        knownForDepartment: actor!.knownForDepartment ?? 'Acting',
      }),
      name: actor?.name ?? person!.name,
      movies: actor?.movies ?? [],
    });
  }

  async movies(actorId: string) {
    const actor = await this.actors.findByExternalIdWithMovies(actorId, OUR_MOVIES);
    return actor?.movies ?? [];
  }
}
