import { BadRequestException, Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { SyncActorsDto } from '../../application';
import { ActorSyncJob } from '../jobs/actor-sync.job';

/** Typed by the admin, so the deletion cannot happen through a stray request. */
export const DELETE_ACTORS_PHRASE = 'XOA DIEN VIEN';

@Controller('admin/actors')
@Roles('ADMIN')
export class AdminActorController {
  constructor(private readonly job: ActorSyncJob) {}

  @Post('sync')
  async start(@Body() { pages }: SyncActorsDto) {
    return { success: true, data: await this.job.start(pages) };
  }

  @Get('sync')
  async status() {
    return { success: true, data: await this.job.getStatus() };
  }

  @Delete()
  async deleteAll(@Query('confirm') confirm?: string) {
    if (confirm !== DELETE_ACTORS_PHRASE) throw new BadRequestException('Thiếu cụm từ xác nhận');
    return { success: true, data: { deleted: await this.job.deleteAll() } };
  }
}
