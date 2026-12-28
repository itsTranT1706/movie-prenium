import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const COLOR = /^[#\w(),.% -]{0,64}$/;

export class UpdateReviewDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(300) title?: string;
  @IsOptional() @IsString() @MaxLength(500_000) content?: string;
  @IsOptional() @IsString() @MaxLength(2048) thumbnail?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) backdrop?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) logoUrl?: string | null;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  images?: string[];
  @IsOptional() @Matches(COLOR) color?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) excerpt?: string | null;
  @IsOptional() @IsString() @MaxLength(300) movieSlug?: string | null;
  @IsOptional() @IsInt() @Min(1) tmdbId?: number | null;
  @IsOptional() @IsArray() @ArrayMaxSize(50) @IsString({ each: true }) categoryIds?: string[];
  @IsOptional() @IsString() @MaxLength(64) sectionId?: string | null;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
}

export class CreateReviewDto extends UpdateReviewDto {
  @IsString() @IsNotEmpty() @MaxLength(300) declare title: string;
  @IsString() @MaxLength(500_000) declare content: string;
}

export class UpdateCategoryDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string | null;
  @IsOptional() @IsInt() @Min(0) order?: number;
  @IsOptional() @Matches(COLOR) color?: string | null;
  @IsOptional() @IsString() @MaxLength(2048) logo?: string | null;
}

export class CreateCategoryDto extends UpdateCategoryDto {
  @IsString() @IsNotEmpty() @MaxLength(100) declare name: string;
}

export class UpdateSectionDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string | null;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(50) layoutType?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @Matches(COLOR) backgroundColor?: string | null;
}

export class CreateSectionDto extends UpdateSectionDto {
  @IsString() @IsNotEmpty() @MaxLength(100) declare name: string;
  @IsString() @IsNotEmpty() @MaxLength(100) categorySlug: string;
  @IsOptional() @IsInt() @Min(0) order?: number;
}

class PlacedSection {
  @IsString() @IsNotEmpty() @MaxLength(64) id: string;
  @IsInt() @Min(0) order: number;
}

export class ReorderSectionsDto {
  @IsArray() @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => PlacedSection) orders: PlacedSection[];
}

export class ReviewsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 10;
}

export class SectionsQuery {
  @IsOptional() @IsString() @MaxLength(100) categorySlug?: string;
}
