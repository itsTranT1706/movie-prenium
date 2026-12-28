import type { UserEventCreated } from '../rules/event-weights';
import type { WeightedEvent } from '../rules/taste-vector';

export interface UserEventRepositoryPort {
  add(event: UserEventCreated): Promise<void>;
  /** The newest [limit] events since then. Old ones hardly count, so they are the ones to leave out. */
  findByUser(userId: string, since: Date, limit: number): Promise<WeightedEvent[]>;
  /** Users with an event newer than their taste. */
  findOutdatedUsers(): Promise<string[]>;
  /** Movies without a vector are missing from the answer. */
  findMovieVectors(movieIds: string[]): Promise<Map<string, number[]>>;
  /** With null only notes that the events up to [asOf] were looked at. */
  saveTaste(userId: string, taste: number[] | null, asOf: Date): Promise<void>;
}

export const USER_EVENT_REPOSITORY = Symbol('USER_EVENT_REPOSITORY');
