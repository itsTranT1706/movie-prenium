import { Module } from '@nestjs/common';
import { ImageModule } from '@/modules/image/image.module';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { CMS_VIDEO } from './cms-video.port';
import { ExclusiveAdminService } from './exclusive-admin.service';
import { ExclusivePlaybackService } from './exclusive-playback.service';
import { ExclusiveAdminController, ExclusiveController } from './exclusive.controller';
import { HttpCmsVideoAdapter } from './http-cms-video.adapter';
import { WatermarkService } from './watermark.service';

/** Movies streamed from our own CMS ("Đặc quyền"): linking them to the catalog and handing out their videos. */
@Module({
  imports: [PrismaModule, ImageModule, MovieModule],
  controllers: [ExclusiveController, ExclusiveAdminController],
  providers: [{ provide: CMS_VIDEO, useClass: HttpCmsVideoAdapter }, ExclusiveAdminService, ExclusivePlaybackService, WatermarkService],
})
export class ExclusiveModule {}
