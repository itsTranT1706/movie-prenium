import { Inject, Injectable } from '@nestjs/common';
import { tasteVector, USER_EVENT_REPOSITORY, UserEventRepositoryPort } from '../../domain';

const LOOK_BACK_MS = 90 * 86_400_000;
const MAX_EVENTS = 1000;

/** Works out what a user likes from what they did lately. The recommendations go by it. */
@Injectable()
export class UpdateTasteUseCase {
  constructor(@Inject(USER_EVENT_REPOSITORY) private readonly events: UserEventRepositoryPort) {}

  async execute(userId: string): Promise<void> {
    const asOf = new Date();
    const recent = await this.events.findByUser(userId, new Date(asOf.getTime() - LOOK_BACK_MS), MAX_EVENTS);
    const vectors = await this.events.findMovieVectors([...new Set(recent.map((event) => event.movieId))]);
    await this.events.saveTaste(userId, tasteVector(recent, vectors, asOf.getTime()), asOf);
  }

  /** For users whose last event could not be processed at once. */
  findOutdated(): Promise<string[]> {
    return this.events.findOutdatedUsers();
  }
}
