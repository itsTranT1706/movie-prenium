import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { VoteType } from '../../domain';

const Trim = () => Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
const TOO_LONG = { message: 'Nội dung không được quá 1000 ký tự' };

export class CreateReplyDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nội dung không được để trống' })
  @MaxLength(1000, TOO_LONG)
  content: string;
  @IsOptional() @IsBoolean() isSpoiler?: boolean;
  @IsOptional() @IsString() @MaxLength(2048) imageUrl?: string;
  /** An unknown type counts as text. */
  @IsOptional() @IsString() @MaxLength(20) type?: string;
  @IsOptional() @IsString() @MaxLength(64) repliedToUserId?: string;
}

export class CreateCommentDto extends CreateReplyDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @IsOptional() @IsString() @MaxLength(300) movieSlug?: string;
}

export class UpdateCommentDto {
  @IsOptional() @Trim() @IsString() @IsNotEmpty() @MaxLength(1000, TOO_LONG) content?: string;
  @IsOptional() @IsBoolean() isSpoiler?: boolean;
}

export class VoteCommentDto {
  @IsIn(['UPVOTE', 'DOWNVOTE'], { message: 'Vote type must be either UPVOTE or DOWNVOTE' }) voteType: VoteType;
}

export class RecentCommentsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 10;
}
