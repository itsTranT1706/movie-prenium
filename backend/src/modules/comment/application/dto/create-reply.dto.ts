import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class CreateReplyDto {
  @IsString()
  @IsNotEmpty({ message: 'Nội dung trả lời không được để trống' })
  @MaxLength(1000, { message: 'Nội dung không được quá 1000 ký tự' })
  content: string;

  @IsBoolean()
  @IsOptional()
  isSpoiler?: boolean;

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  repliedToUserId?: string;

  @IsString()
  @IsOptional()
  movieSlug?: string;
}
