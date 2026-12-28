import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Redis } from '@upstash/redis';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { ACTOR_REPOSITORY, IActorRepository } from '../../domain';
import { ActorSyncService } from '../../application';

const LOCK_KEY = 'lock:actor:sync';
const STATUS_KEY = 'admin:actor-sync:status';
/** Renewed after every actor, so a crashed run frees the lock by itself. */
const LOCK_SECONDS = 180;
const STATUS_SECONDS = 7 * 86_400;
export const ACTORS_PER_PAGE = 20;

export interface ActorSyncStatus {
  jobId: string;
  status: 'RUNNING' | 'SUCCESS' | 'FAILED';
  totalActors: number;
  processedActors: number;
  linkedMovies: number;
  startedAt: string;
  completedAt: string | null;
  error: string | null;
}

/** Runs the actor sync in the background: it takes over a minute per page, longer than an HTTP request may last. */
@Injectable()
export class ActorSyncJob {
  private readonly logger = new Logger(ActorSyncJob.name);

  constructor(
    private readonly sync: ActorSyncService,
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis,
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
  ) {}

  async start(pages: number): Promise<ActorSyncStatus> {
    await this.lock();
    const status: ActorSyncStatus = {
      jobId: randomUUID(),
      status: 'RUNNING',
      totalActors: pages * ACTORS_PER_PAGE,
      processedActors: 0,
      linkedMovies: 0,
      startedAt: new Date().toISOString(),
      completedAt: null,
      error: null,
    };
    try {
      await this.save(status);
    } catch (error) {
      await this.redis.del(LOCK_KEY);
      throw error;
    }
    void this.run(pages, status);
    return status;
  }

  async getStatus(): Promise<ActorSyncStatus | null> {
    const status = await this.redis.get<ActorSyncStatus>(STATUS_KEY);
    if (status?.status === 'RUNNING' && !(await this.redis.exists(LOCK_KEY))) {
      return { ...status, status: 'FAILED', error: 'Lượt chạy bị ngắt giữa chừng, có thể do server khởi động lại' };
    }
    return status;
  }

  async deleteAll(): Promise<number> {
    await this.lock();
    try {
      return await this.actors.deleteAll();
    } finally {
      await this.redis.del(LOCK_KEY);
    }
  }

  private async lock() {
    const locked = await this.redis.set(LOCK_KEY, '1', { nx: true, ex: LOCK_SECONDS });
    if (!locked) throw new ConflictException('Đang có một lượt đồng bộ diễn viên chạy');
  }

  private save(status: ActorSyncStatus) {
    return this.redis.set(STATUS_KEY, status, { ex: STATUS_SECONDS });
  }

  private async run(pages: number, status: ActorSyncStatus): Promise<void> {
    const startedAt = Date.now();
    const log = await this.prisma.cronJobLog
      .create({ data: { jobName: 'ActorSync', status: 'RUNNING' } })
      .catch(() => null);
    try {
      const result = await this.sync.syncPopularActors(pages, async (progress) => {
        Object.assign(status, progress);
        // A Redis hiccup must not stop a run that takes minutes.
        await Promise.all([this.save(status), this.redis.set(LOCK_KEY, '1', { ex: LOCK_SECONDS })]).catch((e: Error) =>
          this.logger.warn(`Could not save the actor sync progress: ${e.message}`),
        );
      });
      Object.assign(status, result, { status: 'SUCCESS' });
    } catch (error) {
      Object.assign(status, { status: 'FAILED', error: (error as Error).message || String(error) });
    }
    status.completedAt = new Date().toISOString();
    try {
      await this.save(status);
      await this.redis.del(LOCK_KEY);
      if (log) {
        await this.prisma.cronJobLog.update({
          where: { id: log.id },
          data: {
            status: status.status,
            processedCount: status.processedActors,
            errorMessage: status.error,
            completedAt: new Date(),
            durationMs: Date.now() - startedAt,
          },
        });
      }
    } catch (error) {
      this.logger.error(`Could not store the actor sync result: ${(error as Error).message}`);
    }
  }
}
