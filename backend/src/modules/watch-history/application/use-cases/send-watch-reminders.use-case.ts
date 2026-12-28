import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NOTIFICATION_REQUESTED, NotificationRequested } from '@/shared/domain/events/notification.events';
import { WATCH_HISTORY_REPOSITORY, WatchHistoryRepositoryPort } from '../../domain';

const DAY_MS = 86_400_000;
const REMIND_AFTER_DAYS = 5;
/** Older than this the movie was abandoned. Also how long one reminder lasts. */
const GIVE_UP_AFTER_DAYS = 10;

/** Reminds people of a movie they left unfinished, once. */
@Injectable()
export class SendWatchRemindersUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    private readonly events: EventEmitter2,
  ) {}

  /** How many were sent. */
  async execute(now = Date.now()): Promise<number> {
    const due = await this.history.findAbandoned(
      new Date(now - GIVE_UP_AFTER_DAYS * DAY_MS),
      new Date(now - REMIND_AFTER_DAYS * DAY_MS),
    );
    for (const { userId, movieId, title, slug } of due) {
      this.events.emit(NOTIFICATION_REQUESTED, {
        userId,
        type: 'WATCH_REMINDER',
        title: 'Tiếp tục xem phim đi bồ! 🎬',
        message: `Bạn đang xem dở bộ phim "${title}", hãy tiếp tục thưởng thức để không bỏ lỡ những diễn biến hấp dẫn nhé! 🍿`,
        data: { movieId, linkUrl: `/movies/${slug ?? movieId}` },
      } satisfies NotificationRequested);
    }
    return due.length;
  }
}
