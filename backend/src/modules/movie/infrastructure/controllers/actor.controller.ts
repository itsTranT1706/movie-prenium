import { Controller, Get, Inject, Param, Query, UseGuards } from '@nestjs/common';
import { Roles, TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetActorProfileUseCase, ActorSyncService, NamedPageQuery } from '../../application';
import { ACTOR_REPOSITORY, IActorRepository, MOVIE_METADATA, MovieMetadataPort } from '../../domain';
import { CardSource, MoviePresenter } from './movie.presenter';

const brief = ({ externalId, title, originalTitle }: CardSource) => ({ externalId, title, originalTitle });

@UseGuards(TierGuard)
@Controller('movies')
export class ActorController {
  constructor(
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
    private readonly profiles: GetActorProfileUseCase,
    private readonly sync: ActorSyncService,
    @Inject(MOVIE_METADATA) private readonly tmdb: MovieMetadataPort,
    private readonly present: MoviePresenter,
  ) {}

  @Get('actors/list')
  async list(@Query() { search, page, limit }: NamedPageQuery) {
    const offset = (page - 1) * limit;
    const [data, total] = await Promise.all(
      search
        ? [this.actors.search(search, limit, offset), this.actors.count(search)]
        : [this.actors.list(limit, offset), this.actors.countAll()],
    );
    return { success: true, data, pagination: { total, page, totalPages: Math.ceil(total / limit), limit } };
  }

  @Get('actor/:actorId')
  async movies(@Param('actorId') actorId: string) {
    return { success: true, data: (await this.profiles.movies(actorId)).map(this.present.card) };
  }

  @Get('actor/:actorId/profile')
  async profile(@Param('actorId') actorId: string) {
    const profile = await this.profiles.execute(actorId);
    return { success: true, data: { ...profile, movies: profile.movies.map(this.present.card) } };
  }

  /** What TMDB credits an actor with next to what we have linked, for finding out why a movie is missing. */
  @Get('actor/:actorId/debug')
  @Roles('ADMIN')
  async compare(@Param('actorId') actorId: string) {
    const [credited, actor] = await Promise.all([
      this.tmdb.getMoviesByActor(actorId),
      this.actors.findByExternalIdWithMovies(actorId),
    ]);
    const linked = actor?.movies ?? [];
    return {
      success: true,
      data: {
        tmdbMovieCount: credited.length,
        tmdbMovies: credited.map((m) => ({ ...brief(m), mediaType: m.mediaType })),
        dbActorExists: !!actor,
        dbActorName: actor?.name ?? null,
        dbLinkedMoviesCount: linked.length,
        dbLinkedMovies: linked.map((m) => ({ ...brief(m), provider: m.provider })),
      },
    };
  }

  @Get('actor/:actorId/sync')
  @Roles('ADMIN')
  async syncOne(@Param('actorId') actorId: string) {
    const syncResult = await this.sync.syncActorMovies(actorId);
    const { name, movies } = await this.profiles.execute(actorId);
    return {
      success: true,
      data: {
        syncResult,
        actorProfile: {
          name,
          movieCount: movies.length,
          movies: movies.map((m) => ({ ...brief(m), provider: m.provider })),
        },
      },
    };
  }
}
