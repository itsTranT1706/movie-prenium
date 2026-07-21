import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEmbeddingService } from '../../application';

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

    const users = await this.prisma.user.findMany({
      where: {
        userEvents: { some: {} },
        OR: [
          { lastEventProcessedAt: null },
          {
            lastEventProcessedAt: {
              lt: await this.getLatestEventDate(),
            },
          },
        ],
      },
      select: { id: true },
    });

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

  private async getLatestEventDate(): Promise<Date> {
    const result = await this.prisma.userEvent.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    return result?.createdAt ?? new Date(0);
  }
}
