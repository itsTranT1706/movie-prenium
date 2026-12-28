import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { REPORT_STATUSES, ReportStatus } from '../../domain';

export class CreateReportDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @IsOptional() @IsString() @MaxLength(300) episodeId?: string;
  @IsString() @IsNotEmpty() @MaxLength(200) reason: string;
  @IsOptional() @IsString() @MaxLength(2000) details?: string;
}

export class UpdateReportStatusDto {
  @IsIn(REPORT_STATUSES) status: ReportStatus;
}

export class ReportsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000) skip = 0;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) take = 10;
}
