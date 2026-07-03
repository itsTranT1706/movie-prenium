import { Actor } from '@prisma/client';

export interface IActorRepository {
  search(query: string, limit?: number): Promise<Actor[]>;
  count(query: string): Promise<number>;
}

export const ACTOR_REPOSITORY = Symbol('ACTOR_REPOSITORY');
