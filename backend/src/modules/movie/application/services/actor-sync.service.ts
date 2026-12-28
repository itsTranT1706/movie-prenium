import { Inject, Injectable, Logger } from '@nestjs/common';
import { setTimeout as sleep } from 'timers/promises';
import { ImageService } from '@/modules/image/application';
import {
  ACTOR_MOVIE_MATCHER,
  ACTOR_REPOSITORY,
  ACTOR_SOURCE,
  ActorCredit,
  ActorMovieMatcherPort,
  ActorSourcePort,
  IActorRepository,
  SourceActor,
} from '../../domain';

/** Keeps the load of a long sync on the database and on the source low. */
const PAUSE_MS = 3500;

export interface SyncProgress {
  processedActors: number;
  linkedMovies: number;
}

/** Brings actors in from TMDB and links them to the movies we have. */
@Injectable()
export class ActorSyncService {
  private readonly logger = new Logger(ActorSyncService.name);

  constructor(
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
    @Inject(ACTOR_MOVIE_MATCHER) private readonly matcher: ActorMovieMatcherPort,
    @Inject(ACTOR_SOURCE) private readonly source: ActorSourcePort,
    private readonly images: ImageService,
  ) {}

  /** Links one stored actor, given by TMDB id, to our movies again. */
  async syncActorMovies(externalId: string): Promise<{ linkedCount: number; byExternalId: number; byTitle: number }> {
    const actor = await this.actors.findByExternalId(externalId);
    if (!actor) return { linkedCount: 0, byExternalId: 0, byTitle: 0 };
    return this.link(actor.id, externalId);
  }

  async syncPopularActors(pages = 1, onProgress?: (progress: SyncProgress) => Promise<void>): Promise<SyncProgress> {
    const progress = { processedActors: 0, linkedMovies: 0 };
    for (let page = 1; page <= pages; page++) {
      const people = await this.source.popular(page);
      if (!people.length) break;
      for (const person of people) {
        progress.linkedMovies += await this.syncPerson(person);
        progress.processedActors++;
        await onProgress?.({ ...progress });
        await sleep(PAUSE_MS);
      }
    }
    this.logger.log(`Synced ${progress.processedActors} actors, ${progress.linkedMovies} links`);
    return progress;
  }

  private async syncPerson({ externalId, name, photoUrl, knownFor }: SourceActor): Promise<number> {
    const actor = await this.actors.upsertByExternalId({
      externalId,
      name,
      // Our own copy or nothing: the database never holds an address at TMDB.
      profileUrl: await this.images.rehostActorPhoto(externalId, photoUrl),
      knownForDepartment: knownFor,
    });
    return (await this.link(actor.id, externalId)).linkedCount;
  }

  private async link(actorId: string, externalId: string) {
    const credits = await this.source.creditsOf(externalId);
    const [byId, byTitle] = await Promise.all([
      this.matcher.findIdsByTmdbIds(credits.map((credit) => credit.movieId)),
      this.matchTitles(credits),
    ]);
    const movieIds = [...new Set([...byId, ...byTitle].map((movie) => movie.id))];
    if (movieIds.length) await this.actors.setMovies(actorId, movieIds);
    return { linkedCount: movieIds.length, byExternalId: byId.length, byTitle: byTitle.length };
  }

  /** Movies of ours with the same original title that came out within a year of the credited one. */
  private async matchTitles(credits: ActorCredit[]): Promise<{ id: string }[]> {
    const yearOf = new Map(
      credits.flatMap(({ originalTitle, year }) =>
        originalTitle && year ? [[originalTitle.toLowerCase(), year] as const] : [],
      ),
    );
    if (!yearOf.size) return [];
    const candidates = await this.matcher.findByOriginalTitles([...yearOf.keys()]);
    return candidates.filter(({ originalTitle, releaseDate }) => {
      const credited = originalTitle && yearOf.get(originalTitle.toLowerCase());
      return !!credited && !!releaseDate && Math.abs(new Date(releaseDate).getFullYear() - credited) <= 1;
    });
  }
}
