import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsString, MaxLength, Min, ValidateNested } from 'class-validator';

const MAX_AT_ONCE = 1000;

class PlacedItem {
  @IsString() @IsNotEmpty() @MaxLength(64) id: string;
  @IsInt() @Min(0) order: number;
}

/** New positions of the items of a list. */
export class ReorderDto {
  @IsArray() @ArrayMaxSize(MAX_AT_ONCE) @ValidateNested({ each: true }) @Type(() => PlacedItem) updates: PlacedItem[];
}

export class IdsDto {
  @IsArray() @ArrayMaxSize(MAX_AT_ONCE) @IsString({ each: true }) @MaxLength(64, { each: true }) ids: string[];
}
