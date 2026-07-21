import { Body, Controller, Post, Req } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEmbeddingService } from '../../application';
import { EVENT_WEIGHTS, UserEventType } from '../../constants/event-weights';

@Controller('user-events')
export class UserEventController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: UserEmbeddingService,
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

    await this.prisma.userEvent.create({
      data: {
        userId: req.user.userId,
        movieId: body.movieId,
        eventType: body.eventType,
        weight,
        metadata,
      },
    });

    await this.embeddingService.computeAndSave({ userId: req.user.userId });

    return { success: true };
  }
}
