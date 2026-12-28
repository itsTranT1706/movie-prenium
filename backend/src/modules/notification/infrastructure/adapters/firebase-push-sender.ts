import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { cert, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import { PushMessage, PushSenderPort } from '../../domain';

/** Topic every app install subscribes to. */
const EVERYONE = 'all_users';
/** Must match the Android channel the app creates, so pushes pop up as heads-up notifications. */
const ANDROID_CHANNEL_ID = 'phephim_general';
/** Firebase takes this many messages at once. */
const BATCH = 500;
/** Firebase replies with these when a token is gone for good. */
const DEAD_TOKEN = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

/** Firebase Cloud Messaging, with the service account (JSON, raw or base64) of FIREBASE_SERVICE_ACCOUNT. */
@Injectable()
export class FirebasePushSender implements PushSenderPort {
  private readonly logger = new Logger(FirebasePushSender.name);
  private readonly messaging: Messaging | null;

  constructor(config: ConfigService) {
    this.messaging = this.connect(config.get<string>('FIREBASE_SERVICE_ACCOUNT', '').trim());
  }

  get isEnabled(): boolean {
    return this.messaging !== null;
  }

  async send(messages: (PushMessage & { token: string })[]): Promise<string[]> {
    const dead: string[] = [];
    for (let i = 0; this.messaging && i < messages.length; i += BATCH) {
      const batch = messages.slice(i, i + BATCH);
      const { responses } = await this.messaging.sendEach(batch.map(({ token, ...m }) => ({ ...toFcm(m), token })));
      dead.push(...batch.flatMap(({ token }, j) => (DEAD_TOKEN.has(responses[j].error?.code ?? '') ? token : [])));
    }
    return dead;
  }

  async sendToEveryone(message: PushMessage): Promise<void> {
    await this.messaging?.send({ ...toFcm(message), topic: EVERYONE });
  }

  private connect(account: string): Messaging | null {
    if (!account) {
      this.logger.warn('FIREBASE_SERVICE_ACCOUNT is not set: push notifications are off');
      return null;
    }
    try {
      const json = account.startsWith('{') ? account : Buffer.from(account, 'base64').toString('utf8');
      return getMessaging(getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(json) as ServiceAccount) }));
    } catch {
      // The reason may quote the key.
      this.logger.error('FIREBASE_SERVICE_ACCOUNT is not a valid service account: push notifications are off');
      return null;
    }
  }
}

function toFcm({ id, type, title, message, data }: PushMessage) {
  const linkUrl = data.linkUrl;
  return {
    notification: { title, body: message },
    data: { id, type, ...(typeof linkUrl === 'string' && linkUrl && { linkUrl }) },
    android: {
      priority: 'high' as const,
      // The app tags its own notification alike: one that is open shows this one instead of a second.
      notification: { channelId: ANDROID_CHANNEL_ID, tag: id },
    },
  };
}
