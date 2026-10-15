import { RepositoryPort } from '@/shared/ports';
import { UserEvent } from '../entities';

export interface UserEventRepositoryPort extends RepositoryPort<UserEvent, string> {
  findByUserId(userId: string, sinceDays?: number, limit?: number): Promise<UserEvent[]>;
}

export const USER_EVENT_REPOSITORY = Symbol('USER_EVENT_REPOSITORY');
