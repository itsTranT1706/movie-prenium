import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';

/** Topic every app install subscribes to; used for broadcasts (userId === 'ALL'). */
export const PUSH_TOPIC_ALL = 'all_users';

/** Must match the Android channel the app creates, so pushes pop up as heads-up notifications. */
const ANDROID_CHANNEL_ID = 'phephim_general';

/** Internal sync events that must not reach the user's notification shade. */
const SILENT_TYPES = new Set(['SYNC_LAYOUT']);

/** FCM replies with these when a token is gone for good (app uninstalled, data cleared). */
const DEAD_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

export interface PushPayload {
  id?: string;
  userId: string;
  type?: string;
  title: string;
  message: string;
  data?: Record<string, unknown> | null;
}

/**
 * Sends notifications through Firebase Cloud Messaging so they show up even when the app is closed.
 *
 * Needs FIREBASE_SERVICE_ACCOUNT (the service-account JSON, raw or base64). Without it every call is a no-op,
 * so local and test environments keep working.
 */
@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private messaging: admin.messaging.Messaging | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: AppSettingsService,
  ) {}

  onModuleInit() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
    if (!raw) {
      this.logger.warn('FIREBASE_SERVICE_ACCOUNT not set: push notifications disabled');
      return;
    }
    try {
      const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
      const credentials = JSON.parse(json);
      const app = admin.apps.length
        ? admin.app()
        : admin.initializeApp({ credential: admin.credential.cert(credentials) });
      this.messaging = app.messaging();
      this.logger.log(`Push enabled for Firebase project ${credentials.project_id}`);
    } catch (error) {
      this.logger.error(`Invalid FIREBASE_SERVICE_ACCOUNT, push disabled: ${(error as Error).message}`);
    }
  }

  get enabled(): boolean {
    return this.messaging !== null;
  }

  async registerToken(userId: string, token: string, platform = 'android') {
    // A token moves to whoever logged in last on that device.
    await this.prisma.deviceToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform },
    });
  }

  async removeToken(userId: string, token: string) {
    await this.prisma.deviceToken.deleteMany({ where: { userId, token } });
  }

  /** Fire and forget: a push failure must never break the request that created the notification. */
  send(payload: PushPayload): void {
    if (!this.messaging || SILENT_TYPES.has(payload.type ?? '')) return;
    this.deliver(payload).catch((error) =>
      this.logger.error(`Push failed for ${payload.userId}: ${(error as Error).message}`),
    );
  }

  private buildMessage(payload: PushPayload) {
    const data: Record<string, string> = { type: payload.type ?? 'SYSTEM' };
    if (payload.id) data.id = String(payload.id);
    const linkUrl = payload.data?.['linkUrl'];
    if (typeof linkUrl === 'string' && linkUrl) data.linkUrl = linkUrl;
    return {
      notification: { title: payload.title, body: payload.message },
      data,
      android: {
        priority: 'high' as const,
        notification: {
          channelId: ANDROID_CHANNEL_ID,
          // Same tag as the in-app live notification id, so SSE + FCM on an open app replace instead of stacking.
          ...(payload.id ? { tag: String(payload.id) } : {}),
        },
      },
    };
  }

  private async deliver(payload: PushPayload) {
    if (!(await this.settings.get()).pushEnabled) return;
    const message = this.buildMessage(payload);
    if (payload.userId === 'ALL') {
      await this.messaging!.send({ ...message, topic: PUSH_TOPIC_ALL });
      return;
    }
    const rows = await this.prisma.deviceToken.findMany({
      where: { userId: payload.userId },
      select: { token: true },
    });
    if (rows.length === 0) return;
    const tokens = rows.map((r) => r.token);
    const result = await this.messaging!.sendEachForMulticast({ ...message, tokens });
    const dead = result.responses
      .map((r, i) => (!r.success && DEAD_TOKEN_CODES.has(r.error?.code ?? '') ? tokens[i] : null))
      .filter((t): t is string => t !== null);
    if (dead.length) {
      await this.prisma.deviceToken.deleteMany({ where: { token: { in: dead } } });
      this.logger.log(`Removed ${dead.length} dead push token(s)`);
    }
  }
}
