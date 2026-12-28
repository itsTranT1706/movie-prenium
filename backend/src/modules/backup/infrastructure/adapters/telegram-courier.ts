import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BackupCourierPort } from '../../domain';

const TIMEOUT_MS = 10 * 60_000;

@Injectable()
export class TelegramCourier implements BackupCourierPort {
  private readonly token: string;
  private readonly chatId: string;

  constructor(config: ConfigService) {
    this.token = config.get<string>('TELEGRAM_BOT_TOKEN', '').trim();
    this.chatId = config.get<string>('TELEGRAM_CHAT_ID', '').trim();
  }

  get isConfigured(): boolean {
    return this.token !== '' && this.chatId !== '';
  }

  async send({ name, data, caption }: { name: string; data: Buffer; caption: string }): Promise<void> {
    const form = new FormData();
    form.set('chat_id', this.chatId);
    form.set('caption', caption);
    form.set('document', new Blob([new Uint8Array(data)]), name);
    const response = await this.post(form);
    if (response.ok) return;
    const { description } = (await response.json().catch(() => ({}))) as { description?: string };
    throw new Error(`Telegram answered ${response.status}: ${description ?? 'no reason given'}`);
  }

  /** The address holds the token of the bot, so an error that quotes it must not get out. */
  private async post(body: FormData): Promise<Response> {
    try {
      const url = `https://api.telegram.org/bot${this.token}/sendDocument`;
      return await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      throw new Error(`Telegram cannot be reached (${(error as Error).name})`);
    }
  }
}
