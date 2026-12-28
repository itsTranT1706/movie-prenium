import { User } from '../entities/user.entity';

/** What the admin list shows of a user. */
export interface UserSummary {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
  tier: 'FREE' | 'PRO';
}

export interface UserRepositoryPort {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(user: User): Promise<void>;
  update(user: User): Promise<User>;
  /** Null when there is no such user. */
  updateTier(id: string, tier: 'FREE' | 'PRO'): Promise<UserSummary | null>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
