import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class ListCmsMoviesDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page?: number;
}

export class LinkMovieDto {
  @IsString() @MinLength(1) @MaxLength(64) cmsMovieId: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(64) movieId?: string;
  @IsOptional() @IsBoolean() createAnyway?: boolean;
}

export class UpdateLinkDto {
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(64) movieId?: string;
}
