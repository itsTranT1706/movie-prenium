import { IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

/** What an editor may change about a movie. Null clears a field, a missing one leaves it alone. */
export class MovieFieldsDto {
  @IsOptional() @IsString() @MaxLength(300) slug?: string | null;
  @IsOptional() @IsString() @MaxLength(500) title?: string;
  @IsOptional() @IsString() @MaxLength(500) originalTitle?: string | null;
  @IsOptional() @IsIn(['MOVIE', 'TV']) mediaType?: 'MOVIE' | 'TV';
  @IsOptional() @IsString() @MaxLength(10_000) description?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) posterUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) backdropUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) logoUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) trailerUrl?: string | null;
  /** A year ("2024") or a full date. */
  @IsOptional() @IsString() @Matches(/^(\d{4}([-T].*)?)?$/) @MaxLength(40) releaseDate?: string | null;
  @IsOptional() @IsInt() @Min(0) @Max(100_000) duration?: number | null;
  @IsOptional() @IsNumber() @Min(0) @Max(10) rating?: number | null;
  @IsOptional() @IsArray() @IsString({ each: true }) @MaxLength(100, { each: true }) genres?: string[];
  @IsOptional() @IsString() @MaxLength(100) episodeCurrent?: string | null;
  @IsOptional() @IsString() @MaxLength(50) quality?: string | null;
  @IsOptional() @IsString() @MaxLength(200) lang?: string | null;
}

/** Undefined for a field that was not sent, null for one that was emptied. */
export function toDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (!value) return null;
  return /^\d{4}$/.test(value) ? new Date(Number(value), 0, 1) : new Date(value);
}
