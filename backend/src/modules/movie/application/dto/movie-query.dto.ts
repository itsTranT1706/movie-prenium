import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

const MAX_PAGE = 100_000;

/** A number inside [1, max]. Out of range is moved to the edge and nonsense to [fallback]: old links must keep working. */
const ClampedInt = (fallback: number, max: number) =>
  applyDecorators(
    Transform(({ value }) => {
      const n = Math.trunc(Number(value));
      return Number.isFinite(n) ? Math.min(Math.max(n, 1), max) : fallback;
    }),
    IsInt(),
  );

const ShortText = () => applyDecorators(IsOptional(), IsString(), MaxLength(200));

/** "a,b" as ["a", "b"]; an empty value means no filter. */
const Csv = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string') return value;
      const parts = value.split(',').filter(Boolean);
      return parts.length ? parts : undefined;
    }),
    IsOptional(),
    IsString({ each: true }),
    MaxLength(100, { each: true }),
  );

const Year = () =>
  applyDecorators(
    Transform(({ value }) => (value === '' ? undefined : Math.trunc(Number(value)))),
    IsOptional(),
    IsInt(),
  );

export class PageQuery {
  @ClampedInt(1, MAX_PAGE) page = 1;
}

export class PagedQuery extends PageQuery {
  @ClampedInt(20, 100) limit = 20;
}

export class NamedPageQuery extends PagedQuery {
  @ShortText() search?: string;
}

export class SearchQuery extends PagedQuery {
  @ShortText() q?: string;
}

export class LocalSearchQuery {
  @ShortText() q?: string;
  @ClampedInt(10, 50) limit = 10;
}

export class SemanticSearchQuery {
  /** Length is checked by the search itself, which answers with a code the apps can explain. */
  @IsOptional() @IsString() q?: string;
  @ClampedInt(10, 50) limit = 10;
}

export class SimilarQuery {
  @ClampedInt(10, 50) limit = 10;
}

export class ExclusiveQuery extends PageQuery {
  @ClampedInt(24, 60) limit = 24;
}

export class TopQuery {
  @IsIn(['daily', 'weekly', 'monthly']) timeframe: 'daily' | 'weekly' | 'monthly' = 'daily';
  @ClampedInt(10, 50) limit = 10;
}

export class FilterQuery extends PageQuery {
  @ClampedInt(18, 60) limit = 18;
  @ShortText() search?: string;
  @Csv() genres?: string[];
  @Csv() countries?: string[];
  @Csv() languages?: string[];
  @ShortText() type?: string;
  /** Stands for both ends of the range. */
  @Year() year?: number;
  @Year() yearFrom?: number;
  @Year() yearTo?: number;
}

export class PreviewQuery {
  @Transform(({ value }) => value === 'true' || value === true) @IsBoolean() preview = false;
}

export class CollectionQuery {
  @IsOptional() @IsIn(['movie', 'tv']) mediaType?: 'movie' | 'tv';
}
