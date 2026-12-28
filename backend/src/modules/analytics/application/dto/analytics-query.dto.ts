import { Type } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, Matches } from 'class-validator';
import { ANALYTICS_RANGES, AnalyticsRange } from '../../domain';

export class ReportQuery {
  @Type(() => Number)
  @IsIn(ANALYTICS_RANGES, { message: 'range must be 7, 30 or 90' })
  range: AnalyticsRange = 30;
}

export class HourlyQuery {
  /** Today by default. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}
