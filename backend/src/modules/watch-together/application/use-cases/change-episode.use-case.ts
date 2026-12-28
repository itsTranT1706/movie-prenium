import { Inject, Injectable } from '@nestjs/common';
import { canControlPlayback, projectTimeline, ROOM_REPOSITORY, RoomRepositoryPort, Timeline } from '../../domain';
import { EpisodeEvent } from '../dto/room-events.dto';
import { RoomTimelines } from '../services/room-timelines.service';

@Injectable()
export class ChangeEpisodeUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort,
    private readonly timelines: RoomTimelines,
  ) {}

  /** The timeline to start from, or null when [userId] may not do this. */
  async execute(userId: string, { roomId, currentEpisode, serverIndex }: EpisodeEvent): Promise<Timeline | null> {
    // Rare and disruptive for everyone: ask the database rather than the role remembered from joining.
    if (!canControlPlayback(await this.rooms.roleOf(roomId, userId))) return null;
    const [stored, now] = await Promise.all([this.rooms.timeline(roomId), this.timelines.current(roomId)]);
    if (!stored) return null;
    // Another server of the same episode goes on where it was.
    const videoTime = stored.currentEpisode === currentEpisode ? (now ?? projectTimeline(stored)).videoTime : 0;
    const timeline: Timeline = { state: 'paused', videoTime, serverTime: Date.now(), playbackRate: 1 };
    await this.rooms.saveTimeline(roomId, timeline, { currentEpisode, serverIndex });
    this.timelines.set(roomId, timeline);
    return timeline;
  }
}
