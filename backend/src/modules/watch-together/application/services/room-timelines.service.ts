import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  projectTimeline,
  ROOM_REPOSITORY,
  RoomRepositoryPort,
  Timeline,
  TIMELINE_STORE,
  TimelineStorePort,
} from '../../domain';

/**
 * Where each room is in its video. Hosts report every few seconds: the truth is kept in this process, copied to the store
 * for a restart, and written to the database when the room empties.
 */
@Injectable()
export class RoomTimelines {
  private readonly logger = new Logger(RoomTimelines.name);
  private readonly known = new Map<string, Timeline>();
  private readonly dirty = new Set<string>();

  constructor(
    @Inject(TIMELINE_STORE) private readonly store: TimelineStorePort,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort,
  ) {}

  set(roomId: string, timeline: Timeline): void {
    this.known.set(roomId, timeline);
    this.dirty.add(roomId);
  }

  /** The timeline as of now, or null for a room that is gone. */
  async current(roomId: string): Promise<Timeline | null> {
    const timeline = this.known.get(roomId) ?? (await this.load(roomId));
    return timeline && projectTimeline(timeline);
  }

  /** The last person left: store the position and stop following the room. */
  async park(roomId: string): Promise<void> {
    const timeline = this.known.get(roomId);
    this.known.delete(roomId);
    this.dirty.delete(roomId);
    if (timeline) await this.rooms.saveTimeline(roomId, { ...projectTimeline(timeline), state: 'paused' });
    await this.store.delete(roomId).catch((error: Error) => this.warn('forget', error));
  }

  /** Copies what changed since last time to the store. */
  async flush(): Promise<void> {
    const changed = new Map(
      [...this.dirty].flatMap((id) => (this.known.has(id) ? [[id, this.known.get(id)!] as const] : [])),
    );
    this.dirty.clear();
    if (!changed.size) return;
    await this.store.save(changed).catch((error: Error) => {
      for (const id of changed.keys()) if (this.known.has(id)) this.dirty.add(id);
      this.warn('store', error);
    });
  }

  private async load(roomId: string): Promise<Timeline | null> {
    const timeline =
      (await this.store.find(roomId).catch((error: Error) => this.warn('read', error))) ||
      (await this.rooms.timeline(roomId));
    if (timeline) this.known.set(roomId, timeline);
    return timeline;
  }

  private warn(what: string, error: Error): null {
    this.logger.warn(`Could not ${what} room timelines: ${error.message}`);
    return null;
  }
}
