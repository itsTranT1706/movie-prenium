import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { RolesGuard, Roles, JwtAuthGuard } from '@/modules/auth/infrastructure/guards';
import { MovieCatalogJob } from '../services/movie-catalog.job';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/catalog-job')
export class MovieCatalogJobController {
  constructor(private readonly movieCatalogJob: MovieCatalogJob) {}

  @Post('start')
  async startJob() {
    // Không await vì đây là tiến trình chạy ngầm
    this.movieCatalogJob.runFullScanBackground().catch(() => {});
    return {
      success: true,
      message: 'Movie Catalog Full Scan has been started/resumed in the background.',
    };
  }

  @Post('pause')
  pauseJob() {
    const paused = this.movieCatalogJob.pause();
    return {
      success: true,
      message: paused ? 'Catalog job has been paused.' : 'Catalog job was not running.',
    };
  }

  @Post('reset')
  async resetJob() {
    await this.movieCatalogJob.reset();
    return {
      success: true,
      message: 'Catalog job state has been reset to IDLE page 1.',
    };
  }

  @Get('status')
  async getStatus() {
    const status = await this.movieCatalogJob.getStatus();
    return {
      success: true,
      data: status,
    };
  }
}
