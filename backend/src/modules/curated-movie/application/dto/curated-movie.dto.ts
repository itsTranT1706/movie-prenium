import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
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
import { MovieFieldsDto } from '@/shared/dto/movie-fields.dto';

/** TMDB ids are numbers. Clients also send a slug here for movies without one, which must not be stored as an id. */
const TmdbId = () =>
  Transform(({ value }: { value: unknown }) =>
    (typeof value === 'string' || typeof value === 'number') && /^\d+$/.test(String(value)) ? String(value) : undefined,
  );

export class AddCuratedMovieDto {
  @IsString() @IsNotEmpty() @MaxLength(100) listKey: string;
  @TmdbId() @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsString() @MaxLength(300) slug?: string;
  @IsOptional() @IsInt() @Min(0) order?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsString() @MaxLength(20) ageRating?: string;
  @IsOptional() @IsString() @MaxLength(50) category?: string;
}

export class BulkAddDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => AddCuratedMovieDto)
  movies: AddCuratedMovieDto[];
}

/** Changes the entry, and through it the movie it points at. */
export class UpdateCuratedMovieDto extends MovieFieldsDto {
  @TmdbId() @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsInt() @Min(0) order?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsString() @MaxLength(20) ageRating?: string | null;
  @IsOptional() @IsString() @MaxLength(50) category?: string | null;
  @IsOptional() @IsArray() @IsString({ each: true }) @MaxLength(2048, { each: true }) backdrops?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) @MaxLength(2048, { each: true }) posters?: string[];
}

export class CuratedMoviesQuery {
  @IsOptional() @IsString() @MaxLength(100) listKey?: string;
  @IsOptional() @IsString() activeOnly = 'true';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit?: number;
}
