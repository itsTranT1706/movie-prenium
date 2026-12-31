import { IsOptional, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class ScheduleQuery {
  /** Today without it. */
  @IsOptional() @Matches(DAY) from?: string;
  /** A week without it. */
  @IsOptional() @Matches(DAY) to?: string;
}
