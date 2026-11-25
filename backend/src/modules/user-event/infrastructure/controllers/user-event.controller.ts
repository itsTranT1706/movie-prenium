import { Body, Controller, Post, Req } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EVENT_WEIGHTS, UserEventType } from '../../constants/event-weights';
import { USER_EVENT_CREATED } from '../../constants/user-event-payload';

@Controller('user-events')
export class UserEventController {
  constructor(
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  async recordEvent(
    @Req() req: any,
    @Body() body: { movieId: string; eventType: UserEventType; metadata?: Record<string, any> },
  ) {
    const weight = EVENT_WEIGHTS[body.eventType];
    if (weight === undefined) {
      return { success: false, error: `Invalid event type: ${body.eventType}` };
    }

    const now = new Date();
    const metadata = {
      ...body.metadata,
      hourOfDay: now.getHours(),
      dayOfWeek: now.getDay(),
    };

    // Emit event asynchronously (Fire and Forget)
    this.eventEmitter.emit(USER_EVENT_CREATED, {
      userId: req.user.userId,
      movieId: body.movieId,
      eventType: body.eventType,
      weight,
      metadata,
    });

    return { success: true, message: 'Event queued for processing' };
  }
}
