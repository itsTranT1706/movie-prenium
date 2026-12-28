import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MovieHintDto } from '@/modules/favorite/application';

export class CreateWatchlistDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsBoolean() isPublic?: boolean;
  @IsOptional() @IsString() @MaxLength(2048) coverImage?: string;
}

export class UpdateWatchlistDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsBoolean() isPublic?: boolean;
  @IsOptional() @IsString() @MaxLength(2048) coverImage?: string;
}

export class AddMovieDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @IsOptional() @IsString() @MaxLength(300) externalId?: string;
  @IsOptional() @ValidateNested() @Type(() => MovieHintDto) movieData?: MovieHintDto;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

class Paged {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
}

export class WatchlistsQuery extends Paged {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 10;
}

export class WatchlistMoviesQuery extends Paged {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}
