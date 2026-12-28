import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_SETTINGS_REPOSITORY, AppSettings, AppSettingsRepositoryPort } from '../../domain';

/** The settings plus read-only facts the settings screen needs to explain them. */
@Injectable()
export class DescribeSettingsUseCase {
  constructor(
    @Inject(APP_SETTINGS_REPOSITORY) private readonly repository: AppSettingsRepositoryPort,
    private readonly config: ConfigService,
  ) {}

  async execute(settings: AppSettings) {
    const isSet = (key: string) => !!this.config.get<string>(key);
    return {
      settings,
      status: {
        cronEnvEnabled: this.config.get<string>('ENABLE_CRON_JOBS') === 'true',
        movieSyncCronEnv: this.config.get<string>('MOVIE_SYNC_CRON') || '*/15 * * * *',
        pushConfigured: isSet('FIREBASE_SERVICE_ACCOUNT'),
        // The backup job refuses to run without an encryption key.
        telegramConfigured: ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'BACKUP_ENCRYPTION_KEY'].every(isSet),
        lastBackup: await this.repository.findLastBackup(),
      },
    };
  }
}
