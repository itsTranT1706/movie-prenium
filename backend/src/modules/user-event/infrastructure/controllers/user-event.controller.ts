import { Body, Controller, Inject, Post } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import { RecordEventDto } from '../../application';
import { USER_EVENT_CREATED, userEventPayload } from '../../domain';

const MAX_METADATA = 2000;

@Controller('user-events')
export class UserEventController {
  constructor(
    private readonly events: EventEmitter2,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  @Post()
  @UserRateLimit('user-event', { limit: 60, windowSec: 60 })
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: RecordEventDto) {
    const movie = await this.movies.find(dto.movieId);
    if (!movie) return { success: false, error: 'Movie not found' };
    const fits = JSON.stringify(dto.metadata ?? {}).length <= MAX_METADATA;
    const now = new Date();
    this.events.emit(USER_EVENT_CREATED, {
      ...userEventPayload(userId, movie.id, dto.eventType),
      metadata: { ...(fits && dto.metadata), hourOfDay: now.getHours(), dayOfWeek: now.getDay() },
    });
    return { success: true, message: 'Event queued for processing' };
  }
}
