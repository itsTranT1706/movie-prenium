import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

/** Comes with a file, so every field is text. */
export class UploadSubtitleDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @Matches(/^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})?$/) language: string;
  @IsString() @IsNotEmpty() @MaxLength(100) label: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100_000) episodeNumber?: number;
  @Transform(({ value }) => value === 'true' || value === true) isDefault = false;
}

export class SubtitlesQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100_000) episodeNumber?: number;
}
