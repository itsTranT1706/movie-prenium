import { Inject, Injectable } from '@nestjs/common';
import { LEADERBOARDS, LeaderboardsPort, VIEW_COUNTER, ViewCounterPort } from '../../domain';

/** Adds the views counted since last time to the totals of the movies. */
@Injectable()
export class StoreViewCountsUseCase {
  constructor(
    @Inject(LEADERBOARDS) private readonly leaderboards: LeaderboardsPort,
    @Inject(VIEW_COUNTER) private readonly totals: ViewCounterPort,
  ) {}

  execute(): Promise<void> {
    return this.leaderboards.drainViews((views) => this.totals.addViews(views));
  }
}
