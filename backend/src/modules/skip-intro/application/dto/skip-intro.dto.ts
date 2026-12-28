import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SKIP_INTRO_STATUSES, SkipIntroStatus, VoteType } from '../../domain';

const MAX_EPISODE = 100_000;
const FIVE_HOURS = 18_000;

export class SubmitSkipIntroDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @IsOptional() @IsInt() @Min(0) @Max(MAX_EPISODE) episodeNumber?: number | null;
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) @Max(FIVE_HOURS) introStart: number;
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) @Max(FIVE_HOURS) introEnd: number;
}

export class AdminSkipIntroDto extends SubmitSkipIntroDto {
  /** Changes this entry; without it a new one is made. */
  @IsOptional() @IsString() @MaxLength(64) id?: string;
}

export class VoteSkipIntroDto {
  @IsIn(['UPVOTE', 'DOWNVOTE']) voteType: VoteType;
}

export class DuplicateSkipIntroDto {
  @IsOptional() @IsInt() @Min(0) @Max(MAX_EPISODE) episodeNumber?: number;
  @IsOptional() @IsArray() @ArrayMaxSize(2000) @IsInt({ each: true }) @Min(0, { each: true }) episodeNumbers?: number[];
}

export class SkipIntroQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_EPISODE) episode?: number;
}

export class SkipIntrosQuery {
  @IsOptional() @IsIn(SKIP_INTRO_STATUSES) status?: SkipIntroStatus;
  @IsOptional() @IsString() @MaxLength(64) movieId?: string;
}
