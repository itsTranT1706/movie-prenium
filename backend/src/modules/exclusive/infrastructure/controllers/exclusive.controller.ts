import { Controller, Get, Header, HttpCode, Ip, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { hasPremiumAccess } from '@/shared/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import { DownloadExclusiveUseCase, GetExclusiveEpisodesUseCase, StreamExclusiveUseCase } from '../../application';
import type { Viewer } from '../../domain';

const PER_MINUTE = { limit: 30, windowSec: 60 };

/** Pages address a movie as `slug` or `slug.tmdb.id`. */
const slugOf = (id: string) => id.split('.tmdb.')[0];

/** TierGuard also lets our web server in by its key. A video is only ever given to a person, who can be traced. */
function viewerOf(user: AuthenticatedUser, ip: string): Viewer {
  if (!hasPremiumAccess(user)) throw new NotFoundException();
  return { userId: user.userId, ip };
}

@UseGuards(TierGuard)
@Controller('movies/:id/exclusive')
export class ExclusiveController {
  constructor(
    private readonly getEpisodes: GetExclusiveEpisodesUseCase,
    private readonly stream: StreamExclusiveUseCase,
    private readonly download: DownloadExclusiveUseCase,
  ) {}

  @Get()
  async episodes(@Param('id') id: string) {
    return { success: true, data: await this.getEpisodes.execute(slugOf(id)) };
  }

  @Post(':sourceId/playback')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UserRateLimit('playback', PER_MINUTE)
  async playback(
    @Param('id') id: string,
    @Param('sourceId') sourceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
  ) {
    return { success: true, data: await this.stream.execute(slugOf(id), sourceId, viewerOf(user, ip)) };
  }

  @Post(':sourceId/offline')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UserRateLimit('playback', PER_MINUTE)
  async offline(
    @Param('id') id: string,
    @Param('sourceId') sourceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
  ) {
    return { success: true, data: await this.download.execute(slugOf(id), sourceId, viewerOf(user, ip)) };
  }
}
