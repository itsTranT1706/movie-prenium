import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

/**
 * Clients also send titles and pictures here. Only the slug is read, to find a movie we already have: a request can never
 * add a movie or change one.
 */
export class MovieHintDto {
  @IsOptional() @IsString() @MaxLength(300) slug?: string;
}

export class FavoriteDto {
  @IsOptional() @IsString() @MaxLength(300) externalId?: string;
  @IsOptional() @ValidateNested() @Type(() => MovieHintDto) movieData?: MovieHintDto;
}
