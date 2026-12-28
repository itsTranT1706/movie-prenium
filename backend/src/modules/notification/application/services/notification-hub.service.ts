import { Inject, Injectable, Logger } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AppSettingsService } from '@/modules/app-settings/application';
import {
  DEVICE_TOKEN_REPOSITORY,
  DeviceTokenRepositoryPort,
  Notification,
  PUSH_SENDER,
  PushSenderPort,
  SYNC_LAYOUT,
} from '../../domain';

const EVERYONE = 'ALL';

/** Hands a stored notification on: to clients that are open right now, and to phones whose app is closed. */
@Injectable()
export class NotificationHub {
  private readonly logger = new Logger(NotificationHub.name);
  private readonly sent = new Subject<Notification>();

  constructor(
    @Inject(PUSH_SENDER) private readonly push: PushSenderPort,
    @Inject(DEVICE_TOKEN_REPOSITORY) private readonly devices: DeviceTokenRepositoryPort,
    private readonly settings: AppSettingsService,
  ) {}

  streamFor(userId: string): Observable<Notification> {
    return this.sent.pipe(filter((n) => n.userId === userId || n.userId === EVERYONE));
  }

  /** Does not wait for the push and never throws: the notification is stored, which is what counts. */
  publish(notifications: Notification[]): void {
    for (const notification of notifications) this.sent.next(notification);
    void this.quietly(() => this.pushTo(notifications.filter((n) => n.type !== SYNC_LAYOUT)));
  }

  publishToEveryone(notification: Omit<Notification, 'userId'>): void {
    this.sent.next({ ...notification, userId: EVERYONE });
    void this.quietly(() => this.push.sendToEveryone(notification));
  }

  private async pushTo(notifications: Notification[]): Promise<void> {
    if (!notifications.length) return;
    const byUser = new Map(notifications.map((n) => [n.userId, n]));
    const devices = await this.devices.findByUsers([...byUser.keys()]);
    if (!devices.length) return;
    const dead = await this.push.send(devices.map(({ userId, token }) => ({ ...byUser.get(userId)!, token })));
    if (dead.length) await this.devices.deleteMany(dead);
  }

  private async quietly(push: () => Promise<void>): Promise<void> {
    try {
      if (this.push.isEnabled && (await this.settings.get()).pushEnabled) await push();
    } catch (error) {
      this.logger.error(`Push failed: ${(error as Error).message}`);
    }
  }
}
