import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  Req,
  Query,
  Inject,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards/roles.guard';
import { TierGuard } from '@/shared/infrastructure/auth/guards/tier.guard';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  SubmitSkipIntroUseCase,
  VoteSkipIntroUseCase,
  ApproveSkipIntroUseCase,
  RejectSkipIntroUseCase,
  AdminUpsertSkipIntroUseCase,
  DeleteSkipIntroUseCase,
  DuplicateSkipIntroUseCase,
} from '../../application';
import { SKIP_INTRO_REPOSITORY, SkipIntroRepositoryPort } from '../../domain';

@UseGuards(TierGuard)
@Controller()
export class SkipIntroController {
  constructor(
    private readonly submitUseCase: SubmitSkipIntroUseCase,
    private readonly voteUseCase: VoteSkipIntroUseCase,
    private readonly approveUseCase: ApproveSkipIntroUseCase,
    private readonly rejectUseCase: RejectSkipIntroUseCase,
    private readonly adminUpsertUseCase: AdminUpsertSkipIntroUseCase,
    private readonly deleteUseCase: DeleteSkipIntroUseCase,
    private readonly duplicateUseCase: DuplicateSkipIntroUseCase,
    @Inject(SKIP_INTRO_REPOSITORY)
    private readonly repo: SkipIntroRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  @Get('movies/:movieId/skip-intro')
  async getSkipIntro(
    @Param('movieId') movieId: string,
    @Query('episode') episode?: string,
  ) {
    const episodeNumber = episode ? parseInt(episode, 10) : undefined;
    const result = await this.repo.findApprovedByMovieAndEpisode(
      movieId,
      episodeNumber,
    );
    if (!result) {
      return { success: true, data: null };
    }
    return {
      success: true,
      data: {
        id: result.id,
        introStart: result.introStart,
        introEnd: result.introEnd,
      },
    };
  }

  @Post('skip-intro')
  async submit(
    @Req() req: any,
    @Body()
    body: {
      movieId: string;
      episodeNumber?: number;
      introStart: number;
      introEnd: number;
    },
  ) {
    const result = await this.submitUseCase.execute({
      movieId: body.movieId,
      episodeNumber: body.episodeNumber,
      introStart: body.introStart,
      introEnd: body.introEnd,
      userId: req.user?.userId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return {
      success: true,
      data: { id: result.value.id },
      message: 'Cảm ơn bạn đã đóng góp! Đang chờ admin duyệt.',
    };
  }

  @Post('skip-intro/:id/vote')
  async vote(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { voteType: 'UPVOTE' | 'DOWNVOTE' },
  ) {
    const result = await this.voteUseCase.execute({
      skipIntroId: id,
      userId: req.user.userId,
      voteType: body.voteType,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return { success: true, data: result.value };
  }

  @Roles('ADMIN')
  @Get('admin/skip-intro')
  async adminList(
    @Query('status') status?: string,
    @Query('movieId') movieId?: string,
  ) {
    const items = await this.repo.findAllWithFilters({ status, movieId });

    const movieIds = [...new Set(items.map((i) => i.movieId))];
    const contributorIds = [
      ...new Set(items.map((i) => i.contributorId).filter(Boolean)),
    ] as string[];

    const [movies, users, voteCounts] = await Promise.all([
      this.prisma.movie.findMany({
        where: { id: { in: movieIds } },
        select: { id: true, title: true, posterUrl: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: contributorIds } },
        select: { id: true, name: true, email: true },
      }),
      Promise.all(
        items.map((item) =>
          Promise.all([
            this.prisma.skipIntroVote.count({
              where: { skipIntroId: item.id, voteType: 'UPVOTE' },
            }),
            this.prisma.skipIntroVote.count({
              where: { skipIntroId: item.id, voteType: 'DOWNVOTE' },
            }),
          ]),
        ),
      ),
    ]);

    const movieMap = new Map(movies.map((m) => [m.id, m]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const enriched = items.map((item, i) => {
      const movie = movieMap.get(item.movieId);
      const contributor = item.contributorId
        ? (userMap.get(item.contributorId) ?? null)
        : null;
      const [upvotes, downvotes] = voteCounts[i];

      return {
        id: item.id,
        movieId: item.movieId,
        movieTitle: movie?.title ?? null,
        moviePoster: movie?.posterUrl ?? null,
        episodeNumber: item.episodeNumber,
        introStart: item.introStart,
        introEnd: item.introEnd,
        status: item.status,
        contributorId: item.contributorId,
        voteCount: item.voteCount,
        upvotes,
        downvotes,
        createdAt: item.createdAt,
        contributor,
      };
    });

    return { success: true, data: enriched };
  }

  @Roles('ADMIN')
  @Patch('admin/skip-intro/:id/approve')
  async approve(@Param('id') id: string) {
    const result = await this.approveUseCase.execute(id);
    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }
    return { success: true, message: 'Đã duyệt đóng góp' };
  }

  @Roles('ADMIN')
  @Patch('admin/skip-intro/:id/reject')
  async reject(@Param('id') id: string) {
    const result = await this.rejectUseCase.execute(id);
    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }
    return { success: true, message: 'Đã từ chối đóng góp' };
  }

  @Roles('ADMIN')
  @Put('admin/skip-intro')
  async upsert(
    @Body()
    body: {
      id?: string;
      movieId: string;
      episodeNumber?: number;
      introStart: number;
      introEnd: number;
    },
  ) {
    const result = await this.adminUpsertUseCase.execute(body);
    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }
    return { success: true, data: result.value };
  }

  @Roles('ADMIN')
  @Delete('admin/skip-intro/:id')
  async delete(@Param('id') id: string) {
    const result = await this.deleteUseCase.execute(id);
    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }
    return { success: true, message: 'Đã xóa' };
  }

  @Roles('ADMIN')
  @Post('admin/skip-intro/:id/duplicate')
  async duplicate(
    @Param('id') id: string,
    @Body() body: { episodeNumber?: number; episodeNumbers?: number[] },
  ) {
    const result = await this.duplicateUseCase.execute(id, body);
    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }
    return { success: true, data: result.value, message: 'Đã sao chép đóng góp thành công' };
  }
}
