import { Global, Module } from '@nestjs/common';
import { AppSettingsService, DescribeSettingsUseCase } from '../application';
import { APP_SETTINGS_REPOSITORY } from '../domain';
import { PrismaAppSettingsRepository } from './adapters/prisma-app-settings.repository';
import { AppSettingsController } from './controllers/app-settings.controller';

@Global()
@Module({
  controllers: [AppSettingsController],
  providers: [
    AppSettingsService,
    DescribeSettingsUseCase,
    { provide: APP_SETTINGS_REPOSITORY, useClass: PrismaAppSettingsRepository },
  ],
  exports: [AppSettingsService],
})
export class AppSettingsModule {}
