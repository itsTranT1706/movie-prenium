import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { USER_TIER_UPDATED, UserTierUpdatedEvent } from '@/shared/domain/events/user.events';
import { SESSIONS, SessionsPort } from '@/shared/ports';
import { USER_REPOSITORY, UserRepositoryPort, UserSummary } from '../../domain';

@Injectable()
export class UpdateUserTierUseCase {
  private readonly logger = new Logger(UpdateUserTierUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
    private readonly events: EventEmitter2,
  ) {}

  /** Takes effect at once: in open sessions, in open rooms, and in clients listening for notifications. */
  async execute(id: string, tier: 'FREE' | 'PRO'): Promise<UserSummary> {
    const user = await this.users.updateTier(id, tier);
    if (!user) throw new NotFoundException('User not found');
    await this.sessions.applyTier(id, tier);
    this.events.emit(USER_TIER_UPDATED, new UserTierUpdatedEvent(id, tier));
    this.logger.log(`User ${id} is now ${tier}`);
    return user;
  }
}
