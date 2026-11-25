import { EVENT_WEIGHTS, UserEventType } from './event-weights';

/** Event name the user-event listener subscribes to. */
export const USER_EVENT_CREATED = 'user.event.created';

/** Payload for a user interaction event, weighted from EVENT_WEIGHTS. */
export function userEventPayload(
  userId: string,
  movieId: string,
  eventType: UserEventType,
) {
  return {
    userId,
    movieId,
    eventType,
    weight: EVENT_WEIGHTS[eventType],
  };
}
