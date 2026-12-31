import type { MovieOfNotification, Notification, NotificationContent } from '../entities/notification.entity';

export interface NotificationRepositoryPort {
  create(userIds: string[], content: NotificationContent): Promise<Notification[]>;
  /** One for every account there is. Returns how many. */
  createForEveryone(content: NotificationContent): Promise<number>;
  /** Newest first. */
  findByUser(userId: string, page: number, limit: number): Promise<{ items: Notification[]; total: number }>;
  countUnread(userId: string): Promise<number>;
  /** All of them without an id. */
  markRead(userId: string, id?: string): Promise<void>;
  deleteRead(userId: string): Promise<void>;
  deleteUpvoteMilestone(userId: string, commentId: string, milestone: number): Promise<void>;

  /** Null for an account without a name. */
  findUserName(userId: string): Promise<string | null>;
  /** By any name a client may have for a movie. */
  findMovie(name: string): Promise<MovieOfNotification | null>;
  /** People who follow a show: by the bell of a favourite, or because they are in the middle of it, or by a reminder in the schedule. */
  findFollowers(movieId: string): Promise<string[]>;
  /** People waiting for a movie to come out, by its favourite or by a reminder in the schedule. They are marked as told, so each is only ever returned once. */
  takeWaiting(movieId: string): Promise<string[]>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');
