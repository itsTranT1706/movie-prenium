import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

export class UpdateCuratedListDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(200) title?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(50) layoutType?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() @Min(0) order?: number;
}

export class CreateCuratedListDto extends UpdateCuratedListDto {
  /** Clients ask for a list by this name. */
  @Matches(/^[\w-]{1,100}$/) key: string;
  @IsString() @IsNotEmpty() @MaxLength(200) declare title: string;
}
