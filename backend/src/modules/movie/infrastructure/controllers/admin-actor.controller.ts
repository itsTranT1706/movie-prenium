import { BadRequestException, Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { ActorSyncJob } from '../services/actor-sync.job';

const MAX_PAGES = 5;
/** Typed by the admin, so the deletion cannot happen through a stray request. */
export const DELETE_ACTORS_PHRASE = 'XOA DIEN VIEN';

@Controller('admin/actors')
@Roles('ADMIN')
export class AdminActorController {
  constructor(private readonly job: ActorSyncJob) {}

  @Post('sync')
  async start(@Body() body: { pages?: number }) {
    const pages = Number(body?.pages ?? 1);
    if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES) {
      throw new BadRequestException(`pages must be between 1 and ${MAX_PAGES}`);
    }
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
