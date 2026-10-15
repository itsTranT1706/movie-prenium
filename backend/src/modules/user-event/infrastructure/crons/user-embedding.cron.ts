import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEmbeddingService } from '../../application';
import { selectUsersToRecompute } from '../../application/services/select-users-to-recompute';

@Injectable()
export class UserEmbeddingCron {
  private readonly logger = new Logger(UserEmbeddingCron.name);

  constructor(
    private readonly embeddingService: UserEmbeddingService,
    private readonly prisma: PrismaService,
  ) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async computeAllUserEmbeddings() {
    this.logger.log('Starting batch user embedding computation...');

    const latestRows = await this.prisma.userEvent.groupBy({
      by: ['userId'],
      _max: { createdAt: true },
    });
    const latestEventByUser = new Map<string, Date>(
      latestRows.flatMap((r) => (r._max.createdAt ? [[r.userId, r._max.createdAt] as [string, Date]] : [])),
    );
    const candidates = await this.prisma.user.findMany({
      where: { id: { in: [...latestEventByUser.keys()] } },
      select: { id: true, lastEventProcessedAt: true },
    });
    const users = selectUsersToRecompute(latestEventByUser, candidates).map((id) => ({ id }));

    this.logger.log(`Found ${users.length} users with new events`);

    for (const user of users) {
      try {
        await this.embeddingService.computeAndSave({ userId: user.id });
        await this.prisma.user.update({
          where: { id: user.id },
          data: { lastEventProcessedAt: new Date() },
        });
      } catch (error) {
        this.logger.error(`Failed to compute embedding for user ${user.id}: ${error}`);
      }
    }

    this.logger.log('Batch user embedding computation complete.');
  }
}
