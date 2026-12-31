import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NOTIFICATION_REQUESTED, NotificationRequested } from '@/shared/domain/events/notification.events';
import { DueRelease, SCHEDULE_REPOSITORY, ScheduleRepositoryPort, vietnamTime } from '../../domain';

/** Releases without a known time are announced in the morning. */
const DEFAULT_TIME = '08:00';

/** Tells people of the releases they asked about, on the day and at the time they come out. */
@Injectable()
export class SendReleaseRemindersUseCase {
  constructor(
    @Inject(SCHEDULE_REPOSITORY) private readonly schedule: ScheduleRepositoryPort,
    private readonly events: EventEmitter2,
  ) {}

  /** How many were sent. */
  async execute(now = Date.now()): Promise<number> {
    const { day, time } = vietnamTime(now);
    const due = await this.schedule.takeDue(day, time, DEFAULT_TIME);
    const requests = due.flatMap((release) => release.userIds.map((userId) => reminder(userId, release)));
    for (const request of requests) this.events.emit(NOTIFICATION_REQUESTED, request);
    return requests.length;
  }
}

function reminder(userId: string, release: DueRelease): NotificationRequested {
  const { title, episode, lastEpisode, movie, posterUrl } = release;
  const episodes = lastEpisode !== episode ? `Tập ${episode}-${lastEpisode}` : `Tập ${episode}`;
  return {
    userId,
    type: 'RELEASE_REMINDER',
    title: '🔔 Đến giờ chiếu rồi!',
    message:
      release.kind === 'episode'
        ? `${episodes} của "${title}" phát hành hôm nay.`
        : `Phim "${title}" bạn chờ khởi chiếu hôm nay.`,
    data: {
      linkUrl: movie ? `/movies/${movie.slug ?? movie.id}` : '/lich-chieu',
      ...(movie && { movieId: movie.id }),
      ...(posterUrl && { posterUrl }),
    },
  };
}
