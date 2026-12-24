import {
  Body, Controller, Delete, Get, Header, HttpCode, NotFoundException, Param, Patch, Post, Query, Req, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { hasPremiumAccess } from '@/shared/domain';
import { Roles, TierGuard } from '@/shared/infrastructure/auth/guards';
import { ExclusiveAdminService } from './exclusive-admin.service';
import { ExclusivePlaybackService, Viewer } from './exclusive-playback.service';
import { LinkMovieDto, ListCmsMoviesDto, UpdateLinkDto } from './exclusive.dto';
import { PlaybackThrottlerGuard } from './playback-throttler.guard';

/** Pages address a movie as `slug` or `slug.tmdb.id`. */
const slugOf = (id: string) => id.split('.tmdb.')[0];

/** TierGuard also lets our web server in by its key. A video is only ever given to a person, who can be traced. */
function viewerOf(req: any): Viewer {
  if (!req.user?.userId) throw new UnauthorizedException();
  if (!hasPremiumAccess(req.user)) throw new NotFoundException();
  return { userId: req.user.userId, ip: req.ip };
}

@UseGuards(TierGuard)
@Controller('movies/:id/exclusive')
export class ExclusiveController {
  constructor(private readonly player: ExclusivePlaybackService) {}

  @Get()
  async episodes(@Param('id') id: string) {
    return { success: true, data: await this.player.episodes(slugOf(id)) };
  }

  @Post(':sourceId/playback')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(PlaybackThrottlerGuard)
  async playback(@Param('id') id: string, @Param('sourceId') sourceId: string, @Req() req: any) {
    return { success: true, data: await this.player.playback(slugOf(id), sourceId, viewerOf(req)) };
  }

  @Post(':sourceId/offline')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(PlaybackThrottlerGuard)
  async offline(@Param('id') id: string, @Param('sourceId') sourceId: string, @Req() req: any) {
    return { success: true, data: await this.player.offline(slugOf(id), sourceId, viewerOf(req)) };
  }
}

@Controller('admin/exclusive')
@Roles('ADMIN')
export class ExclusiveAdminController {
  constructor(private readonly admin: ExclusiveAdminService) {}

  @Get('cms-movies')
  async list(@Query() query: ListCmsMoviesDto) {
    return { success: true, data: await this.admin.listCmsMovies(query) };
  }

  @Post()
  async link(@Body() body: LinkMovieDto, @Req() req: any) {
    return { success: true, data: await this.admin.link(body, req.user?.userId) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: UpdateLinkDto) {
    return { success: true, data: await this.admin.update(id, body) };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.admin.remove(id);
    return { success: true };
  }
}
