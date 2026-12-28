import { Controller, Get } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { MovieSyncCronService } from '../jobs/movie-sync.job';

@Roles('ADMIN')
@Controller('movies/sync')
export class MovieSyncController {
  constructor(private readonly sync: MovieSyncCronService) {}

  @Get('force')
  async run() {
    const data = await this.sync.runSync();
    return data
      ? { success: true, message: 'Sync triggered successfully!', data }
      : { success: false, error: 'Đang có một lượt đồng bộ khác chạy, thử lại sau' };
  }

  @Get('logs')
  async logs() {
    return { success: true, data: await this.sync.getLogs() };
  }
}
