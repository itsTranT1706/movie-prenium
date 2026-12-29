import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import {
  LinkCmsMovieUseCase,
  LinkMovieDto,
  ListCmsMoviesDto,
  ListCmsMoviesUseCase,
  RefreshExclusiveMovieUseCase,
  RemoveExclusiveLinkUseCase,
  TraceLeakUseCase,
  UpdateExclusiveLinkUseCase,
  UpdateLinkDto,
} from '../../application';

@Controller('admin/exclusive')
@Roles('ADMIN')
export class ExclusiveAdminController {
  constructor(
    private readonly listCmsMovies: ListCmsMoviesUseCase,
    private readonly linkMovie: LinkCmsMovieUseCase,
    private readonly updateLink: UpdateExclusiveLinkUseCase,
    private readonly refreshMovie: RefreshExclusiveMovieUseCase,
    private readonly removeLink: RemoveExclusiveLinkUseCase,
    private readonly traceLeak: TraceLeakUseCase,
  ) {}

  @Get('cms-movies')
  async list(@Query() query: ListCmsMoviesDto) {
    return { success: true, data: await this.listCmsMovies.execute(query) };
  }

  @Get('trace/:code')
  async trace(@Param('code') code: string) {
    return { success: true, data: await this.traceLeak.execute(code) };
  }

  @Post()
  async link(@Body() body: LinkMovieDto, @CurrentUser() { userId }: AuthenticatedUser) {
    return { success: true, data: await this.linkMovie.execute(body, userId) };
  }

  @Post(':id/refresh')
  async refresh(@Param('id') id: string) {
    return { success: true, data: await this.refreshMovie.execute(id) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: UpdateLinkDto) {
    return { success: true, data: await this.updateLink.execute(id, body) };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.removeLink.execute(id);
    return { success: true };
  }
}
