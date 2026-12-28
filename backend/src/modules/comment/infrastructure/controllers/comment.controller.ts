import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  CreateCommentDto,
  CreateCommentUseCase,
  CreateReplyDto,
  CreateReplyUseCase,
  DeleteCommentUseCase,
  GetCommentCountUseCase,
  GetMovieCommentsUseCase,
  GetRecentCommentsUseCase,
  RecentCommentsQuery,
  UpdateCommentDto,
  UpdateCommentUseCase,
  VoteCommentDto,
  VoteCommentUseCase,
} from '../../application';

/** Comments and replies count together. */
const POSTS = { limit: 5, windowSec: 60 };

@UseGuards(TierGuard)
@Controller('comments')
export class CommentController {
  constructor(
    private readonly createComment: CreateCommentUseCase,
    private readonly createReply: CreateReplyUseCase,
    private readonly getMovieComments: GetMovieCommentsUseCase,
    private readonly getRecentComments: GetRecentCommentsUseCase,
    private readonly getCommentCount: GetCommentCountUseCase,
    private readonly updateComment: UpdateCommentUseCase,
    private readonly deleteComment: DeleteCommentUseCase,
    private readonly voteComment: VoteCommentUseCase,
  ) {}

  @Post()
  @UserRateLimit('comment', POSTS)
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: CreateCommentDto) {
    const data = await this.createComment.execute(userId, dto);
    return { success: true, data, message: 'Comment created successfully' };
  }

  @Post(':id/replies')
  @UserRateLimit('comment', POSTS)
  async reply(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string, @Body() dto: CreateReplyDto) {
    const data = await this.createReply.execute(userId, id, dto);
    return { success: true, data, message: 'Reply created successfully' };
  }

  @Get('recent')
  async recent(@Query() { limit }: RecentCommentsQuery) {
    return { success: true, data: await this.getRecentComments.execute(limit) };
  }

  @Get('movie/:movieId')
  async ofMovie(@Param('movieId') movieId: string) {
    return { success: true, data: await this.getMovieComments.execute(movieId) };
  }

  @Get('movie/:movieId/count')
  async count(@Param('movieId') movieId: string) {
    return { success: true, data: { count: await this.getCommentCount.execute(movieId) } };
  }

  @Patch(':id')
  async update(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateCommentDto) {
    const data = await this.updateComment.execute(id, userId, dto);
    return { success: true, data, message: 'Comment updated successfully' };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.deleteComment.execute(id, user);
    return { success: true, message: 'Comment deleted successfully' };
  }

  @Post(':id/vote')
  async vote(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Param('id') id: string,
    @Body() { voteType }: VoteCommentDto,
  ) {
    const data = await this.voteComment.execute(id, userId, voteType);
    return { success: true, data, message: 'Vote recorded successfully' };
  }
}
