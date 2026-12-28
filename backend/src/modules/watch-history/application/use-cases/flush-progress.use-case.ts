import { Inject, Injectable } from '@nestjs/common';
import { PROGRESS_STORE, ProgressStorePort } from '../../domain';
import { SaveProgressUseCase } from './save-progress.use-case';

/** Brings the database up to date with what players reported. */
@Injectable()
export class FlushProgressUseCase {
  constructor(
    @Inject(PROGRESS_STORE) private readonly store: ProgressStorePort,
    private readonly saveProgress: SaveProgressUseCase,
  ) {}

  execute(): Promise<void> {
    return this.store.drain((batch) => this.saveProgress.execute(batch));
  }
}
