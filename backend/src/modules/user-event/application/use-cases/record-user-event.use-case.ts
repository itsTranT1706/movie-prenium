import { Inject, Injectable } from '@nestjs/common';
import { USER_EVENT_REPOSITORY, UserEventCreated, UserEventRepositoryPort } from '../../domain';
import { UpdateTasteUseCase } from './update-taste.use-case';

@Injectable()
export class RecordUserEventUseCase {
  constructor(
    @Inject(USER_EVENT_REPOSITORY) private readonly events: UserEventRepositoryPort,
    private readonly updateTaste: UpdateTasteUseCase,
  ) {}

  async execute(event: UserEventCreated): Promise<void> {
    await this.events.add(event);
    await this.updateTaste.execute(event.userId);
  }
}
