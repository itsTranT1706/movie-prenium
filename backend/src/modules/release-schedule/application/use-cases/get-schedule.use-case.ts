import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@/shared/domain';
import {
  addDays,
  daysBetween,
  SCHEDULE_REPOSITORY,
  ScheduledRelease,
  ScheduleRepositoryPort,
  vietnamTime,
} from '../../domain';

const WEEK = 7;
const MAX_DAYS = 31;

@Injectable()
export class GetScheduleUseCase {
  constructor(@Inject(SCHEDULE_REPOSITORY) private readonly schedule: ScheduleRepositoryPort) {}

  async execute(
    userId: string,
    range: { from?: string; to?: string },
    now = Date.now(),
  ): Promise<{ today: string; items: ScheduledRelease[] }> {
    const today = vietnamTime(now).day;
    const from = range.from ?? today;
    if (Number.isNaN(Date.parse(from))) throw badRange();
    const to = range.to ?? addDays(from, WEEK - 1);
    const days = daysBetween(from, to);
    if (!(days >= 0 && days < MAX_DAYS)) throw badRange();
    return { today, items: await this.schedule.find(from, to, userId) };
  }
}

const badRange = () => new AppError(400, 'SCHEDULE_RANGE_INVALID', 'Khoảng ngày không hợp lệ');
