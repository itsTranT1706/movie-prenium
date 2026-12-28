import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { RoomTimelines } from '../../application';

const FLUSH_MS = 15_000;

/** Regularly, and once more when the server stops, so a restart does not send rooms back. */
@Injectable()
export class FlushTimelinesJob implements OnModuleDestroy {
  constructor(private readonly timelines: RoomTimelines) {}

  @Interval(FLUSH_MS)
  run(): Promise<void> {
    return this.timelines.flush();
  }

  onModuleDestroy(): Promise<void> {
    return this.timelines.flush();
  }
}
