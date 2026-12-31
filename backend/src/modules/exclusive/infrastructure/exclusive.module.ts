import { Module } from '@nestjs/common';
import { ImageModule } from '@/modules/image/infrastructure/image.module';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  DownloadExclusiveUseCase,
  EpisodePictureService,
  ExclusiveMovieFactory,
  ExclusiveSourceService,
  GetExclusiveEpisodesUseCase,
  LinkCmsMovieUseCase,
  ListCmsMoviesUseCase,
  PurgePlaybackRecordsUseCase,
  RefreshExclusiveMovieUseCase,
  RemoveExclusiveLinkUseCase,
  StreamExclusiveUseCase,
  SyncExclusiveMoviesUseCase,
  TraceLeakUseCase,
  UpdateExclusiveLinkUseCase,
  WatermarkService,
} from '../application';
import { CMS_VIDEO, EXCLUSIVE_LINK_REPOSITORY, PLAYBACK_RECORD_REPOSITORY, WATERMARK_REPOSITORY } from '../domain';
import { HttpCmsVideoAdapter } from './adapters/http-cms-video.adapter';
import { PrismaExclusiveLinkRepository } from './adapters/prisma-exclusive-link.repository';
import { PrismaPlaybackRecordRepository } from './adapters/prisma-playback-record.repository';
import { PrismaWatermarkRepository } from './adapters/prisma-watermark.repository';
import { ExclusiveAdminController } from './controllers/exclusive-admin.controller';
import { ExclusiveController } from './controllers/exclusive.controller';
import { WatermarkController } from './controllers/watermark.controller';
import { PurgePlaybackRecordsJob } from './jobs/purge-playback-records.job';
import { SyncExclusiveMoviesJob } from './jobs/sync-exclusive-movies.job';

/** Movies streamed from our own CMS ("Đặc quyền"): linking them to the catalog and handing out their videos. */
@Module({
  imports: [ImageModule, MovieModule],
  controllers: [ExclusiveController, ExclusiveAdminController, WatermarkController],
  providers: [
    GetExclusiveEpisodesUseCase,
    StreamExclusiveUseCase,
    DownloadExclusiveUseCase,
    ListCmsMoviesUseCase,
    LinkCmsMovieUseCase,
    UpdateExclusiveLinkUseCase,
    RefreshExclusiveMovieUseCase,
    RemoveExclusiveLinkUseCase,
    SyncExclusiveMoviesUseCase,
    TraceLeakUseCase,
    PurgePlaybackRecordsUseCase,
    EpisodePictureService,
    ExclusiveMovieFactory,
    ExclusiveSourceService,
    WatermarkService,
    PurgePlaybackRecordsJob,
    SyncExclusiveMoviesJob,
    { provide: CMS_VIDEO, useClass: HttpCmsVideoAdapter },
    { provide: EXCLUSIVE_LINK_REPOSITORY, useClass: PrismaExclusiveLinkRepository },
    { provide: PLAYBACK_RECORD_REPOSITORY, useClass: PrismaPlaybackRecordRepository },
    { provide: WATERMARK_REPOSITORY, useClass: PrismaWatermarkRepository },
  ],
  exports: [CMS_VIDEO],
})
export class ExclusiveModule {}
