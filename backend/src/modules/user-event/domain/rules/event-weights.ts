export enum UserEventType {
  REACTION_LOVE = 'REACTION_LOVE',
  REACTION_GOOD = 'REACTION_GOOD',
  REACTION_MEH = 'REACTION_MEH',
  FAVORITE_ADD = 'FAVORITE_ADD',
  FAVORITE_REMOVE = 'FAVORITE_REMOVE',
  WATCHLIST_ADD = 'WATCHLIST_ADD',
  WATCHLIST_REMOVE = 'WATCHLIST_REMOVE',
  WATCH_COMPLETED = 'WATCH_COMPLETED',
  WATCH_ABANDONED = 'WATCH_ABANDONED',
  WATCH_PARTIAL = 'WATCH_PARTIAL',
  WATCH_REWATCH = 'WATCH_REWATCH',
  SEARCH_CLICK = 'SEARCH_CLICK',
  VIEW_DETAIL = 'VIEW_DETAIL',
  COMMENT_POST = 'COMMENT_POST',
}

export const EVENT_WEIGHTS: Record<UserEventType, number> = {
  [UserEventType.REACTION_LOVE]: 1.0,
  [UserEventType.REACTION_GOOD]: 0.5,
  [UserEventType.REACTION_MEH]: -0.6,
  [UserEventType.FAVORITE_ADD]: 0.7,
  [UserEventType.FAVORITE_REMOVE]: -0.7,
  [UserEventType.WATCHLIST_ADD]: 0.4,
  [UserEventType.WATCHLIST_REMOVE]: -0.3,
  [UserEventType.WATCH_COMPLETED]: 0.8,
  [UserEventType.WATCH_ABANDONED]: -0.5,
  [UserEventType.WATCH_PARTIAL]: 0.3,
  [UserEventType.WATCH_REWATCH]: 1.2,
  [UserEventType.SEARCH_CLICK]: 0.15,
  [UserEventType.VIEW_DETAIL]: 0.1,
  [UserEventType.COMMENT_POST]: 0.2,
};

/** Event name the user-event listener subscribes to. */
export const USER_EVENT_CREATED = 'user.event.created';

/** Something a user did that says what they like. */
export interface UserEventCreated {
  userId: string;
  movieId: string;
  eventType: UserEventType;
  weight: number;
  metadata?: Record<string, unknown>;
}

export const userEventPayload = (userId: string, movieId: string, eventType: UserEventType): UserEventCreated => ({
  userId,
  movieId,
  eventType,
  weight: EVENT_WEIGHTS[eventType],
});
