import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const Trim = () => Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class SaveSearchHistoryDto {
  @Trim() @IsString() @IsNotEmpty() @MaxLength(200) query: string;
  /** "smart" is a search by description: a sentence, not a keyword to suggest to others. */
  @IsOptional() @IsIn(['normal', 'smart']) mode?: 'normal' | 'smart';
}

export class SuggestionsQuery {
  @IsOptional() @Trim() @IsString() @MaxLength(200) q = '';
}
