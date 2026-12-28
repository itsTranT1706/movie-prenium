import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { MovieFieldsDto } from '@/shared/dto/movie-fields.dto';

export class UpdateTopBannerDto extends MovieFieldsDto {
  @IsOptional() @IsInt() @Min(0) order?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreateTopBannerDto extends UpdateTopBannerDto {
  @IsString() @IsNotEmpty() @MaxLength(500) declare title: string;
  @IsOptional() @IsString() @MaxLength(50) externalId?: string;
}
