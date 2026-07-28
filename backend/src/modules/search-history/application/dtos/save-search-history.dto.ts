import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export class SaveSearchHistoryDto {
  @IsString()
  @IsNotEmpty()
  query: string;

  @IsOptional()
  @IsEnum(['normal', 'smart'])
  mode?: 'normal' | 'smart';
}
