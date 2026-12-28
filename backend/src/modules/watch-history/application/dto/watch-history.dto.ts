import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const MAX_EPISODE = 100_000;
const FIVE_HOURS = 18_000;

class WatchedDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  /** Null for a film. */
  @IsOptional() @IsInt() @Min(0) @Max(MAX_EPISODE) episodeNumber?: number | null;
  @IsOptional() @IsString() @MaxLength(200) serverName?: string;
  @IsOptional() @IsString() @MaxLength(200) serverDisplayName?: string;
}

export class StartWatchingDto extends WatchedDto {}

export class ProgressDto extends WatchedDto {
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) @Max(FIVE_HOURS) watchedTime: number;
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0.001) @Max(FIVE_HOURS) duration: number;
  /** Write to the database now, e.g. when the player closes. */
  @IsOptional() @IsBoolean() flush?: boolean;
}

export class ForgetDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @ValidateIf((dto: ForgetDto) => dto.episodeNumber != null) @IsInt() @Min(0) @Max(MAX_EPISODE) episodeNumber?:
    number | null;
}

export class HistoryQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100_000) offset = 0;
}
