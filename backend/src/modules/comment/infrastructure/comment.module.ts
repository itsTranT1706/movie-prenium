import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  CommentDraftService,
  CreateCommentUseCase,
  CreateReplyUseCase,
  DeleteCommentUseCase,
  GetCommentCountUseCase,
  GetMovieCommentsUseCase,
  GetRecentCommentsUseCase,
  MovieNamesService,
  UpdateCommentUseCase,
  VoteCommentUseCase,
} from '../application';
import { COMMENT_REPOSITORY } from '../domain';
import { PrismaCommentRepository } from './adapters/prisma-comment.repository';
import { CommentController } from './controllers/comment.controller';

@Module({
  imports: [MovieModule],
  controllers: [CommentController],
  providers: [
    CreateCommentUseCase,
    CreateReplyUseCase,
    GetMovieCommentsUseCase,
    GetRecentCommentsUseCase,
    GetCommentCountUseCase,
    UpdateCommentUseCase,
    DeleteCommentUseCase,
    VoteCommentUseCase,
    CommentDraftService,
    MovieNamesService,
    { provide: COMMENT_REPOSITORY, useClass: PrismaCommentRepository },
  ],
})
export class CommentModule {}
