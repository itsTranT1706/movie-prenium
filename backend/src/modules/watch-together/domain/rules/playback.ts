import type { ParticipantRole, Timeline } from '../entities/room.entity';

export const canControlPlayback = (role: ParticipantRole | undefined): boolean =>
  role === 'OWNER' || role === 'MODERATOR';

/** The timeline moved forward to [now]. */
export function projectTimeline({ state, videoTime, serverTime, playbackRate }: Timeline, now = Date.now()): Timeline {
  const elapsed = state === 'playing' ? Math.max(0, now - serverTime) / 1000 : 0;
  return { state, videoTime: videoTime + elapsed * playbackRate, serverTime: now, playbackRate };
}
