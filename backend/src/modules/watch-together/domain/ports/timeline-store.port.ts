import type { Timeline } from '../entities/room.entity';

/** Copies of the timelines that survive a restart of this process. */
export interface TimelineStorePort {
  save(timelines: Map<string, Timeline>): Promise<void>;
  find(roomId: string): Promise<Timeline | null>;
  delete(roomId: string): Promise<void>;
}

export const TIMELINE_STORE = Symbol('TIMELINE_STORE');
