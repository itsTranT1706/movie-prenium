import { Inject, Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/modules/app-settings/application';
import type { EpisodeReleased, MovieAvailable } from '@/shared/domain/events/movie.events';
import { availableText, episodeText, NOTIFICATION_REPOSITORY, NotificationRepositoryPort } from '../../domain';
import { NotifyUsersUseCase } from './notify-users.use-case';

@Injectable()
export class NotifyAboutMovieUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort,
    private readonly notify: NotifyUsersUseCase,
    private readonly settings: AppSettingsService,
  ) {}

  async episodeReleased(event: EpisodeReleased): Promise<void> {
    if (!(await this.settings.get()).newEpisodeAlerts) return;
    const movie = await this.notifications.findMovie(event.movieId);
    if (!movie) return;
    await this.notify.execute(await this.notifications.findFollowers(movie.id), episodeText(event, movie));
  }

  async available(event: MovieAvailable): Promise<void> {
    const movie = await this.notifications.findMovie(event.movieId);
    if (!movie) return;
    await this.notify.execute(await this.notifications.takeWaiting(movie.id), availableText(event, movie));
  }
}
