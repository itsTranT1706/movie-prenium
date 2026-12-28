import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { OBJECT_STORAGE, ObjectStoragePort } from '@/shared/ports';
import { SubtitleFilesPort } from '../../domain';

const TIMEOUT_MS = 10_000;
const CONTENT_TYPE = { srt: 'text/plain; charset=utf-8', vtt: 'text/vtt; charset=utf-8' };

const isAtCloudinary = (url: string) => URL.canParse(url) && new URL(url).hostname === 'res.cloudinary.com';

@Injectable()
export class StoredSubtitleFiles implements SubtitleFilesPort {
  private readonly logger = new Logger(StoredSubtitleFiles.name);

  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort) {}

  save(movieId: string, text: string, type: 'srt' | 'vtt'): Promise<string> {
    return this.storage.put(`subtitles/${movieId}/${randomUUID()}.${type}`, text, CONTENT_TYPE[type]);
  }

  async read(url: string): Promise<string> {
    if (!isAtCloudinary(url)) return this.storage.readText(this.keyOf(url));
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Cloudinary answered ${response.status}`);
    return response.text();
  }

  async delete(url: string): Promise<void> {
    if (isAtCloudinary(url)) return;
    try {
      await this.storage.delete(this.keyOf(url));
    } catch (error) {
      this.logger.warn(`Could not delete the file of a subtitle: ${(error as Error).message}`);
    }
  }

  private keyOf(url: string): string {
    const key = this.storage.keyOf(url);
    if (!key) throw new Error('not an address on our storage');
    return key;
  }
}
