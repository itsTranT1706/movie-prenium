import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { AppError } from '@/shared/domain';
import {
  COMMENT_REPOSITORY,
  COMMENT_TYPES,
  commentImage,
  CommentRepositoryPort,
  CommentType,
  NewComment,
} from '../../domain';
import { CreateReplyDto } from '../dto/comment.dto';

const REPEAT_MS = 5 * 60_000;

/** What comments and replies have in common before they are stored. */
@Injectable()
export class CommentDraftService {
  constructor(@Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort) {}

  async prepare(userId: string, dto: CreateReplyDto): Promise<Omit<NewComment, 'movieId'>> {
    const { content, isSpoiler } = dto;
    const imageUrl = dto.imageUrl && commentImage(dto.imageUrl);
    if (dto.imageUrl && !imageUrl) throw new AppError(400, 'IMAGE_NOT_ALLOWED', 'Hãy tải ảnh lên thay vì dán liên kết');
    if (await this.comments.hasPosted(userId, content, new Date(Date.now() - REPEAT_MS))) {
      throw new ConflictException('Duplicate comment detected. Please wait before posting the same content again.');
    }
    const type = COMMENT_TYPES.includes(dto.type as CommentType) ? (dto.type as CommentType) : 'TEXT';
    return { userId, content, isSpoiler, type, imageUrl: imageUrl || undefined };
  }
}
